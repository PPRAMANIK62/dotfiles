import type { Editor } from "tldraw";
import { createShapeId } from "tldraw";
import type { FileMap } from "~/lib/stores/files";
import type { PreviewInfo } from "~/lib/stores/previews";
import { getPreviewUrl } from "~/lib/e2b";

import { ProjectType } from "../types";
import { BaseProjectManager } from "./base";

/**
 * Project manager for legacy projects with variant folders
 */
export class VariantsProjectManager extends BaseProjectManager {
  private previewInfos: PreviewInfo[] = [];
  private variants: number[] = [];

  getProjectType(): ProjectType {
    return ProjectType.LEGACY_VARIANTS;
  }

  protected async doInitialize(): Promise<void> {
    this.variants = this.config.metadata?.variants || [];
    this.logger.debug("Initialized with variants", { variants: this.variants });
  }

  async setupPreviews(): Promise<PreviewInfo[]> {
    this.logger.debug("Setting up variant previews", { variants: this.variants });

    try {
      const baseUrl = await getPreviewUrl(6006);
      this.previewInfos = [];

      for (const variantNumber of this.variants) {
        const port = 6006; // All variants use the same port
        const previewInfo: PreviewInfo = {
          port,
          ready: false,
          baseUrl
        };

        this.previewInfos.push(previewInfo);
        this.logger.debug("Added preview for variant", { variantNumber, baseUrl, port });

        // Verify the preview is ready
        this.verifyPreviewReady(previewInfo);
      }

      this.logger.debug("Variant previews setup complete", { count: this.previewInfos.length });
      return this.previewInfos;
    } catch (error) {
      this.logger.error("Failed to setup variant previews", error);
      throw error;
    }
  }

  createPreviewShapes(editor: Editor, initialDimensions?: { width: number; height: number }): void {
    this.logger.debug("Creating variant preview shapes", { variantCount: this.variants.length });

    if (this.variants.length === 0) {
      this.logger.debug("No variants available, skipping shape creation");
      return;
    }

    const existingShapes = editor.getCurrentPageShapes();
    const existingPreviewShapes = existingShapes.filter((shape: any) => shape.type === "preview");

    // Create a map of existing shapes by variant
    const existingVariantMap: Record<string, boolean> = {};
    existingPreviewShapes.forEach((shape: any) => {
      if (shape.props?.variant && typeof shape.props.variant === 'string') {
        existingVariantMap[shape.props.variant] = true;
      }
    });

    const newPreviewShapes = this.variants
      .filter(variantNum => !existingVariantMap[`variant${variantNum}`])
      .map((variantNum, index) => {
        const width = Math.max(200, initialDimensions?.width || 800);
        const height = Math.max(150, initialDimensions?.height || 600);
        const previewInfo = this.previewInfos[index];

        return {
          id: createShapeId(`preview-variant-${variantNum}`),
          typeName: "shape" as const,
          type: "preview",
          x: 100 + (variantNum - 1) * 900,
          y: 100,
          rotation: 0,
          index: `a${index + 1}` as any,
          parentId: "page:page" as any,
          isLocked: false,
          opacity: 1,
          meta: {},
          props: {
            w: width,
            h: height,
            variant: `variant${variantNum}`,
            nodeId: `variant-${variantNum}`,
            port: previewInfo?.port || 6006,
            url: previewInfo?.baseUrl || "",
          },
        };
      });

    if (newPreviewShapes.length > 0) {
      try {
        editor.createShapes(newPreviewShapes);
        this.logger.debug("Variant preview shapes created successfully", { count: newPreviewShapes.length });
      } catch (error) {
        this.logger.error("Error creating variant preview shapes", error);
      }
    }
  }

