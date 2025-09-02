import { createPatch } from "diff";

export type FileDiff = {
  path: string;
  originalContent: string;
  currentContent: string;
  diff: string;
  hasChanges: boolean;
};

/**
 * Flattens a JSON file tree structure into a flat object of file paths to content
 */
export function flattenFileTree(fileTree: any, basePath = ""): Record<string, string> {
  const files: Record<string, string> = {};

  if (!fileTree) return files;

  Object.entries(fileTree).forEach(([name, item]: [string, any]) => {
    const fullPath = basePath ? `${basePath}/${name}` : name;

    if (item.file) {
      files[fullPath] = item.file.contents || "";
    } else if (item.directory) {
      Object.assign(files, flattenFileTree(item.directory, fullPath));
    }
  });

  return files;
}

/**
 * Flattens workbench store files (already flat structure with absolute paths)
 */
function flattenWorkbenchFiles(fileTree: any): Record<string, string> {
  const files: Record<string, string> = {};

  if (!fileTree) return files;

  Object.entries(fileTree).forEach(([path, item]: [string, any]) => {
    if (item && typeof item === "object" && "content" in item) {
      files[path] = item.content || "";
    }
  });

  return files;
}

/**
 * Normalizes file paths to be consistent between original and current file trees
 */
function normalizePath(path: string): string {
  // Remove /home/project/ prefix if present
  return path.replace(/^\/home\/project\//, "");
}

/**
 * Checks if a file should be excluded from diff generation
 */
export function shouldExcludeFile(path: string): boolean {
  const normalizedPath = normalizePath(path);

  // Exclude lock files
  if (normalizedPath.includes('package-lock.json')
    || normalizedPath.includes('yarn.lock')
    || normalizedPath.includes('pnpm-lock.yaml')) {
    return true;
  }

  // Exclude story files
  if (normalizedPath.includes('.stories.')
    || normalizedPath.includes('.story.')
    || normalizedPath.includes('.storybook/preview.ts')) {
    return true;
  }

  return false;
}

/**
 * Generates diffs between two file trees
 */
export function generateFileDiffs(originalFileTree: any, currentFileTree: any): FileDiff[] {
  const diffs: FileDiff[] = [];

  try {
    // Flatten both file trees using appropriate functions
    const originalFiles = flattenFileTree(originalFileTree);
    const currentFiles = flattenWorkbenchFiles(currentFileTree);

    // Normalize paths and create a mapping
    const normalizedOriginalFiles: Record<string, string> = {};
    const normalizedCurrentFiles: Record<string, string> = {};

    Object.entries(originalFiles).forEach(([path, content]) => {
      if (!shouldExcludeFile(path)) {
        const normalizedPath = normalizePath(path);
        normalizedOriginalFiles[normalizedPath] = content;
      }
    });

    Object.entries(currentFiles).forEach(([path, content]) => {
      if (!shouldExcludeFile(path)) {
        const normalizedPath = normalizePath(path);
        normalizedCurrentFiles[normalizedPath] = content;
      }
    });

    // Find all unique file paths
    const allPaths = new Set([...Object.keys(normalizedOriginalFiles), ...Object.keys(normalizedCurrentFiles)]);

    allPaths.forEach(path => {
      const originalContent = normalizedOriginalFiles[path] || "";
      const currentContent = normalizedCurrentFiles[path] || "";

      if (originalContent !== currentContent) {
        const diff = createPatch(path, originalContent, currentContent);
        diffs.push({
          path,
          originalContent,
          currentContent,
          diff,
          hasChanges: true,
        });
      }
    });

    return diffs;
  } catch (error) {
    console.error("Error generating diffs:", error);
    return [];
  }
}
