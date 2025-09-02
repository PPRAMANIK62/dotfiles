import type { Editor } from "tldraw";

import { createShapeId } from "tldraw";

import type { PreviewShape } from "~/lib/types/shapes";
import { workbenchStore } from "~/lib/stores/workbench";
import { webcontainer } from "~/lib/webcontainer";
import { updateFileInTree } from "~/lib/supabase/projectService";
import { getProjectIdFromUrl } from "~/utils/projectUtils";

import { blobToBase64 } from "./blobToBase64";
import { getTextFromSelectedShapes } from "./getSelectionAsText";

async function ensureBasicProjectSetup(variantNumber: number) {
  const container = await webcontainer;

  // Check if package.json exists
  try {
    await container.fs.readFile("package.json");
  } catch {
    // Create basic package.json
    const packageJson = {
      name: "fiddle-project",
      version: "1.0.0",
      type: "module",
      scripts: {
        dev: "vite",
        build: "vite build"
      },
      devDependencies: {
        vite: "^4.3.9"
      }
    };

    await container.fs.writeFile("package.json", JSON.stringify(packageJson, null, 2));
    workbenchStore.files.setKey("/home/project/package.json", {
      type: "file",
      content: JSON.stringify(packageJson, null, 2),
      isBinary: false
    });
  }

  // Check if vite.config.js exists and update it to include the new variant
  let viteConfig = `import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    open: false,
  },
  build: {
    rollupOptions: {
      input: {`;

  // Add all existing variants plus the new one
  const projectConfig = workbenchStore.projectConfig;
  const existingVariants = projectConfig?.metadata?.variants || [];
  const existingVariantNames = existingVariants.map(num => `variant${num}`);
  const allVariants = [...existingVariantNames, `variant${variantNumber}`];
  const uniqueVariants = [...new Set(allVariants)];

  uniqueVariants.forEach((variant, index) => {
    viteConfig += `\n        ${variant}: '${variant}/index.html'${index < uniqueVariants.length - 1 ? ',' : ''}`;
  });

  viteConfig += `
      }
    }
  },
  base: './',
  root: '.'
})`;

  await container.fs.writeFile("vite.config.js", viteConfig);
  workbenchStore.files.setKey("/home/project/vite.config.js", {
    type: "file",
    content: viteConfig,
    isBinary: false
  });

  // Install dependencies if node_modules doesn't exist
  try {
    await container.fs.readdir("node_modules");
  } catch {
    // Install dependencies
    await container.spawn("npm", ["install"]);
  }

  // Start dev server if not already running
  const previews = workbenchStore.previews.get();
  if (previews.length === 0) {
    // Start the dev server in the background
    container.spawn("npm", ["run", "dev"]).catch(error => {
      console.warn("Failed to start dev server:", error);
    });
  }
}

export async function makeReal(editor: Editor) {
  // get the selected shapes (we need at least one)
  const selectedShapes = editor.getSelectedShapes().filter(shape => shape.type !== "preview");

  if (selectedShapes.length === 0) {
    throw new Error("First select something to make real.");
  }

  // get the selection bounds to determine dimensions and position
  const selectionBounds = editor.getSelectionPageBounds()!;
  const { maxX, midY, width: selectionWidth, height: selectionHeight } = selectionBounds;

  // calculate preview shape dimensions based on selection, excluding UI elements
  const previewWidth = Math.max(400, selectionWidth);
  const previewHeight = Math.max(300, selectionHeight);

  const newShapeId = createShapeId();

  // Get next variant number from project manager if available
  const projectManager = workbenchStore.projectManager;
  const variantNumber = projectManager && 'getNextVariantNumber' in projectManager
    ? (projectManager as any).getNextVariantNumber()
    : 1;

  // create the preview shape
  editor.createShape({
    id: newShapeId,
    type: "preview",
    x: maxX + 60, // to the right of the selection
    y: midY - previewHeight / 2, // center vertically
    props: {
      w: previewWidth,
      h: previewHeight,
      variant: `variant${variantNumber}`,
      port: 5173,
      url: "",
      nodeId: newShapeId,
    },
  });

  // get a screenshot of the selected shapes
  const maxSize = 1000;
  const bounds = editor.getSelectionPageBounds();

  if (!bounds) {
    throw new Error("Could not get bounds of selection.");
  }

  const scale = Math.min(1, maxSize / bounds.width, maxSize / bounds.height);
  const { blob } = await editor.toImage(selectedShapes, {
    scale,
    background: true,
    format: "jpeg",
  });

  const dataUrl = await blobToBase64(blob!);

  // get any previous preview shapes among the selected shapes
  const previousPreviews = selectedShapes.filter(shape => shape.type === "preview") as PreviewShape[];

  // send everything to Anthropic and get some HTML back
  try {
    const response = await fetch("/api/make-real", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        image: dataUrl,
        text: getTextFromSelectedShapes(editor),
        previousPreviews,
        theme: editor.user.getUserPreferences().isDarkMode ? "dark" : "light",
      }),
    });

    if (!response.ok) {
      const errorData = (await response.json()) as { error?: string };
      throw new Error(errorData.error || "Failed to generate design");
    }

    const json = (await response.json()) as {
      choices?: Array<{ message: { content: string } }>;
      error?: { message?: string };
    };

    if (!json) {
      throw new Error("Could not contact Anthropic.");
    }

    if (json?.error) {
      throw new Error(`${json.error.message?.slice(0, 128)}...`);
    }

    // extract the HTML from the response
    const message = json.choices?.[0]?.message?.content;

    if (!message) {
      throw new Error("No content received from API");
    }

    const start = message.indexOf("<html");
    const end = message.indexOf("</html>") + "</html>".length;

    let html = message;

    if (start !== -1 && end !== -1) {
      html = message.slice(start, end);
    }

    // no HTML? Something went wrong
    if (html.length < 100) {
      console.warn(message);
      throw new Error("Could not generate a design from those wireframes.");
    }

    // write the HTML to a file in the sandbox
    const variantPath = `/home/project/variant${variantNumber}`;
    const htmlFilePath = `${variantPath}/index.html`;

    try {
      // Ensure basic project setup exists
      await ensureBasicProjectSetup(variantNumber);

      // Create the variant directory and write the HTML file directly
      const container = await webcontainer;
      const relativePath = htmlFilePath.replace("/home/project/", "");
      const folder = relativePath.substring(0, relativePath.lastIndexOf("/"));

      // Create directory if it doesn't exist
      if (folder) {
        await container.fs.mkdir(folder, { recursive: true });
      }

      // Write the HTML file
      await container.fs.writeFile(relativePath, html);

      // Update the files store to reflect the new file
      workbenchStore.files.setKey(htmlFilePath, {
        type: "file",
        content: html,
        isBinary: false
      });

      // Persist to database
      const projectId = getProjectIdFromUrl();
      if (projectId) {
        await updateFileInTree(projectId, htmlFilePath, html);
      }

      // Add a preview for this variant to the preview store
      // This will make the preview available for the preview shape to load
      workbenchStore.addPreviewForVariant(variantNumber);

      // update the preview shape to trigger a reload
      editor.updateShape({
        id: newShapeId,
        type: "preview",
        props: {
          w: previewWidth,
          h: previewHeight,
          variant: `variant${variantNumber}`,
          port: 5173,
          url: "",
          nodeId: newShapeId,
        },
      });
    } catch (fileError) {
      console.error("Failed to write HTML file:", fileError);
      throw new Error("Failed to save generated HTML to sandbox");
    }
  }
  catch (e) {
    // if anything went wrong, delete the shape
    editor.deleteShape(newShapeId);
    throw e;
  }
}