  handleFileChanges(files: FileMap): void {
    super.handleFileChanges(files);

    // Check if variants have changed
    const newVariants = this.detectVariantsFromFiles(files);
    if (!this.arraysEqual(newVariants, this.variants)) {
      this.logger.debug("Variants changed", { old: this.variants, new: newVariants });
      this.variants = newVariants;

      // Update config
      this.updateConfig({
        ...this.config,
        metadata: {
          ...this.config.metadata,
          variants: this.variants
        }
      });
    }
  }

  /**
   * Get the next available variant number
   */
  getNextVariantNumber(): number {
    if (this.variants.length === 0) {
      return 1;
    }
    return Math.max(...this.variants) + 1;
  }

  /**
   * Add a preview for a new variant
   */
  async addPreviewForVariant(variantNumber: number): Promise<PreviewInfo> {
    this.logger.debug("Adding preview for new variant", { variantNumber });

    const baseUrl = await getPreviewUrl(6006);
    const previewInfo: PreviewInfo = {
      port: 6006,
      ready: false,
      baseUrl
    };

    this.previewInfos.push(previewInfo);

    // Add to variants list if not already present
    if (!this.variants.includes(variantNumber)) {
      this.variants.push(variantNumber);
      this.variants.sort((a, b) => a - b);
    }

    this.verifyPreviewReady(previewInfo);
    return previewInfo;
  }

  /**
   * Duplicate a variant by copying its files
   * Note: This method returns the file operations that need to be performed
   * The actual file saving should be handled by the calling code
   */
  async duplicateVariant(sourceVariant: string, targetVariant: string, files: FileMap): Promise<Record<string, any>> {
    this.logger.debug("Duplicating variant", { sourceVariant, targetVariant });

    const sourceNumber = parseInt(sourceVariant.replace("variant", ""));
    const targetNumber = parseInt(targetVariant.replace("variant", ""));

    if (isNaN(sourceNumber) || isNaN(targetNumber)) {
      throw new TypeError(`Invalid variant numbers: source=${sourceNumber}, target=${targetNumber}`);
    }

    try {
      const sourceFiles = Object.entries(files)
        .filter(([path]) => path.includes(`variant${sourceNumber}`))
        .reduce((acc, [path, content]) => {
          const newPath = path.replace(`variant${sourceNumber}`, `variant${targetNumber}`);
          acc[newPath] = content;
          return acc;
        }, {} as Record<string, any>);

      // Add preview for the new variant
      await this.addPreviewForVariant(targetNumber);

      this.logger.debug("Variant duplication prepared", { fileCount: Object.keys(sourceFiles).length });

      // Return the files to be created - the caller should handle the actual file operations
      return sourceFiles;
    } catch (error) {
      this.logger.error("Failed to prepare variant duplication", error);
      throw error;
    }
  }

  private detectVariantsFromFiles(files: FileMap): number[] {
    const variants: Set<number> = new Set();

    for (const path in files) {
      const file = files[path];
      if (file?.type !== "folder") continue;

      const variantMatch = path.match(/\/(variant(\d+))\//);
      if (variantMatch) {
        const variantNumber = parseInt(variantMatch[2], 10);
        variants.add(variantNumber);
      }
    }

    return Array.from(variants).sort((a, b) => a - b);
  }

  private arraysEqual(a: number[], b: number[]): boolean {
    return a.length === b.length && a.every((val, index) => val === b[index]);
  }

  private async verifyPreviewReady(previewInfo: PreviewInfo): Promise<void> {
    try {
      this.logger.debug("Verifying variant preview readiness", {
        port: previewInfo.port,
        baseUrl: previewInfo.baseUrl
      });

      // Wait a bit for the server to start
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Try to fetch the preview URL to verify it's accessible
      await fetch(previewInfo.baseUrl, {
        method: 'HEAD',
        mode: 'no-cors'
      });

      previewInfo.ready = true;
      this.logger.debug("Variant preview is ready");
    } catch (error) {
      this.logger.warn("Variant preview not yet ready", error);
      // Don't throw - the preview might become ready later
    }
  }
}
