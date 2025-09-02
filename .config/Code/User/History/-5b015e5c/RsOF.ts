import type { MapStore } from "nanostores";

import { map } from "nanostores";

import type { fiddleAction } from "~/types/actions";

import { createE2BRunner } from "~/lib/e2b/e2b-runner";
import { activeNodeStore } from "~/lib/stores/selection";
import { workbenchStore } from "~/lib/stores/workbench";
import { previewRegistry } from "~/lib/stores/previewRegistry";
import { addOrUpdateEditorConfig, updateFileInTree } from "~/lib/supabase/projectService";
import { createScopedLogger } from "~/utils/logger";
import { getProjectIdFromUrl } from "~/utils/projectUtils";
import { unreachable } from "~/utils/unreachable";

import type { ActionCallbackData } from "./message-parser";

const logger = createScopedLogger("ActionRunner");

export type ActionStatus = "pending" | "running" | "complete" | "aborted" | "failed";

export type BaseActionState = fiddleAction & {
  status: Exclude<ActionStatus, "failed">;
  abort: () => void;
  executed: boolean;
  abortSignal: AbortSignal;
};

export type FailedActionState = fiddleAction
  & Omit<BaseActionState, "status"> & {
    status: Extract<ActionStatus, "failed">;
    error: string;
  };

export type ActionState = BaseActionState | FailedActionState;

type BaseActionUpdate = Partial<Pick<BaseActionState, "status" | "abort" | "executed">>;

export type ActionStateUpdate
  = | BaseActionUpdate
    | (Omit<BaseActionUpdate, "status"> & { status: "failed"; error: string });

type ActionsMap = MapStore<Record<string, ActionState>>;

export class ActionRunner {
  #e2bRunner: ReturnType<typeof createE2BRunner>;
  #currentExecutionPromise: Promise<void> = Promise.resolve();
  #onError: (error: string) => void;
  #lastError: string | null = null;
  #hasSetupPreviews: boolean = false;

  actions: ActionsMap = map({});

