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

  // add method to get port for a specific variant number
  getPortForVariant(variantNumber: number): number {
    const port = this.#basePort + variantNumber;
    logger.debug("Getting port for variant", { variantNumber, port });

    return port;
  }

  // method to add preview with specific URL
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

  // add method to manually add previews with variant number
  async addPreviewForVariant(variantNumber: number) {
    const port = this.getPortForVariant(variantNumber);

    const url = await getPreviewUrl(port);

    logger.debug("Adding preview for variant", {
      variantNumber,
      port,
      url,
      existingPreviews: Array.from(this.#availablePreviews.keys()),
    });

    // initialize as not ready, will be verified
    const previewInfo = { port, ready: false, baseUrl: url };
    this.#availablePreviews.set(port, previewInfo);

    const previews = this.previews.get();
    previews.push(previewInfo);
    this.previews.set([...previews]);

    // Verify the preview URL is accessible
    this.#verifyPreviewReady(port, url);

    return previewInfo;
  }

  // method to set up preview URLs for all detected variants or simple Next.js app
  async setupPreviewsForDetectedVariants() {
    try {
      logger.debug("Setting up previews...");

      // Detect all variants in the sandbox filesystem
      const variantNumbers = await detectVariants();

      logger.debug("Detected variants:", variantNumbers);

      // Check if variants have changed (but always run on first initialization)
      const variantsChanged
        = !this.#hasInitialized
          || variantNumbers.length !== this.#previousVariants.length
          || !variantNumbers.every((variant, index) => variant === this.#previousVariants[index]);

      // Only proceed if variants have actually changed or this is the first run
      if (!variantsChanged) {
        logger.debug("Variants unchanged, skipping preview setup", {
          current: variantNumbers,
          previous: this.#previousVariants
        });
        return this.previews.get();
      }

      // Update previous variants and mark as initialized
      this.#previousVariants = [...variantNumbers];
      this.#hasInitialized = true;

      logger.debug("Variants changed, setting up new previews", { variantNumbers });

      // Get the base host URL from the sandbox
      const hostUrl = await getPreviewUrl();

      // Clear existing previews
      this.#availablePreviews.clear();
      this.previews.set([]);

      // Create preview info for each detected variant
      const previewInfos: PreviewInfo[] = [];

      if (variantNumbers.length === 0) {
        // No variants detected - this is likely a simple Next.js app
        logger.debug("No variants detected, setting up single Next.js app preview");

        const previewInfo: PreviewInfo = {
          port: this.#basePort,
          ready: false,
          baseUrl: hostUrl,
        };

        this.#availablePreviews.set(this.#basePort, previewInfo);
        previewInfos.push(previewInfo);

        logger.debug("Added preview for Next.js app", {
          baseUrl: hostUrl,
          port: this.#basePort,
        });

        // Verify the preview URL is accessible
        this.#verifyPreviewReady(this.#basePort, hostUrl);
      }
      else {
        // Variants detected - use the existing variant-based logic
        for (const variantNumber of variantNumbers) {
          const port = this.#basePort; // All variants use the same port (6006)
          const baseUrl = `${hostUrl}`;

          const previewInfo: PreviewInfo = {
            port,
            ready: false,
            baseUrl,
          };

          this.#availablePreviews.set(port + variantNumber, previewInfo);
          previewInfos.push(previewInfo);

          logger.debug("Added preview for variant", {
            variantNumber,
            baseUrl,
            port,
          });

          // Verify the preview URL is accessible
          this.#verifyPreviewReady(port + variantNumber, baseUrl);
        }
      }

      // Update the previews atom
      this.previews.set(previewInfos);

      logger.debug("Successfully set up previews", {
        count: previewInfos.length,
        variants: variantNumbers.length > 0 ? variantNumbers : ["nextjs-app"],
      });

      return previewInfos;
    }
    catch (error) {
      logger.error("Failed to setup previews", error);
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
