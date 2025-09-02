import { createScopedLogger } from "~/utils/logger";
import { previewRegistry } from "~/lib/stores/previewRegistry";

const logger = createScopedLogger("HotReloadService");

/**
 * Service to manage hot reloading of iframe previews after AI file edits
 */
class HotReloadService {
  private pendingReloads = new Set<string>();
  private reloadTimeout: NodeJS.Timeout | null = null;
  private isEnabled = true;
  private setupCompleted = new Set<string>();

  /**
   * Schedule a hot reload for a specific preview
   * Debounced to handle multiple file changes efficiently
   */
  scheduleReload(nodeId: string, reason = "file change") {
    if (!this.isEnabled) {
      logger.debug(`Hot reload disabled, skipping reload for ${nodeId}`);
      return;
    }

    // Only hot reload if initial setup is completed
    if (!this.setupCompleted.has(nodeId)) {
      logger.debug(`Initial setup not completed for ${nodeId}, skipping hot reload`);
      return;
    }

    logger.debug(`Scheduling hot reload for ${nodeId} (reason: ${reason})`);
    this.pendingReloads.add(nodeId);

    // Debounce multiple reloads
    if (this.reloadTimeout) {
      clearTimeout(this.reloadTimeout);
    }

    this.reloadTimeout = setTimeout(() => {
      this.executeReloads();
    }, 500); // 500ms debounce
  }

  /**
   * Schedule hot reloads for all registered previews
   */
  scheduleReloadAll(reason = "multiple file changes") {
    const allNodeIds = previewRegistry.getAllNodeIds();
    allNodeIds.forEach((nodeId) => {
      this.scheduleReload(nodeId, reason);
    });
  }

  /**
   * Execute all pending hot reloads
   */
  private executeReloads() {
    if (this.pendingReloads.size === 0) {
      return;
    }

    logger.debug(`Executing hot reloads for ${this.pendingReloads.size} previews`);

    this.pendingReloads.forEach((nodeId) => {
      try {
        previewRegistry.hotReload(nodeId);
      } catch (error) {
        logger.error(`Failed to hot reload preview ${nodeId}:`, error);
      }
    });

    this.pendingReloads.clear();
    this.reloadTimeout = null;
  }

  /**
   * Mark initial setup as completed for a preview
   */
  markSetupCompleted(nodeId: string) {
    logger.debug(`Marking setup completed for ${nodeId}`);
    this.setupCompleted.add(nodeId);
  }

  /**
   * Mark initial setup as not completed (e.g., when preview is unmounted)
   */
  markSetupNotCompleted(nodeId: string) {
    logger.debug(`Marking setup not completed for ${nodeId}`);
    this.setupCompleted.delete(nodeId);
    this.pendingReloads.delete(nodeId);
  }

  /**
   * Check if initial setup is completed for a preview
   */
  isSetupCompleted(nodeId: string): boolean {
    return this.setupCompleted.has(nodeId);
  }

  /**
   * Enable or disable hot reloading
   */
  setEnabled(enabled: boolean) {
    logger.debug(`Hot reload ${enabled ? "enabled" : "disabled"}`);
    this.isEnabled = enabled;

    if (!enabled && this.reloadTimeout) {
      clearTimeout(this.reloadTimeout);
      this.reloadTimeout = null;
      this.pendingReloads.clear();
    }
  }

  /**
   * Get current hot reload status
   */
  getStatus() {
    return {
      enabled: this.isEnabled,
      pendingReloads: Array.from(this.pendingReloads),
      setupCompleted: Array.from(this.setupCompleted),
    };
  }

  /**
   * Determine which previews should be reloaded based on changed files
   */
  determineAffectedPreviews(changedFiles: string[]): string[] {
    const allNodeIds = previewRegistry.getAllNodeIds();
    const affectedPreviews: string[] = [];

    // For now, reload all previews when any file changes
    // TODO: Implement smarter logic to determine which previews are affected by specific files
    for (const nodeId of allNodeIds) {
      if (this.setupCompleted.has(nodeId)) {
        affectedPreviews.push(nodeId);
      }
    }

    logger.debug(`Files changed: ${changedFiles.join(", ")}`);
    logger.debug(`Affected previews: ${affectedPreviews.join(", ")}`);

    return affectedPreviews;
  }

  /**
   * Handle file changes and trigger appropriate hot reloads
   */
  handleFileChanges(changedFiles: string[]) {
    if (changedFiles.length === 0) {
      return;
    }

    const affectedPreviews = this.determineAffectedPreviews(changedFiles);

    if (affectedPreviews.length === 0) {
      logger.debug("No previews affected by file changes");
      return;
    }

    // Schedule reloads for affected previews
    affectedPreviews.forEach((nodeId) => {
      this.scheduleReload(
        nodeId,
        `files changed: ${changedFiles.slice(0, 3).join(", ")}${changedFiles.length > 3 ? "..." : ""}`
      );
    });
  }
}

// Export singleton instance
export const hotReloadService = new HotReloadService();
