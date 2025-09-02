import { createScopedLogger } from "~/utils/logger";

import { getE2BSandbox, getPreviewUrl, writeFile } from "./index";

const logger = createScopedLogger("E2BRunner");

export type FileAction = {
  type: "file";
  filePath: string;
  content: string;
};

export type ShellAction = {
  type: "shell";
  content: string;
};

export type Action = FileAction | ShellAction;

/**
 * Action runner for E2B sandbox
 */
export class E2BRunner {
  private onOutput?: (output: string) => void;
  private onError?: (error: string) => void;

  constructor(options?: {
    onOutput?: (output: string) => void;
    onError?: (error: string) => void;
  }) {
    this.onOutput = options?.onOutput;
    this.onError = options?.onError;
  }

  /**
   * Run a single action
   */
  async runAction(action: Action): Promise<void> {
    try {
      if (action.type === "file") {
        await this.runFileAction(action);
      }
      else if (action.type === "shell") {
        await this.runShellAction(action);
      }
    }
    catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Action failed", { action, error: errorMessage });
      this.onError?.(errorMessage);
      throw error;
    }
  }

  /**
   * Write a file to the sandbox
   */
  private async runFileAction(action: FileAction): Promise<void> {
    await writeFile(action.filePath, action.content);
  }

  /**
   * Execute a shell command
   */
  private async runShellAction(action: ShellAction): Promise<void> {
    logger.debug(`Executing command: ${action.content}`);

    const sandbox = await getE2BSandbox();

    try {
      const result = await sandbox.commands.run(action.content, {
        onStdout: (data) => {
          this.onOutput?.(data);
        },
        onStderr: (data) => {
          this.onError?.(data);
        },
      });

      if (result.exitCode !== 0) {
        throw new Error(`Command failed with exit code ${result.exitCode}`);
      }
    }
    catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error("Shell command failed", { command: action.content, error: errorMessage });
      throw error;
    }
  }

  /**
   * Get the preview URL for the running application
   */
  async getPreviewUrl(port: number = 6006): Promise<string> {
    return getPreviewUrl(port);
  }
}

/**
 * Create a e2b runner instance
 */
export function createE2BRunner(options?: {
  onOutput?: (output: string) => void;
  onError?: (error: string) => void;
}): E2BRunner {
  return new E2BRunner(options);
}
