import { async } from "fast-glob";
import { atom } from "nanostores";
import { boolean, number, string } from "zod";

import { detectVariants, getPreviewUrl } from "~/lib/e2b";
import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("PreviewsStore");

export type PreviewInfo = {
  port: number;
  ready: boolean;
  baseUrl: string;
};

export class PreviewsStore {
  #availablePreviews = new Map<number, PreviewInfo>();
  #basePort = 6006;

  previews = atom<PreviewInfo[]>([]);

  constructor(_e2bSandboxPromise?: Promise<any>) {
    this.#init();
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

  // method to set up preview URLs for modern React/Next.js apps (with legacy variant support)
  async setupPreviewsForDetectedVariants() {
    try {
      logger.debug("Setting up previews...");

      // Check if previews are already set up to avoid unnecessary recreation
      if (this.#availablePreviews.size > 0) {
        logger.debug("Previews already set up, skipping recreation to avoid iframe reloads");
        return;
      }

      // Get the base host URL from the sandbox
      const hostUrl = await getPreviewUrl();

      // For modern React/Next.js projects, skip variant detection and use simple setup
      const shouldUseVariants = await this.#shouldUseVariantSystem();

      // Create preview info
      const previewInfos: PreviewInfo[] = [];

      if (!shouldUseVariants) {
        // Modern React/Next.js app - simple single preview setup
        logger.debug("Setting up single React/Next.js app preview");

        const previewInfo: PreviewInfo = {
          port: this.#basePort,
          ready: false,
          baseUrl: hostUrl,
        };

        this.#availablePreviews.set(this.#basePort, previewInfo);
        previewInfos.push(previewInfo);

        logger.debug("Added preview for React/Next.js app", {
          baseUrl: hostUrl,
          port: this.#basePort,
        });

        // Verify the preview URL is accessible
        this.#verifyPreviewReady(this.#basePort, hostUrl);
      } else {
        // Legacy projects - use variant detection
        logger.debug("Using legacy variant system");

        // Detect all variants in the sandbox filesystem
        const variantNumbers = await detectVariants();
        logger.debug("Detected variants:", variantNumbers);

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
    } catch (error) {
      logger.error("Failed to setup previews", error);
      throw error;
    }
  }

  // Determine if we should use the legacy variant system
  async #shouldUseVariantSystem(): Promise<boolean> {
    // For now, always use the modern single preview approach for React/Next.js
    // This can be enhanced later to detect legacy projects that need variants
    return false;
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
