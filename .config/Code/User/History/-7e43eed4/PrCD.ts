import { atom } from "nanostores";

import { getPreviewUrl } from "~/lib/e2b";
import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("PreviewsStore");

export type PreviewInfo = {
  port: number;
  ready: boolean;
  baseUrl: string;
};

/**
 * Legacy PreviewsStore - kept for backward compatibility with demo projects
 * New projects should use environment-specific preview strategies instead
 *
 * @deprecated Use environment-specific preview strategies for new projects
 */
export class PreviewsStore {
  #availablePreviews = new Map<number, PreviewInfo>();

  previews = atom<PreviewInfo[]>([]);

  constructor(_e2bSandboxPromise?: Promise<any>) {
    // Legacy constructor - no initialization needed for new architecture
  }

  /**
   * Add preview with specific URL - kept for backward compatibility
   * @deprecated Use environment-specific preview strategies for new projects
   */
  addPreview(port: number, baseUrl: string) {
    const previewInfo = { port, ready: false, baseUrl };
    this.#availablePreviews.set(port, previewInfo);

    const previews = this.previews.get();
    previews.push(previewInfo);
    this.previews.set([...previews]);

    // Verify the preview URL is accessible
    this.#verifyPreviewReady(port, baseUrl);

    return previewInfo;
  }

  /**
   * Add preview for variant - kept for backward compatibility
   * @deprecated Use VariantEnvironment for new projects
   */
  async addPreviewForVariant(variantNumber: number) {
    const port = 6006 + variantNumber; // Simple port calculation
    const url = await getPreviewUrl(port);

    logger.debug("Adding preview for variant", {
      variantNumber,
      port,
      url,
      existingPreviews: Array.from(this.#availablePreviews.keys()),
    });

    const previewInfo = { port, ready: false, baseUrl: url };
    this.#availablePreviews.set(port, previewInfo);

    const previews = this.previews.get();
    previews.push(previewInfo);
    this.previews.set([...previews]);

    // Verify the preview URL is accessible
    this.#verifyPreviewReady(port, url);

    return previewInfo;
  }

  /**
   * Legacy method for setting up previews - kept for backward compatibility with demo projects
   * @deprecated Use environment-specific preview strategies for new projects
   */
  async setupPreviewsForDetectedVariants() {
    logger.warn("Using deprecated setupPreviewsForDetectedVariants - consider using environment-specific preview strategies");

    try {
      // Simple fallback for demo projects - just setup a basic preview on port 6006
      const hostUrl = await getPreviewUrl(6006);

      const previewInfo: PreviewInfo = {
        port: 6006,
        ready: false,
        baseUrl: hostUrl,
      };

      this.#availablePreviews.set(6006, previewInfo);
      this.previews.set([previewInfo]);

      // Verify the preview URL is accessible
      this.#verifyPreviewReady(6006, hostUrl);

      logger.debug("Legacy preview setup complete", { port: 6006, baseUrl: hostUrl });
      return [previewInfo];
    } catch (error) {
      logger.error("Failed to setup legacy previews", error);
      throw error;
    }
  }

  // method to verify if a preview URL is accessible and mark as ready
  async #verifyPreviewReady(port: number, baseUrl: string) {
    try {
      logger.debug("Verifying preview readiness", { port, baseUrl });

      // Wait a bit for the server to start
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Try to fetch the preview URL to verify it's accessible
      await fetch(baseUrl, {
        method: 'HEAD',
        mode: 'no-cors' // Avoid CORS issues
      });

      // Mark as ready since the fetch didn't throw an error
      // (no-cors mode doesn't give us response status, but no error means it's accessible)
      const preview = this.#availablePreviews.get(port);
      if (preview) {
        preview.ready = true;
        this.#availablePreviews.set(port, preview);

        // Update the previews atom to trigger reactivity
        const previews = this.previews.get();
        const updatedPreviews = previews.map(p =>
          p.port === port ? { ...p, ready: true } : p
        );
        this.previews.set(updatedPreviews);

        logger.debug("Preview marked as ready", { port, baseUrl });
      }
    } catch (error) {
      logger.warn("Preview verification failed, will retry", { port, baseUrl, error });

      // Retry after a longer delay
      setTimeout(() => {
        this.#verifyPreviewReady(port, baseUrl);
      }, 5000);
    }
  }

  #init() {
    logger.debug("PreviewsStore initialized with E2B integration");
  }

  // method to manually mark a preview as ready (useful for debugging)
  markPreviewReady(port: number) {
    const preview = this.#availablePreviews.get(port);
    if (preview) {
      preview.ready = true;
      this.#availablePreviews.set(port, preview);

      // Update the previews atom to trigger reactivity
      const previews = this.previews.get();
      const updatedPreviews = previews.map(p =>
        p.port === port ? { ...p, ready: true } : p
      );
      this.previews.set(updatedPreviews);

      logger.debug("Preview manually marked as ready", { port });
    }
  }

  dispose() {
    logger.debug("PreviewsStore disposed");
  }
}
