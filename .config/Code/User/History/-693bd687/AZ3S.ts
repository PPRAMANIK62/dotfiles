import type { Editor } from "tldraw";
import { createShapeId } from "tldraw";
import type { PreviewInfo } from "~/lib/stores/previews";
import { getPreviewUrl } from "~/lib/e2b";

import { ProjectType } from "../types";
import { BaseProjectManager } from "./base";

type StorybookStory = {
  id: string;
  name: string;
  title: string;
  importPath: string;
  type: "story";
};

type StoryShapes = {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: {
    storyId: string;
    title: string;
  };
};

/**
 * Project manager for Next.js applications (with or without Storybook)
 */
export class NextJSProjectManager extends BaseProjectManager {
  private previewInfo: PreviewInfo | null = null;
  private stories: StorybookStory[] = [];
  private storyShapes: StoryShapes[] = [];
  private messageListener: ((event: MessageEvent) => void) | null = null;
  private hasStorybook = false;

  // Grid layout constants for story nodes
  private readonly GRID_COLUMNS = 4;
  private readonly NODE_WIDTH = 1200;
  private readonly NODE_HEIGHT = 800;
  private readonly GRID_PADDING = 100;

  getProjectType(): ProjectType {
    return ProjectType.NEXTJS;
  }

  protected async doInitialize(): Promise<void> {
    // Check if this project has Storybook
    this.hasStorybook = this.config.metadata?.hasStorybook || false;
    this.logger.debug("Initialized Next.js project manager", { hasStorybook: this.hasStorybook, metadata: this.config.metadata });
    console.log("Next.js manager hasStorybook:", this.hasStorybook, "metadata:", this.config.metadata);

    // Always set up message listener for debugging
    this.setupStorybookMessageListener();
  }

  private setupStorybookMessageListener(): void {
    if (typeof window === 'undefined') return;

    this.messageListener = (event: MessageEvent) => {
      // Log all messages to see what we're receiving
      if (event.data?.type) {
        console.log("Next.js manager received message:", event.data.type, event.data);
      }

      if (event.data.type === 'STORYBOOK_STORIES_LOADED') {
        this.logger.debug("Storybook stories loaded", { count: event.data.stories.length });
        console.log("STORYBOOK_STORIES_LOADED received with stories:", event.data.stories);
        const stories = event.data.stories;
        this.stories = stories;

        // Update config with stories
        this.updateConfig({
          ...this.config,
          metadata: {
            ...this.config.metadata,
            stories: this.stories
          }
        });

        // Create story shapes data (not actual editor shapes yet)
        if (stories.length > 0) {
          this.createStoryShapesData();
          this.logger.debug("Story shapes data created", { count: this.storyShapes.length });
        }

        this.logger.debug("Stories updated and iframes handled");
      }
    };

    window.addEventListener('message', this.messageListener);
    this.logger.debug("Storybook message listener setup complete");
  }

  private createStoryShapesData(): void {
    this.logger.debug("Creating story shapes data", { count: this.stories.length });

    const width = 400;
    const height = 300;
    const spacing = 50;

    this.storyShapes = this.stories.map((story: any, index: number) => {
      const x = 100 + (index % 3) * (width + spacing);
      const y = 100 + Math.floor(index / 3) * (height + spacing);

      return {
        id: `story-${story.id}`,
        type: "preview",
        position: { x, y },
        data: {
          storyId: story.id,
          title: story.title || story.name || story.id,
        },
      };
    });

    this.logger.debug("Story shapes data created", { count: this.storyShapes.length });
  }

  private createStoryShapesInEditor(editor: Editor, existingShapes: any[]): void {
    this.logger.debug("Creating story shapes in editor", { count: this.storyShapes.length });

    // Remove any loading shapes first
    const loadingShapes = existingShapes.filter((shape: any) =>
      shape.type === "preview" && shape.props?.variant === "loading"
    );
    if (loadingShapes.length > 0) {
      editor.deleteShapes(loadingShapes.map(shape => shape.id));
      this.logger.debug("Removed loading shapes", { count: loadingShapes.length });
    }

    // Convert story shapes data to editor shapes
    const editorShapes = this.storyShapes.map((storyShape, index) => ({
      id: createShapeId(storyShape.id),
      typeName: "shape" as const,
      type: "preview",
      x: storyShape.position.x,
      y: storyShape.position.y,
      rotation: 0,
      index: `a${index + 1}` as any,
      parentId: "page:page" as any,
      isLocked: false,
      opacity: 1,
      meta: { storyId: storyShape.data.storyId },
      props: {
        w: 400,
        h: 300,
        variant: "storybook-story",
        nodeId: storyShape.id,
        port: this.previewInfo?.port || 6006,
        url: `${this.previewInfo?.baseUrl || ""}/iframe.html?id=${storyShape.data.storyId}`,
        title: storyShape.data.title,
      },
    }));

    try {
      editor.createShapes(editorShapes);
      this.logger.debug("Story shapes created successfully in editor", { count: editorShapes.length });
    } catch (error) {
      this.logger.error("Error creating story shapes in editor", error);
    }
  }