  constructor(_e2bSandboxPromise: Promise<any>, onError: (error: string) => void) {
    this.#onError = onError;
    this.#e2bRunner = createE2BRunner({
      onOutput: output => logger.debug("Output:", output),
      onError: error => this.#onError(error),
    });
  }

  addAction(data: ActionCallbackData) {
    const { actionId } = data;

    const actions = this.actions.get();
    const action = actions[actionId];

    if (action) {
      // action already added
      return;
    }

    const abortController = new AbortController();

    this.actions.setKey(actionId, {
      ...data.action,
      status: "pending",
      executed: false,
      abort: () => {
        abortController.abort();
        this.#updateAction(actionId, { status: "aborted" });
      },
      abortSignal: abortController.signal,
    });

    this.#currentExecutionPromise.then(() => {
      this.#updateAction(actionId, { status: "running" });
    });
  }

  async runAction(data: ActionCallbackData) {
    const { actionId } = data;
    const action = this.actions.get()[actionId];

    if (!action) {
      unreachable(`Action ${actionId} not found`);
    }

    if (action.executed) {
      return;
    }

    this.#updateAction(actionId, { ...action, ...data.action, executed: true });

    this.#currentExecutionPromise = this.#currentExecutionPromise
      .then(() => {
        return this.#executeAction(actionId);
      })
      .catch((error) => {
        console.error("Action failed:", error);
      });
  }

  async #executeAction(actionId: string) {
    const action = this.actions.get()[actionId];

    this.#updateAction(actionId, { status: "running" });

    try {
      switch (action.type) {
        case "shell": {
          await this.#runShellAction(action);
          break;
        }
        case "file": {
          await this.#runFileAction(action);
          break;
        }
        case "genEditor": {
          await this.#runGenEditorAction(action);
          break;
        }
      }

      this.#updateAction(actionId, { status: action.abortSignal.aborted ? "aborted" : "complete" });

      // Check if all file actions are complete and setup previews
      await this.#checkAndSetupPreviews();

      // Reload existing previews after file actions complete
      if (action.type === "file") {
        await this.#reloadPreviewsAfterFileChange();
      }
    }
    catch (error) {
      this.#updateAction(actionId, { status: "failed", error: "Action failed" });

      // re-throw the error to be caught in the promise chain
      throw error;
    }
  }

  async #runShellAction(action: ActionState) {
    if (action.type !== "shell") {
      unreachable("Expected shell action");
    }

    try {
      await this.#e2bRunner.runAction({
        type: "shell",
        content: action.content,
      });
    }
    catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      if (errorMessage !== this.#lastError) {
        this.#lastError = errorMessage;
        this.#onError(`Failed to execute command: ${errorMessage}`);
      }

      console.error("Shell action failed:", error);
    }
  }

  async #runFileAction(action: ActionState) {
    if (action.type !== "file") {
      unreachable("Expected file action");
    }

    try {
      await this.#e2bRunner.runAction({
        type: "file",
        filePath: action.filePath,
        content: action.content,
      });

      logger.debug(`File written ${action.filePath}`);

      const projectId = getProjectIdFromUrl();

      if (projectId) {
        await updateFileInTree(projectId, action.filePath, action.content);
      }

      await workbenchStore.syncFilesFromSandbox();
    }
    catch (error) {
      logger.debug("Failed to write file\n\n", error);
    }
  }

  async #runGenEditorAction(action: ActionState) {
    if (action.type !== "genEditor") {
      unreachable("Expected genEditor action");
    }

    logger.debug("GenEditor content:", action.content);

    const configId = action.id;
    let nodeId = activeNodeStore.nodeId.get();

    if (!nodeId) {
      nodeId = 'preview-1'; // Default to preview-1
    }

    const config = JSON.parse(action.content);

    return addOrUpdateEditorConfig(nodeId, configId, config);
  }

  #updateAction(id: string, newState: ActionStateUpdate) {
    const actions = this.actions.get();

    this.actions.setKey(id, { ...actions[id], ...newState });
  }

  /**
   * Check if all file actions are complete and setup previews for detected variants
   */
  async #checkAndSetupPreviews() {
    // Only setup previews once per session
    if (this.#hasSetupPreviews) {
      return;
    }

    const actions = this.actions.get();
    const fileActions = Object.values(actions).filter(action => action.type === "file");

    // Check if there are any file actions and if they are all complete
    if (fileActions.length === 0) {
      return;
    }

    const allFileActionsComplete = fileActions.every(action =>
      action.status === "complete" || action.status === "aborted",
    );

    if (!allFileActionsComplete) {
      return;
    }

    try {
      logger.debug("All file actions complete, setting up previews for detected variants...");

      // Wait a bit for the dev server to start
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Setup previews for all detected variants
      await workbenchStore.setupPreviewsForDetectedVariants();

      this.#hasSetupPreviews = true;

      logger.debug("Successfully set up previews for detected variants");
    }
    catch (error) {
      logger.error("Failed to setup previews for detected variants", error);
    }
  }

  /**
   * Trigger hot reloading for AI file changes
   */
  async #reloadPreviewsAfterFileChange() {
    try {
      logger.debug("Triggering hot reload after file change...");

      // Wait a moment for the file system to settle
      await new Promise(resolve => setTimeout(resolve, 500));

      // Option 1: Try to trigger Vite HMR via postMessage to iframes
      await this.#triggerViteHMR();

      // Option 2: Fallback to manual iframe reload if HMR doesn't work
      setTimeout(() => {
        previewRegistry.reloadAll();
        logger.debug("Fallback: Manual iframe reload completed");
      }, 1000);

      logger.debug("Hot reload trigger completed");
    }
    catch (error) {
      logger.error("Failed to trigger hot reload after file change", error);
      // Fallback to manual reload on error
      previewRegistry.reloadAll();
    }
  }

  /**
   * Attempt to trigger Vite HMR by sending file change notifications to iframes
   */
  async #triggerViteHMR() {
    try {
      // Method 1: Send HMR messages to iframes
      await this.#sendHMRMessages();

      // Method 2: Try to connect to Vite WebSocket directly
      await this.#triggerViteWebSocket();

      // Method 3: Try to trigger file system events in E2B sandbox
      await this.#triggerFileSystemEvents();

      logger.debug("HMR trigger attempts completed");
    }
    catch (error) {
      logger.debug("Failed to trigger Vite HMR", error);
    }
  }

  /**
   * Send HMR update messages to preview iframes
   */
  async #sendHMRMessages() {
    const iframes = document.querySelectorAll('iframe[data-node-id]');

    for (const iframe of iframes) {
      if (iframe instanceof HTMLIFrameElement && iframe.contentWindow) {
        // Send HMR update message to trigger hot reload
        iframe.contentWindow.postMessage({
          type: 'vite:invalidate',
          path: '*', // Invalidate all modules
          timestamp: Date.now()
        }, '*');

        // Also try the standard HMR update format
        iframe.contentWindow.postMessage({
          type: 'vite:update',
          updates: [{
            type: 'js-update',
            timestamp: Date.now(),
            path: '*'
          }]
        }, '*');
      }
    }

    logger.debug("Sent HMR update messages to preview iframes");
  }

  /**
   * Try to connect to Vite dev server WebSocket and send update message
   */
  async #triggerViteWebSocket() {
    try {
      // Get preview URLs and try to connect to their WebSocket endpoints
      const previews = workbenchStore.previews.get();

      for (const preview of previews) {
        if (preview.ready && preview.baseUrl) {
          // Try to send WebSocket message to Vite dev server
          const baseWsUrl = preview.baseUrl.replace('http://', 'ws://').replace('https://', 'wss://');
          const wsUrl = `${baseWsUrl}/__vite_hmr`;

          try {
            const ws = new WebSocket(wsUrl);

            ws.onopen = () => {
              // Send HMR update message
              ws.send(JSON.stringify({
                type: 'update',
                updates: [{
                  type: 'js-update',
                  timestamp: Date.now(),
                  path: '*'
                }]
              }));

              setTimeout(() => ws.close(), 1000);
            };

            ws.onerror = () => {
              // Silently fail - this is expected if WebSocket isn't available
            };
          }
          catch {
            // Silently fail - WebSocket might not be available
          }
        }
      }

      logger.debug("Attempted Vite WebSocket HMR trigger");
    }
    catch (error) {
      logger.debug("Failed to trigger Vite WebSocket HMR", error);
    }
  }

  /**
   * Trigger file system events in E2B sandbox to notify dev servers
   */
  async #triggerFileSystemEvents() {
    try {
      // Touch a dummy file to trigger file watcher events
      // This can help notify Vite/Storybook dev servers about changes
      await this.#e2bRunner.runAction({
        type: "shell",
        content: "touch /home/user/.hmr-trigger && rm /home/user/.hmr-trigger"
      });

      logger.debug("Triggered file system events in sandbox");
    }
    catch (error) {
      logger.debug("Failed to trigger file system events", error);
    }
  }
}
