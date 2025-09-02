import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("HotReloadManager");

export type ReloadStrategy = "hot" | "soft" | "harsh";

export interface HotReloadOptions {
  strategy?: ReloadStrategy;
  timeout?: number;
  retries?: number;
}

export interface PreviewInstance {
  nodeId: string;
  iframeRef: HTMLIFrameElement;
  url: string;
  supportsHotReload: boolean;
}

/**
 * Centralized hot reload manager that coordinates smooth updates across all iframes
 * Implements progressive reload strategies: hot reload → soft reload → harsh reload
 */
class HotReloadManager {
  private previews = new Map<string, PreviewInstance>();
  private reloadTimeouts = new Map<string, NodeJS.Timeout>();

  /**
   * Register a preview instance for hot reload management
   */
  register(nodeId: string, iframeRef: HTMLIFrameElement, url: string) {
    const supportsHotReload = this.detectHotReloadSupport(url);

    this.previews.set(nodeId, {
      nodeId,
      iframeRef,
      url,
      supportsHotReload,
    });

    logger.debug("Preview registered for hot reload", { nodeId, url, supportsHotReload });
  }

  /**
   * Unregister a preview instance
   */
  unregister(nodeId: string) {
    // Clear any pending timeouts
    const timeout = this.reloadTimeouts.get(nodeId);
    if (timeout) {
      clearTimeout(timeout);
      this.reloadTimeouts.delete(nodeId);
    }

    this.previews.delete(nodeId);
    logger.debug("Preview unregistered from hot reload", { nodeId });
  }

  /**
   * Trigger hot reload for a specific preview
   */
  async hotReload(nodeId: string, options: HotReloadOptions = {}): Promise<boolean> {
    const preview = this.previews.get(nodeId);
    if (!preview) {
      logger.warn("Preview not found for hot reload", { nodeId });
      return false;
    }

    const { strategy = "hot", timeout = 3000, retries = 2 } = options;

    logger.debug("Starting hot reload", { nodeId, strategy, timeout, retries });

    // Try progressive reload strategies
    if (strategy === "hot" && preview.supportsHotReload) {
      const success = await this.tryHotReload(preview, timeout);
      if (success) return true;

      // Fallback to soft reload
      logger.debug("Hot reload failed, falling back to soft reload", { nodeId });
      return this.trySoftReload(preview);
    }

    if (strategy === "soft" || strategy === "hot") {
      const success = this.trySoftReload(preview);
      if (success) return true;

      // Fallback to harsh reload only if explicitly requested or all else fails
      if (retries > 0) {
        logger.debug("Soft reload failed, falling back to harsh reload", { nodeId });
        return this.tryHarshReload(preview);
      }
    }

    if (strategy === "harsh") {
      return this.tryHarshReload(preview);
    }

    return false;
  }

  /**
   * Trigger hot reload for all registered previews
   */
  async hotReloadAll(options: HotReloadOptions = {}): Promise<void> {
    const promises = Array.from(this.previews.keys()).map((nodeId) => this.hotReload(nodeId, options));

    await Promise.allSettled(promises);
  }