  async setupPreviews(): Promise<PreviewInfo[]> {
    this.logger.debug("Setting up Next.js app preview");

    try {
      const baseUrl = await getPreviewUrl(6006);

      this.previewInfo = {
        port: 6006,
        ready: false,
        baseUrl
      };

      this.logger.debug("Next.js preview setup complete", this.previewInfo);

      // Verify the preview is ready
      this.verifyPreviewReady();

      return [this.previewInfo];
    } catch (error) {
      this.logger.error("Failed to setup Next.js preview", error);
      throw error;
    }
  }

  createPreviewShapes(editor: Editor, initialDimensions?: { width: number; height: number }): void {
    this.logger.debug("Creating Next.js preview shapes", {
      storiesCount: this.stories.length,
      storyShapesCount: this.storyShapes.length
    });

    const existingShapes = editor.getCurrentPageShapes();
    const existingPreviewShapes = existingShapes.filter((shape: any) => shape.type === "preview");

    // If we have story shapes data, create them in the editor
    if (this.storyShapes.length > 0) {
      this.logger.debug("Creating story shapes in editor from story shapes data");
      this.createStoryShapesInEditor(editor, existingShapes);
      return;
    }

    // Don't create if preview shapes already exist (for loading state)
    if (existingPreviewShapes.length > 0) {
      this.logger.debug("Preview shapes already exist, skipping creation");
      return;
    }

    // Remove any placeholder loading shapes
    const placeholderShapes = existingShapes.filter((shape: any) =>
      shape.type === "preview" && shape.props?.variant === "loading"
    );
    if (placeholderShapes.length > 0) {
      editor.deleteShapes(placeholderShapes.map(shape => shape.id));
    }

    const width = Math.max(200, initialDimensions?.width || 800);
    const height = Math.max(150, initialDimensions?.height || 600);

    const previewShape = {
      id: createShapeId("nextjs-preview"),
      typeName: "shape" as const,
      type: "preview",
      x: 100,
      y: 100,
      rotation: 0,
      index: "a1" as any,
      parentId: "page:page" as any,
      isLocked: false,
      opacity: 1,
      meta: {},
      props: {
        w: width,
        h: height,
        variant: "nextjs-app",
        nodeId: "nextjs-preview",
        port: this.previewInfo?.port || 6006,
        url: this.previewInfo?.baseUrl || "",
      },
    };

    try {
      editor.createShapes([previewShape]);
      this.logger.debug("Next.js preview shape created successfully");
    } catch (error) {
      this.logger.error("Error creating Next.js preview shape", error);
    }
  }

  private createStoryNodes(existingShapes: any[]): void {
    this.logger.debug("Creating story nodes", { count: this.stories.length });

    const storyShapes = this.stories.map((story: any, index: number) => {
      const previewNum = index;
      const shapeId = `preview-${previewNum}`;
      const existingShape = existingShapes.find((shape: any) => shape.props?.nodeId === shapeId);
      const col = index % this.GRID_COLUMNS;
      const row = Math.floor(index / this.GRID_COLUMNS);
      const x = existingShape?.x || (this.GRID_PADDING + col * (this.NODE_WIDTH + this.GRID_PADDING));
      const y = existingShape?.y || (this.GRID_PADDING + row * (this.NODE_HEIGHT + this.GRID_PADDING));

      return {
        id: createShapeId(shapeId),
        type: "previewNode",
        position: existingShape.position || { x, y },
        data: {
          storyId: story.id,
          title: `${story.title}-${story.name}`,
        }
      };
    });

    try {
      this.storyShapes = storyShapes;
      this.logger.debug("Story shapes created successfully", { count: storyShapes.length });
    } catch (error) {
      this.logger.error("Error creating story shapes", error);
    }
  }

  private async verifyPreviewReady(): Promise<void> {
    if (!this.previewInfo) return;

    try {
      this.logger.debug("Verifying Next.js preview readiness", {
        port: this.previewInfo.port,
        baseUrl: this.previewInfo.baseUrl
      });

      // Wait a bit for the server to start
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Try to fetch the preview URL to verify it's accessible
      await fetch(this.previewInfo.baseUrl, {
        method: 'HEAD',
        mode: 'no-cors'
      });

      this.previewInfo.ready = true;
      this.logger.debug("Next.js preview is ready");
    } catch (error) {
      this.logger.warn("Next.js preview not yet ready", error);
      // Don't throw - the preview might become ready later
    }
  }

  dispose(): void {
    super.dispose();
    if (this.messageListener && typeof window !== 'undefined') {
      window.removeEventListener('message', this.messageListener);
      this.messageListener = null;
    }
  }
}
