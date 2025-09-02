import { Sandbox } from "@e2b/code-interpreter";

import { env } from "~/env";
import { createScopedLogger } from "~/utils/logger";

import { ensureInjectionListener, processHTMLFile } from "./html-injection";
import {
  clearSandboxSession,
  getCurrentProjectId,
  initializeSessionManagement,
  loadSandboxSession,
  saveSandboxSession,
  validateSandboxSession,
} from "./sessions";
import { isDemoMode } from "../config/features";
import { projectTypeManager, ProjectType } from "../project-types";
import { isDemoProject, getDemoTemplate } from "../compatibility/demo-projects";

const logger = createScopedLogger("E2BSandbox");

// E2B Template Configuration
const E2B_TEMPLATE_NAME = isDemoMode() ? "fiddle-template-test-2" : "fiddle-template";
const E2B_REACT_TEMPLATE_NAME = "fiddle-template-react";
const E2B_VANILLA_TEMPLATE_NAME = "fiddle-template-vanilla";

/**
 * Get template for project - preserves demo project logic, uses project type detection for others
 */
export function getTemplateForProject(projectId: string, files?: Record<string, any>): string {
  // Keep demo projects unchanged (hardcoded project IDs)
  if (projectId === "546" || projectId === "516" || projectId === "demo-storybook") {
    return E2B_TEMPLATE_NAME;
  }

  // For other projects, use project type detection if files are available
  if (files) {
    try {
      const detection = projectTypeManager.detectProjectType(projectId, files);

      switch (detection.type) {
        case ProjectType.NEXTJS_STORYBOOK:
          return E2B_TEMPLATE_NAME;
        case ProjectType.REACT_STORYBOOK:
          return E2B_REACT_TEMPLATE_NAME;
        case ProjectType.LEGACY_VARIANTS:
          return E2B_VANILLA_TEMPLATE_NAME;
        default:
          logger.warn('Unknown project type, defaulting to React template', {
            projectId,
            type: detection.type
          });
          return E2B_REACT_TEMPLATE_NAME;
      }
    } catch (error) {
      logger.warn('Failed to detect project type, defaulting to React template', {
        projectId,
        error
      });
    }
  }

  // Default to React template for all new projects
  return E2B_REACT_TEMPLATE_NAME;
}

// Project-based sandbox instances
const projectSandboxes = new Map<string, Sandbox>();
const projectSandboxPromises = new Map<string, Promise<Sandbox>>();

/**
 * Get or create an E2B sandbox instance for the current project
 */
export async function getE2BSandbox(): Promise<Sandbox> {
  const projectId = getCurrentProjectId();
  return getE2BSandboxForProject(projectId);
}

/**
 * Get or create an E2B sandbox instance for a specific project
 */
export async function getE2BSandboxForProject(projectId: string): Promise<Sandbox> {
  // Return existing sandbox if available
  const existingSandbox = projectSandboxes.get(projectId);
  if (existingSandbox) {
    return existingSandbox;
  }

  // Return existing promise if sandbox is being created
  const existingPromise = projectSandboxPromises.get(projectId);
  if (existingPromise) {
    return existingPromise;
  }

  // Create new sandbox promise
  const sandboxPromise = createSandboxForProject(projectId);
  projectSandboxPromises.set(projectId, sandboxPromise);

  try {
    const sandbox = await sandboxPromise;
    projectSandboxes.set(projectId, sandbox);
    projectSandboxPromises.delete(projectId);
    return sandbox;
  }
  catch (error) {
    projectSandboxPromises.delete(projectId);
    throw error;
  }
}

/**
 * Create a new sandbox for a specific project
 */
async function createSandboxForProject(projectId: string): Promise<Sandbox> {
  logger.info("Creating E2B sandbox for project", { projectId });

  // Check for existing session first
  const existingSession = loadSandboxSession(projectId);
  if (existingSession) {
    try {
      logger.info("Attempting to connect to existing sandbox", {
        projectId,
        sandboxId: existingSession.sandboxId,
      });

      // First validate if the sandbox is still running
      const isValid = await validateSandboxSession(existingSession.sandboxId);
      if (!isValid) {
        logger.warn("Existing sandbox is no longer valid, creating new one", { projectId });
        clearSandboxSession(projectId);
      }
      else {
        const sandbox = await Sandbox.connect(existingSession.sandboxId, {
          apiKey: env.VITE_E2B_API_KEY,
        });
        logger.info("Successfully connected to existing sandbox", { projectId });
        return sandbox;
      }
    }
    catch (error) {
      logger.warn("Failed to connect to existing sandbox, creating new one", { projectId, error });
      clearSandboxSession(projectId);
    }
  }

  // Create new sandbox
  try {
    const templateName = getTemplateForProject(projectId);
    const sandbox = await Sandbox.create(templateName, {
      apiKey: env.VITE_E2B_API_KEY,
      timeoutMs: 30 * 60 * 1000, // 60 minutes session
    });

    // Save session for future reconnection
    saveSandboxSession(sandbox.sandboxId, projectId);

    logger.info("E2B sandbox created successfully", { projectId, sandboxId: sandbox.sandboxId });
    return sandbox;
  }
  catch (error) {
    logger.error("Failed to create E2B sandbox", { projectId, error });
    throw error;
  }
}

