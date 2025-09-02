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
      // Write to E2B sandbox
      await this.#e2bRunner.runAction({
        type: "file",
        filePath: action.filePath,
        content: action.content,
      });

      logger.debug(`File written ${action.filePath}`);

      // Immediately update the files store to trigger hot reload (same as file manager)
      workbenchStore.files.setKey(action.filePath, {
        type: "file",
        content: action.content,
        isBinary: false
      });

      const projectId = getProjectIdFromUrl();

      if (projectId) {
        await updateFileInTree(projectId, action.filePath, action.content);
      }

      // Sync from sandbox to ensure consistency (but store is already updated)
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
   * Reload existing previews after file changes to ensure they reflect the latest changes
   */
  async #reloadPreviewsAfterFileChange() {
    try {
      logger.debug("Reloading previews after file change...");

      // Wait a moment for the file system to settle
      await new Promise(resolve => setTimeout(resolve, 500));

      // Try to trigger hot reload via postMessage first
      this.#notifyPreviewsOfFileChange();

      // Fallback to manual reload after a short delay if hot reload doesn't work
      setTimeout(() => {
        previewRegistry.reloadAll();
        logger.debug("Fallback: Manual iframe reload completed");
      }, 1500);

      logger.debug("Successfully triggered preview updates after file change");
    }
    catch (error) {
      logger.error("Failed to reload previews after file change", error);
      // Immediate fallback on error
      previewRegistry.reloadAll();
    }
  }

  /**
   * Notify preview iframes about file changes via postMessage
   * This allows them to trigger their own hot reload if supported
   */
  #notifyPreviewsOfFileChange() {
    try {
      const iframes = document.querySelectorAll('iframe[data-node-id]');

      for (const iframe of iframes) {
        if (iframe instanceof HTMLIFrameElement && iframe.contentWindow) {
          // Send a simple file change notification
          iframe.contentWindow.postMessage({
            type: 'FIDDLE_FILE_CHANGED',
            timestamp: Date.now(),
            source: 'ai-edit'
          }, '*');
        }
      }

      logger.debug(`Sent file change notifications to ${iframes.length} preview iframes`);
    }
    catch (error) {
      logger.debug("Failed to notify previews of file change", error);
    }
  }
}
