import type { MapStore } from "nanostores";

import { map } from "nanostores";

import { listFilesRecursive, readFile, writeFile } from "~/lib/e2b";
import { updateFileInTree } from "~/lib/supabase/projectService";
import { computeFileModifications } from "~/utils/diff";
import { createScopedLogger } from "~/utils/logger";
import { getProjectIdFromUrl } from "~/utils/projectUtils";

const logger = createScopedLogger("FilesStore");

export type File = {
  type: "file";
  content: string;
  isBinary: boolean;
};

export type Folder = {
  type: "folder";
};

type Dirent = File | Folder;

export type FileMap = Record<string, Dirent | undefined>;

export class FilesStore {
  /**
   * Tracks the number of files without folders.
   */
  #size = 0;

  /**
   * @note Keeps track all modified files with their original content since the last user message.
   * Needs to be reset when the user sends another message and all changes have to be submitted
   * for the model to be aware of the changes.
   */
  #modifiedFiles: Map<string, string> = import.meta.hot?.data.modifiedFiles ?? new Map();

  /**
   * Map of files that matches the state of E2B Sandbox.
   */
  files: MapStore<FileMap> = import.meta.hot?.data.files ?? map({});

  // add new tracking system
  #pendingChanges: {
    created: Map<string, string>;
    modified: Map<string, string>;
    deleted: Set<string>;
  } = {
    created: new Map(),
    modified: new Map(),
    deleted: new Set(),
  };

  /**
   * Flag to prevent multiple sync operations running simultaneously
   */
  #isSyncing = false;

  /**
   * Debounce timer for preview updates
   */
  #previewUpdateTimer: NodeJS.Timeout | null = null;

  get filesCount() {
    return this.#size;
  }

  constructor() {
    if (import.meta.hot) {
      import.meta.hot.data.files = this.files;
      import.meta.hot.data.modifiedFiles = this.#modifiedFiles;
    }

    this.#init();
  }

  getFile(filePath: string) {
    const dirent = this.files.get()[filePath];

    if (dirent?.type !== "file") {
      return undefined;
    }

    return dirent;
  }

  getFileModifications() {
    return computeFileModifications(this.files.get(), this.#modifiedFiles);
  }

  resetFileModifications() {
    this.#modifiedFiles.clear();
  }

  /**
   * Debounced preview update to prevent rapid successive reloads
   */
  #schedulePreviewUpdate() {
    // Clear existing timer
    if (this.#previewUpdateTimer) {
      clearTimeout(this.#previewUpdateTimer);
    }

    // Schedule new update with debounce
    this.#previewUpdateTimer = setTimeout(() => {
      this.#triggerPreviewUpdate();
      this.#previewUpdateTimer = null;
    }, 300); // 300ms debounce
  }

  /**
   * Trigger hot updates for all registered previews
   */
  #triggerPreviewUpdate() {
    // Get the last modified file for hot update
    const lastModifiedFile = this.#getLastModifiedFile();

    if (!lastModifiedFile) {
      console.warn("No modified file found for hot update");
      return;
    }

    // Import previewRegistry dynamically to avoid circular dependencies
    import("~/lib/stores/previewRegistry")
      .then(({ previewRegistry }) => {
        // Get all registered preview node IDs and trigger hot updates
        const registeredPreviews = previewRegistry.getAllRegistered();
        registeredPreviews.forEach((nodeId) => {
          previewRegistry.hotUpdate(nodeId, lastModifiedFile);
        });

        // Clear pending changes after sending hot updates
        this.#clearPendingChanges();
      })
      .catch((error) => {
        console.warn("Failed to trigger preview updates:", error);
      });
  }

  /**
   * Get the most recently modified file for hot updates
   */
  #getLastModifiedFile(): { filePath: string; content: string; fileType: string } | null {
    // Check pending changes first
    const modifiedEntries = Array.from(this.#pendingChanges.modified.entries());
    const createdEntries = Array.from(this.#pendingChanges.created.entries());

    // Combine and get the most recent
    const allChanges = [...modifiedEntries, ...createdEntries];

    if (allChanges.length === 0) {
      return null;
    }

    // For now, take the last change (could be improved with timestamps)
    const [filePath, content] = allChanges[allChanges.length - 1];

    // Determine file type from extension
    const extension = filePath.split(".").pop()?.toLowerCase() || "";
    let fileType = extension;

    // Normalize file types
    if (["css", "scss", "sass", "less", "styl"].includes(extension)) {
      fileType = "css";
    } else if (["js", "jsx", "ts", "tsx", "vue", "svelte"].includes(extension)) {
      fileType = "js";
    } else if (extension === "html") {
      fileType = "html";
    }

    return { filePath, content, fileType };
  }

  /**
   * Clear pending changes after they've been processed
   */
  #clearPendingChanges() {
    this.#pendingChanges.created.clear();
    this.#pendingChanges.modified.clear();
    this.#pendingChanges.deleted.clear();
  }

  async saveFile(filePath: string, content: string) {
    try {
      const oldContent = this.getFile(filePath)?.content;

      if (!oldContent) {
        this.#pendingChanges.created.set(filePath, content);
      } else if (oldContent !== content) {
        this.#pendingChanges.modified.set(filePath, content);
      }

      await writeFile(filePath, content);

      if (!this.#modifiedFiles.has(filePath)) {
        this.#modifiedFiles.set(filePath, oldContent || "");
      }

      // we immediately update the file and don't rely on the file watcher
      this.files.setKey(filePath, { type: "file", content, isBinary: false });

      // add this to persist AI changes
      const projectId = getProjectIdFromUrl();

      if (projectId) {
        await updateFileInTree(projectId, filePath, content);
      }

      logger.info("File updated");

      // Schedule debounced hot update
      this.#schedulePreviewUpdate();
    } catch (error) {
      logger.error("Failed to update file content\n\n", error);
      throw error;
    }
  }

  async #init() {
    this.syncFilesFromSandbox().catch((error: any) => {
      logger.error("Failed to sync files from sandbox during initialization", error);
    });
  }

  dispose() {
    logger.debug("FilesStore disposed");
  }

  /**
   * Returns an array of variant folder names found in the file system.
   * Variants are folders that match the pattern 'variant\d+'.
   */
  getVariants(): string[] {
    logger.debug("Getting variants from files");

    const files = this.files.get();
    const variants = Object.keys(files)
      .filter((path) => {
        // check if it's a folder
        const dirent = files[path];

        if (dirent?.type !== "folder") {
          return false;
        }

        // check if it's a variant folder
        const folderName = path.split("/")[0];

        return /^variant\d+$/.test(folderName);
      })
      .map((path) => path.split("/")[0])
      .filter((value, index, self) => self.indexOf(value) === index)
      .sort((a, b) => {
        // sort numerically by variant number
        const aNum = Number.parseInt(a.replace("variant", ""));
        const bNum = Number.parseInt(b.replace("variant", ""));

        return aNum - bNum;
      });

    logger.debug("Found variants:", variants);

    return variants;
  }

  /**
   * Returns the next available variant number.
   */
  getNextVariantNumber(): number {
    const variants = this.getVariants();

    if (variants.length === 0) {
      return 0;
    }

    const numbers = variants.map((v) => Number.parseInt(v.replace("variant", "")));

    return Math.max(...numbers) + 1;
  }

  // method to get the current file tree
  getFileTree(): FileMap {
    return this.files.get(); // return the current file tree
  }

  /**
   * Get all pending changes and optionally clear them.
   */
  getPendingChanges(clear = false) {
    const changes = {
      created: new Map(this.#pendingChanges.created),
      modified: new Map(this.#pendingChanges.modified),
      deleted: new Set(this.#pendingChanges.deleted),
    };

    if (clear) {
      this.#pendingChanges.created.clear();
      this.#pendingChanges.modified.clear();
      this.#pendingChanges.deleted.clear();
    }

    return changes;
  }

  /**
   * Sync files from E2B sandbox to the local file store
   */
  async syncFilesFromSandbox(): Promise<void> {
    if (this.#isSyncing) {
      logger.debug("Sync already in progress, skipping");
      return;
    }

    this.#isSyncing = true;

    // Store current files to detect changes
    const previousFiles = { ...this.files.get() };

    try {
      const { files } = await listFilesRecursive("/home/user");

      const newFileMap: FileMap = {};
      let fileCount = 0;

      // PERFORMANCE FIX: Process directories first, then read files in parallel
      const directories = files.filter((f) => f.type === "directory");

      // Filter out files we don't need to sync for better performance
      const fileEntries = files.filter((f) => {
        if (f.type !== "file") return false;

        // Skip large files that are likely binary or generated
        const skipPatterns = [
          /\.zip$/i,
          /\.tar\.gz$/i,
          /\.jpg$/i,
          /\.jpeg$/i,
          /\.png$/i,
          /\.gif$/i,
          /\.ico$/i,
          /\.woff$/i,
          /\.woff2$/i,
          /\.ttf$/i,
          /\.eot$/i,
          /\.pdf$/i,
          /\.mp4$/i,
          /\.mp3$/i,
          /\.wav$/i,
          /package-lock\.json$/i,
          /yarn\.lock$/i,
          /pnpm-lock\.yaml$/i,
          /\.log$/i,
          /\.cache/i,
          /\.tmp$/i,
          /\.temp$/i,
        ];

        return !skipPatterns.some((pattern) => pattern.test(f.path));
      });

      // Add directories immediately
      for (const dir of directories) {
        newFileMap[dir.path] = { type: "folder" };
      }

      // Read files in parallel with concurrency limit
      const BATCH_SIZE = 20; // Increased for better performance
      const batches = [];
      for (let i = 0; i < fileEntries.length; i += BATCH_SIZE) {
        batches.push(fileEntries.slice(i, i + BATCH_SIZE));
      }

      for (const batch of batches) {
        const filePromises = batch.map(async (file) => {
          try {
            const content = await readFile(file.path);
            const isBinary = this.#isBinaryContent(content);

            return {
              path: file.path,
              content: isBinary ? "" : content,
              isBinary,
              success: true,
            };
          } catch (error) {
            logger.warn(`Failed to read file content: ${file.path}`, error);
            return {
              path: file.path,
              content: "",
              isBinary: false,
              success: false,
            };
          }
        });

        // Wait for this batch to complete before starting the next
        const results = await Promise.all(filePromises);

        for (const result of results) {
          newFileMap[result.path] = {
            type: "file",
            content: result.content,
            isBinary: result.isBinary,
          };

          if (!result.isBinary) {
            fileCount++;
          }
        }
      }

      // Update the files store and size
      this.files.set(newFileMap);
      this.#size = fileCount;
      logger.debug(`Synced ${files.length} files from sandbox`);

      // Detect changes and trigger hot updates
      this.#detectChangesAndTriggerHotUpdates(previousFiles, newFileMap);
    } catch (error) {
      logger.error("Failed to sync files from sandbox", error);
    } finally {
      this.#isSyncing = false;
    }
  }

  /**
   * Check if content appears to be binary
   */
  #isBinaryContent(content: string): boolean {
    // Simple heuristic: if content contains null bytes or has a high ratio of non-printable characters
    if (content.includes("\0")) {
      return true;
    }

    const nonPrintableCount = content.split("").filter((char) => {
      const code = char.charCodeAt(0);
      return code < 32 && code !== 9 && code !== 10 && code !== 13; // exclude tab, newline, carriage return
    }).length;

    return nonPrintableCount / content.length > 0.3;
  }
}