/**
 * Check if sandbox is ready for current project
 */
export function isE2BSandboxLoaded(): boolean {
  const projectId = getCurrentProjectId();
  return projectSandboxes.has(projectId);
}

/**
 * Check if sandbox is ready for a specific project
 */
export function isE2BSandboxLoadedForProject(projectId: string): boolean {
  return projectSandboxes.has(projectId);
}

/**
 * Restart the sandbox for current project
 */
export async function restartE2BSandbox(): Promise<Sandbox> {
  const projectId = getCurrentProjectId();
  return restartE2BSandboxForProject(projectId);
}

/**
 * Restart the sandbox for a specific project
 */
export async function restartE2BSandboxForProject(projectId: string): Promise<Sandbox> {
  logger.info("Restarting E2B sandbox for project", { projectId });

  // Clear existing session
  clearSandboxSession(projectId);

  // Reset project sandbox references
  projectSandboxes.delete(projectId);
  projectSandboxPromises.delete(projectId);

  // Create new sandbox
  return getE2BSandboxForProject(projectId);
}

/**
 * Write a file to the sandbox
 */
export async function writeFile(path: string, content: string): Promise<void> {
  const sandbox = await getE2BSandbox();

  // Process HTML files to ensure they have injection capabilities
  const processedContent = processHTMLFile(path, content);

  // Normalize the path - ensure it starts with /home/user/ but don't double-prefix
  let normalizedPath = path;
  if (!normalizedPath.startsWith("/home/user/")) {
    // Remove leading slash if present to avoid double slashes
    if (normalizedPath.startsWith("/")) {
      normalizedPath = normalizedPath.substring(1);
    }
    normalizedPath = `/home/user/${normalizedPath}`;
  }

  // Extract directory path from file path
  const dirPath = normalizedPath.substring(0, normalizedPath.lastIndexOf("/"));

  try {
    // Create directory structure if needed
    if (dirPath && dirPath !== "/home/user") {
      await sandbox.commands.run(`mkdir -p "${dirPath}"`, {
        onStderr: (data) => {
          logger.debug(`mkdir stderr: ${data}`);
        },
      });
    }

    // Use cat with heredoc for multi-line content to handle special characters properly
    const escapedPath = normalizedPath.replace(/'/g, "'\"'\"'"); // Escape single quotes in path
    const command = `cat > '${escapedPath}' << 'EOF'
${processedContent}
EOF`;

    await sandbox.commands.run(command, {
      onStderr: (data) => {
        logger.debug(`write file stderr: ${data}`);
      },
    });
  }
  catch (error) {
    logger.error(`Failed to write file: ${normalizedPath}`, error);
    throw error;
  }
}

/**
 * Get the preview URL for a port
 */
export async function getPreviewUrl(port: number = 6006): Promise<string> {
  const sandbox = await getE2BSandbox();
  return `https://${sandbox.getHost(port)}`;
}

/**
 * List directories in the sandbox filesystem
 */
export async function listDirectories(): Promise<string[]> {
  const sandbox = await getE2BSandbox();

  try {
    const result = await sandbox.commands.run(`ls`, {
      onStderr: (data) => {
        logger.debug(`list directories stderr: ${data}`);
      },
    });

    if (result.exitCode !== 0) {
      logger.warn("Failed to list directories", { exitCode: result.exitCode });
      return [];
    }

    // Parse the ls output to get directory names (space-separated list)
    const directories = result.stdout
      .trim()
      .split(/\s+/)
      .filter(name => name && /^variant\d+$/.test(name));

    logger.debug("Found variant directories:", directories);
    return directories;
  }
  catch (error) {
    logger.error("Failed to list directories", error);
    return [];
  }
}

/**
 * Initialize session management - call this on app startup
 */
export function initializeE2BSessionManagement(): void {
  initializeSessionManagement();
}

/**
 * Fix existing HTML files in the sandbox to ensure they have injection listeners
 */
