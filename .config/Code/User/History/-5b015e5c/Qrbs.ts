import type { MapStore } from "nanostores";

import { map } from "nanostores";

import type { fiddleAction } from "~/types/actions";

import { createE2BRunner } from "~/lib/e2b/e2b-runner";
import { activeNodeStore } from "~/lib/stores/selection";
import { workbenchStore } from "~/lib/stores/workbench";
import { addOrUpdateEditorConfig, updateFileInTree } from "~/lib/supabase/projectService";
import { createScopedLogger } from "~/utils/logger";
import { getProjectIdFromUrl } from "~/utils/projectUtils";
import { unreachable } from "~/utils/unreachable";
import { environmentFactory, BaseEnvironment } from "../environments";
import type { FileMap } from "../stores/files";
import { shouldUseLegacyPreviewSetup } from "../compatibility/demo-projects";
import type { Action } from "../environments/base";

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
  #currentEnvironment: BaseEnvironment | null = null;

  actions: ActionsMap = map({});

  /**
   * Convert FileMap to FileStructure for environment detection
   */
  private convertFileMapToFileStructure(fileMap: FileMap): Record<string, any> {
    const result: Record<string, any> = {};

    for (const [path, dirent] of Object.entries(fileMap)) {
      if (dirent) {
        result[path] = {
          type: dirent.type === 'file' ? 'file' : 'directory',
          content: dirent.type === 'file' ? dirent.content : undefined,
          isBinary: dirent.type === 'file' ? dirent.isBinary : undefined
        };
      }
    }

    return result;
  }

  constructor(_e2bSandboxPromise: Promise<any>, onError: (error: string) => void) {
    this.#onError = onError;
    this.#e2bRunner = createE2BRunner({
      onOutput: output => logger.debug("Output:", output),
      onError: error => this.#onError(error),
    });

    // Initialize environment when possible
    this.#initializeEnvironment();
  }

  /**
   * Initialize environment for the current project
   */
  async #initializeEnvironment() {
    try {
      const projectId = getProjectIdFromUrl();
      if (!projectId) return;

      const fileMap = workbenchStore.files.get();
      const fileStructure = this.convertFileMapToFileStructure(fileMap);

      this.#currentEnvironment = await environmentFactory.getEnvironment(projectId, fileStructure);

      logger.debug('ActionRunner environment initialized', {
        projectId,
        environmentType: this.#currentEnvironment.type
      });
    } catch (error) {
      logger.warn('Failed to initialize ActionRunner environment', error);
    }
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
      // Use environment for file action if available
      const projectId = getProjectIdFromUrl();

      if (projectId && this.#currentEnvironment) {
        // Use environment-specific file handling
        await this.#currentEnvironment.handleFileChange(action.filePath, action.content);
      }

      // Always run the actual file write through E2B
      await this.#e2bRunner.runAction({
        type: "file",
        filePath: action.filePath,
        content: action.content,
      });

      logger.debug(`File written ${action.filePath}`);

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
      logger.debug("All file actions complete, setting up previews with environment...");

      // Wait a bit for the dev server to start
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Get project files for environment detection
      const projectId = getProjectIdFromUrl();
      const fileMap = workbenchStore.files.get();
      const fileStructure = this.convertFileMapToFileStructure(fileMap);

      if (projectId && !shouldUseLegacyPreviewSetup(projectId)) {
        // Use new environment-based preview setup for non-demo projects
        const environment = await environmentFactory.getEnvironment(projectId, fileStructure);
        await environment.setupPreviews();

        logger.debug("Successfully set up previews with environment", {
          projectId,
          environmentType: environment.type
        });
      } else {
        // Fallback to old method for demo projects and null projectId
        await workbenchStore.setupPreviewsForDetectedVariants();
      }

      this.#hasSetupPreviews = true;
    }
    catch (error) {
      logger.error("Failed to setup previews", error);

      // Fallback to old method
      try {
        await workbenchStore.setupPreviewsForDetectedVariants();
        this.#hasSetupPreviews = true;
      } catch (fallbackError) {
        logger.error("Fallback preview setup also failed", fallbackError);
      }
    }
  }
}