  /**
   * Try hot reload via postMessage (leverages dev server HMR)
   */
  private async tryHotReload(preview: PreviewInstance, timeout: number): Promise<boolean> {
    return new Promise((resolve) => {
      const { iframeRef, nodeId } = preview;

      if (!iframeRef.contentWindow) {
        resolve(false);
        return;
      }

      // Check if iframe is still accessible (not disconnected)
      try {
        // Try to access the iframe's location to test connectivity
        iframeRef.contentWindow.location.href;
      } catch (error) {
        logger.debug("Iframe connection lost, skipping hot reload", { nodeId, error });
        resolve(false);
        return;
      }

      let resolved = false;

      // Set up response listener
      const handleMessage = (event: MessageEvent) => {
        if (event.source !== iframeRef.contentWindow) return;

        if (event.data.type === "HOT_RELOAD_SUCCESS") {
          if (!resolved) {
            resolved = true;
            window.removeEventListener("message", handleMessage);
            logger.debug("Hot reload successful", { nodeId });
            resolve(true);
          }
        } else if (event.data.type === "HOT_RELOAD_FAILED") {
          if (!resolved) {
            resolved = true;
            window.removeEventListener("message", handleMessage);
            logger.debug("Hot reload failed", { nodeId, reason: event.data.reason });
            resolve(false);
          }
        }
      };

      window.addEventListener("message", handleMessage);

      // Send hot reload request with error handling
      try {
        iframeRef.contentWindow.postMessage(
          {
            type: "HOT_RELOAD_REQUEST",
            timestamp: Date.now(),
          },
          "*"
        );
      } catch (error) {
        // PostMessage failed, likely due to connection issues
        logger.debug("PostMessage failed, iframe may be disconnected", { nodeId, error });
        window.removeEventListener("message", handleMessage);
        resolve(false);
        return;
      }

      // Timeout fallback
      const timeoutId = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          window.removeEventListener("message", handleMessage);
          logger.debug("Hot reload timeout", { nodeId });
          resolve(false);
        }
      }, timeout);

      this.reloadTimeouts.set(nodeId, timeoutId);
    });
  }

  /**
   * Try soft reload (direct src change without about:blank)
   */
  private trySoftReload(preview: PreviewInstance): boolean {
    const { iframeRef, url, nodeId } = preview;

    try {
      // Check if iframe is still in DOM and accessible
      if (!iframeRef.parentNode || !document.contains(iframeRef)) {
        logger.debug("Iframe no longer in DOM, skipping soft reload", { nodeId });
        return false;
      }

      // Add cache busting parameter to force reload
      const urlWithCacheBust = this.addCacheBust(url);

      // Set up error handling for load failures
      const handleLoadError = () => {
        logger.debug("Soft reload load error detected", { nodeId });
        iframeRef.removeEventListener("error", handleLoadError);
      };

      iframeRef.addEventListener("error", handleLoadError, { once: true });
      iframeRef.src = urlWithCacheBust;

      logger.debug("Soft reload triggered", { nodeId, url: urlWithCacheBust });
      return true;
    } catch (error) {
      logger.error("Soft reload failed", { nodeId, error });
      return false;
    }
  }

  /**
   * Try harsh reload (about:blank then target URL - original behavior)
   */
  private tryHarshReload(preview: PreviewInstance): boolean {
    const { iframeRef, url, nodeId } = preview;

    try {
      // Original harsh reload behavior
      iframeRef.src = "about:blank";

      setTimeout(() => {
        const urlWithCacheBust = this.addCacheBust(url);
        iframeRef.src = urlWithCacheBust;
      }, 100);

      logger.debug("Harsh reload triggered", { nodeId });
      return true;
    } catch (error) {
      logger.error("Harsh reload failed", { nodeId, error });
      return false;
    }
  }

  /**
   * Detect if a URL supports hot reload based on the dev server type
   */
  private detectHotReloadSupport(url: string): boolean {
    // Check for common dev server patterns that support HMR
    const hmrPatterns = [
      /localhost:\d+/, // Local dev servers
      /127\.0\.0\.1:\d+/, // Local dev servers
      /vite/i, // Vite dev server
      /webpack/i, // Webpack dev server
      /storybook/i, // Storybook
    ];

    return hmrPatterns.some((pattern) => pattern.test(url));
  }

  /**
   * Add cache busting parameter to URL
   */
  private addCacheBust(url: string): string {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}_t=${Date.now()}`;
  }

  /**
   * Get status of all registered previews
   */
  getStatus() {
    return Array.from(this.previews.values()).map((preview) => ({
      nodeId: preview.nodeId,
      url: preview.url,
      supportsHotReload: preview.supportsHotReload,
    }));
  }
}

// Export singleton instance
export const hotReloadManager = new HotReloadManager();