export async function fixExistingHTMLFiles(): Promise<void> {
  try {
    const files = await listFilesRecursive("/home/user");
    const htmlFiles = Object.keys(files).filter(path => path.toLowerCase().endsWith(".html"));

    logger.info(`Found ${htmlFiles.length} HTML files to check for injection listeners`);

    for (const filePath of htmlFiles) {
      try {
        const content = await readFile(filePath);
        const processedContent = ensureInjectionListener(content);

        // Only write if content changed
        if (processedContent !== content) {
          await writeFile(filePath, processedContent);
          logger.info(`Updated HTML file with injection listener: ${filePath}`);
        }
      }
      catch (error) {
        logger.warn(`Failed to process HTML file: ${filePath}`, error);
      }
    }

    logger.info("Finished checking HTML files for injection listeners");
  }
  catch (error) {
    logger.error("Failed to fix existing HTML files", error);
  }
}

/**
 * Read a file from the sandbox
 */
export async function readFile(path: string): Promise<string> {
  const sandbox = await getE2BSandbox();

  // Normalize the path - ensure it starts with /home/user/ but don't double-prefix
  let normalizedPath = path;
  if (!normalizedPath.startsWith("/home/user/")) {
    // Remove leading slash if present to avoid double slashes
    if (normalizedPath.startsWith("/")) {
      normalizedPath = normalizedPath.substring(1);
    }
    normalizedPath = `/home/user/${normalizedPath}`;
  }

  try {
    const result = await sandbox.commands.run(`cat "${normalizedPath}"`, {
      onStderr: (data) => {
        logger.debug(`read file stderr: ${data}`);
      },
    });

    if (result.exitCode !== 0) {
      throw new Error(`Failed to read file: ${normalizedPath} (exit code: ${result.exitCode})`);
    }

    return result.stdout;
  }
  catch (error) {
    logger.error(`Failed to read file: ${normalizedPath}`, error);
    throw error;
  }
}

/**
 * List all files and directories recursively from a given path
 */
export async function listFilesRecursive(basePath: string = "/home/user"): Promise<{
  files: Array<{ path: string; type: "file" | "directory" }>;
}> {
  try {
    const sandbox = await getE2BSandbox();

    // Use find command to get all files and directories, excluding node_modules, vite-app and hidden files
    const result = await sandbox.commands.run(
      `find "${basePath}" -type f -o -type d | grep -v node_modules | grep -v vite-app | grep -v '/\\.' | sort`,
      {
        onStderr: (data) => {
          logger.debug(`list files stderr: ${data}`);
        },
      },
    );

    if (result.exitCode !== 0) {
      logger.warn("Failed to list files", { exitCode: result.exitCode });
      return { files: [] };
    }

    const lines = result.stdout.trim().split("\n").filter(line => line.trim());
    const files: Array<{ path: string; type: "file" | "directory" }> = [];

    for (const line of lines) {
      if (!line || line === basePath)
        continue;

      // Check if it's a directory
      const checkDirResult = await sandbox.commands.run(`test -d "${line}" && echo "dir" || echo "file"`);
      const type = checkDirResult.stdout.trim() === "dir" ? "directory" : "file";

      files.push({
        path: line,
        type,
      });
    }
    return { files };
  }
  catch (error) {
    logger.error("Failed to list files recursively", error);
    return { files: [] };
  }
}

/**
 * Check if a file or directory exists in the sandbox
 */
export async function fileExists(path: string): Promise<boolean> {
  const sandbox = await getE2BSandbox();

  // Normalize the path - ensure it starts with /home/user/ but don't double-prefix
  let normalizedPath = path;
  if (!normalizedPath.startsWith("/home/user/")) {
    // Remove leading slash if present to avoid double slashes
    if (normalizedPath.startsWith("/")) {
      normalizedPath = normalizedPath.substring(1);
    }
    normalizedPath = `/home/user/${normalizedPath}`;
  }

  try {
    const result = await sandbox.commands.run(`test -e "${normalizedPath}" && echo "exists" || echo "not_exists"`);
    return result.stdout.trim() === "exists";
  }
  catch (error) {
    logger.error(`Failed to check if file exists: ${normalizedPath}`, error);
    return false;
  }
}

/**
 * Detect variants in the sandbox filesystem and return their numbers
 */
export async function detectVariants(): Promise<number[]> {
  const directories = await listDirectories();

  const variantNumbers = directories
    .map((dir) => {
      const match = dir.match(/^variant(\d+)$/);
      return match ? Number.parseInt(match[1], 10) : null;
    })
    .filter((num): num is number => num !== null)
    .sort((a, b) => a - b);

  logger.debug("Detected variant numbers:", variantNumbers);
  return variantNumbers;
}
