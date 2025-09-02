import type { Editor, IndexKey, TLParentId } from "tldraw";
import { createShapeId } from "tldraw";
import { workbenchStore } from "~/lib/stores/workbench";
import { getProjectIdFromUrl } from "~/utils/projectUtils";
import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("CanvasSetup");

/**
 * Setup preview environment for the canvas
 */
export async function setupPreviewEnvironment(): Promise<void> {
  try {
    // Create a placeholder preview shape immediately to show loading state
    const projectId = getProjectIdFromUrl();
    const fileTree = workbenchStore.files.get();

    if (projectId) {
      await workbenchStore.setupPreviewsWithEnvironment(projectId, fileTree);
    } else {
      // Fallback for cases without project ID
      await workbenchStore.setupPreviewsForDetectedVariants();
    }
  } catch (error) {
    logger.error("Failed to setup preview environment", error);
  }
}

/**
 * Initialize canvas editor with project data
 */
export function initializeCanvasEditor(
  editor: Editor,
  projectData: any,
  onDataChange?: (data: any) => void
): void {
  try {
    if (projectData) {
      // Load existing project data
      editor.loadSnapshot(projectData);
      logger.debug("Loaded project data into canvas");
    }

    // Setup data change listener
    if (onDataChange) {
      const handleDataChange = () => {
        const snapshot = editor.getSnapshot();
        onDataChange(snapshot);
      };

      // Listen for changes
      editor.on('change', handleDataChange);

      // Cleanup function would be returned if needed
      logger.debug("Setup data change listener");
    }
  } catch (error) {
    logger.error("Failed to initialize canvas editor", error);
  }
}

/**
 * Setup canvas subscriptions for workbench changes
 */
export function setupCanvasSubscriptions(
  createPreviewShapes: () => Promise<void>
): () => void {
  // Subscribe to workbench changes to create preview shapes
  const unsubscribeFiles = workbenchStore.files.subscribe(createPreviewShapes);
  const unsubscribePreviews = workbenchStore.previews.subscribe(createPreviewShapes);
  const unsubscribeNodes = workbenchStore.nodes.subscribe(createPreviewShapes);

  // Initial creation
  setTimeout(createPreviewShapes, 1000);

  // Return cleanup function
  return () => {
    unsubscribeFiles();
    unsubscribePreviews();
    unsubscribeNodes();
  };
}

/**
 * Create loading placeholder shape
 */
export function createLoadingPlaceholder(editor: Editor): void {
  try {
    const loadingShape = {
      id: createShapeId("loading-placeholder"),
      typeName: "shape" as const,
      type: "preview",
      x: 100,
      y: 100,
      rotation: 0,
      index: "a0" as IndexKey,
      parentId: "page:page" as TLParentId,
      isLocked: false,
      opacity: 0.5,
      meta: {},
      props: {
        w: 800,
        h: 600,
        variant: "loading",
        nodeId: "loading",
        port: 6006,
        url: "about:blank",
      },
    };

    editor.createShapes([loadingShape]);
    logger.debug("Created loading placeholder shape");
  } catch (error) {
    logger.error("Failed to create loading placeholder", error);
  }
}
