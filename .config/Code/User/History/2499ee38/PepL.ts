import type { Editor, IndexKey, TLParentId } from "tldraw";
import { createShapeId } from "tldraw";
import type { BaseEnvironment } from "~/lib/environments";
import { environmentFactory } from "~/lib/environments";
import { workbenchStore } from "~/lib/stores/workbench";
import { getProjectIdFromUrl } from "~/utils/projectUtils";
import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("PreviewShapes");

export interface PreviewShapeCreatorOptions {
  editor: Editor;
  initialDimensions?: { width: number; height: number } | null;
}

/**
 * Main class for creating preview shapes using the environment system
 */
export class PreviewShapeCreator {
  private editor: Editor;
  private initialDimensions?: { width: number; height: number } | null;

  constructor(options: PreviewShapeCreatorOptions) {
    this.editor = options.editor;
    this.initialDimensions = options.initialDimensions;
  }

  /**
   * Create preview shapes using environment system
   */
  async createPreviewShapes(): Promise<void> {
    const projectId = getProjectIdFromUrl();
    if (!projectId) {
      logger.warn("No project ID found, skipping preview shape creation");
      return;
    }

    try {
      const files = workbenchStore.files.get();
      const previews = workbenchStore.previews.get();
      const workbenchNodes = workbenchStore.nodes.get();

      // Get environment for this project
      const fileStructure = workbenchStore.convertFileMapToFileStructure(files);
      const environment = await environmentFactory.getEnvironment(projectId, fileStructure);

      logger.debug("Creating preview shapes with environment", {
        projectId,
        environmentType: environment.type,
        previewCount: previews.length,
        nodeCount: workbenchNodes?.length || 0
      });

      // Environment-aware preview shape creation
      if (environment.supportsStories() && workbenchNodes && workbenchNodes.length > 0) {
        // Storybook environment - create shapes from workbench nodes (stories)
        this.createStorybookPreviewShapes(workbenchNodes, previews, environment);
      } else if (environment.supportsVariants()) {
        // Variant environment - create shapes from variant previews
        this.createVariantPreviewShapes(previews, environment);
      } else {
        // Default environment - create single preview shape
        this.createSinglePreviewShape(previews, environment);
      }
    } catch (error) {
      logger.error("Failed to create preview shapes with environment", error);
      // Fallback to basic preview shape creation
      this.createFallbackPreviewShape();
    }
  }

  /**
   * Create preview shapes for Storybook stories
   */
  private createStorybookPreviewShapes(workbenchNodes: any[], previews: any[], _environment: BaseEnvironment): void {
    const existingShapes = this.editor.getCurrentPageShapes();
    const existingPreviewShapes = existingShapes.filter((shape: any) => shape.type === "preview");

    const existingNodeIdMap: Record<string, boolean> = {};
    existingPreviewShapes.forEach((shape: any) => {
      if (shape.props?.nodeId) {
        existingNodeIdMap[shape.props.nodeId] = true;
      }
    });

    const newWorkbenchShapes = workbenchNodes
      .filter(node => !existingNodeIdMap[node.id])
      .map((node) => {
        const sanitizedProps = {
          w: Math.max(200, Number(this.initialDimensions?.width) || 1200),
          h: Math.max(150, Number(this.initialDimensions?.height) || 800),
          variant: String(node.data?.variant || "story"),
          nodeId: String(node.id),
          port: Math.max(1, Number(previews[0]?.port) || 6006),
          url: String(previews[0]?.baseUrl || ""),
        };

        return {
          type: "preview",
          x: Number(node.position?.x) || 100,
          y: Number(node.position?.y) || 100,
          props: sanitizedProps,
        };
      });

    if (newWorkbenchShapes.length > 0) {
      try {
        this.editor.createShapes(newWorkbenchShapes);
        logger.debug("Created Storybook preview shapes", { count: newWorkbenchShapes.length });
      } catch (error) {
        logger.error("Error creating Storybook preview shapes", error);
      }
    }
  }

