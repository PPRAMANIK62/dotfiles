import { atom } from "nanostores";

import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("PreviewsStore");

export type PreviewInfo = {
  port: number;
  ready: boolean;
  baseUrl: string;
};

export class PreviewsStore {
  #availablePreviews = new Map<number, PreviewInfo>();

  previews = atom<PreviewInfo[]>([]);

  constructor(_e2bSandboxPromise?: Promise<any>) {
    // No initialization needed - project managers handle their own setup
  }

  /**
   * Add a preview with specific URL
   */
  addPreview(port: number, baseUrl: string): PreviewInfo {
    const previewInfo = { port, ready: false, baseUrl };
    this.#availablePreviews.set(port, previewInfo);

    const previews = this.previews.get();
    previews.push(previewInfo);
    this.previews.set([...previews]);

    // Verify the preview URL is accessible
    this.#verifyPreviewReady(port, baseUrl);

    logger.debug("Added preview", { port, baseUrl });
    return previewInfo;
  }

  /**
   * Clear all previews
   */
  clearPreviews(): void {
    this.#availablePreviews.clear();
    this.previews.set([]);
    logger.debug("Cleared all previews");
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