  /**
   * Create preview shapes for variant environment
   */
  private createVariantPreviewShapes(previews: any[], _environment: BaseEnvironment): void {
    // Remove any placeholder loading shapes
    const currentShapes = this.editor.getCurrentPageShapes();
    const placeholderShapes = currentShapes.filter((shape: any) =>
      shape.type === "preview" && shape.props?.variant === "loading"
    );
    if (placeholderShapes.length > 0) {
      this.editor.deleteShapes(placeholderShapes.map(shape => shape.id));
    }

    // Use environment's preview information instead of manual variant detection
    const variantPreviews = previews.filter((preview: any) => preview.variant);

    if (variantPreviews.length > 0) {
      const variantShapes = this.editor.getCurrentPageShapes();
      const existingVariantShapes = variantShapes.filter((shape: any) => shape.type === "preview");

      const existingVariantMap: Record<string, boolean> = {};
      existingVariantShapes.forEach((shape: any) => {
        if (shape.props?.variant) {
          existingVariantMap[shape.props.variant] = true;
        }
      });

      const newVariantShapes = variantPreviews
        .filter((preview: any) => !existingVariantMap[`variant${preview.variant}`])
        .map((preview: any, index: number) => {
          const variantName = `variant${preview.variant}`;
          const sanitizedProps = {
            w: Math.max(200, Number(this.initialDimensions?.width) || 1200),
            h: Math.max(150, Number(this.initialDimensions?.height) || 800),
            variant: variantName,
            nodeId: `preview-${preview.variant}`,
            port: preview.port,
            url: preview.baseUrl,
          };

          return {
            id: createShapeId(`preview-${preview.variant}`),
            typeName: "shape" as const,
            type: "preview",
            x: 100 + (preview.variant - 1) * 900,
            y: 100,
            rotation: 0,
            index: `a${index + 1}` as IndexKey,
            parentId: "page:page" as TLParentId,
            isLocked: false,
            opacity: 1,
            meta: {},
            props: sanitizedProps,
          };
        });

      if (newVariantShapes.length > 0) {
        try {
          this.editor.createShapes(newVariantShapes);
          logger.debug("Created variant preview shapes", { count: newVariantShapes.length });
        } catch (error) {
          logger.error("Error creating variant preview shapes", error);
        }
      }
    }
  }

  /**
   * Create single preview shape for default environments
   */
  private createSinglePreviewShape(previews: any[], _environment: BaseEnvironment): void {
    const existingShapes = this.editor.getCurrentPageShapes();
    const existingPreviewShapes = existingShapes.filter((shape: any) => shape.type === "preview");

    if (existingPreviewShapes.length === 0 && previews.length > 0) {
      // Remove any placeholder loading shapes first
      const placeholderShapes = existingShapes.filter((shape: any) =>
        shape.type === "preview" && shape.props?.variant === "loading"
      );
      if (placeholderShapes.length > 0) {
        this.editor.deleteShapes(placeholderShapes.map(shape => shape.id));
      }

      const sanitizedProps = {
        w: Math.max(200, Number(this.initialDimensions?.width) || 800),
        h: Math.max(150, Number(this.initialDimensions?.height) || 600),
        variant: "app",
        nodeId: "app-preview",
        port: previews[0].port,
        url: previews[0].baseUrl,
      };

      const appPreviewShape = {
        id: createShapeId("app-preview"),
        typeName: "shape" as const,
        type: "preview",
        x: 100,
        y: 100,
        rotation: 0,
        index: "a1" as IndexKey,
        parentId: "page:page" as TLParentId,
        isLocked: false,
        opacity: 1,
        meta: {},
        props: sanitizedProps,
      };

      try {
        this.editor.createShapes([appPreviewShape]);
        logger.debug("Created single preview shape");
      } catch (error) {
        logger.error("Error creating single preview shape", error);
      }
    }
  }

  /**
   * Fallback preview shape creation
   */
  private createFallbackPreviewShape(): void {
    logger.warn("Using fallback preview shape creation");

    const existingShapes = this.editor.getCurrentPageShapes();
    const existingPreviewShapes = existingShapes.filter((shape: any) => shape.type === "preview");

    if (existingPreviewShapes.length === 0) {
      // Create a basic preview shape
      const sanitizedProps = {
        w: Math.max(200, Number(this.initialDimensions?.width) || 800),
        h: Math.max(150, Number(this.initialDimensions?.height) || 600),
        variant: "fallback",
        nodeId: "fallback-preview",
        port: 6006,
        url: "http://localhost:6006",
      };

      const fallbackShape = {
        id: createShapeId("fallback-preview"),
        typeName: "shape" as const,
        type: "preview",
        x: 100,
        y: 100,
        rotation: 0,
        index: "a1" as IndexKey,
        parentId: "page:page" as TLParentId,
        isLocked: false,
        opacity: 1,
        meta: {},
        props: sanitizedProps,
      };

      try {
        this.editor.createShapes([fallbackShape]);
        logger.debug("Created fallback preview shape");
      } catch (error) {
        logger.error("Error creating fallback preview shape", error);
      }
    }
  }
}
