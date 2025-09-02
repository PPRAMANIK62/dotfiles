import type { MapStore, ReadableAtom, WritableAtom } from "nanostores";

import { atom, map } from "nanostores";

import type { EditorDocument, ScrollPosition } from "~/components/editor/codemirror/CodeMirrorEditor";
import type { ActionCallbackData, ArtifactCallbackData } from "~/lib/runtime/message-parser";
import type { ActionAlert } from "~/types/actions";
import type { ITerminal } from "~/types/terminal";

import { fixExistingHTMLFiles, getE2BSandbox } from "~/lib/e2b";
import { ActionRunner } from "~/lib/runtime/action-runner";
import { getProjectIdFromUrl } from "~/utils/projectUtils";
import { unreachable } from "~/utils/unreachable";
import { detectProjectType, ProjectManagerFactory } from "~/lib/project-types";
import type { ProjectManager, ProjectTypeConfig } from "~/lib/project-types";
import { createScopedLogger } from "~/utils/logger";

import type { FileMap } from "./files";

import { EditorStore } from "./editor";
import { FilesStore } from "./files";
import { PreviewsStore } from "./previews";
import { TerminalStore } from "./terminal";

const logger = createScopedLogger("WorkbenchStore");

export type ArtifactState = {
  id: string;
  title: string;
  type?: string;
  closed: boolean;
  runner: ActionRunner;
};

export type ArtifactUpdateState = Pick<ArtifactState, "title" | "closed">;

type Artifacts = MapStore<Record<string, ArtifactState>>;

export type WorkbenchViewType = "code" | "preview";

export class WorkbenchStore {
  #previewsStore = new PreviewsStore();
  #filesStore: FilesStore;
  #editorStore: EditorStore;
  #terminalStore = new TerminalStore();
  #errorHandlers: ((error: string) => void)[] = [];
  #projectManager: ProjectManager | null = null;
  #projectConfig: ProjectTypeConfig | null = null;

  selectedNodeId: WritableAtom<string[]> = import.meta.hot?.data.selectedNodeId ?? atom([]);
  artifacts: Artifacts = import.meta.hot?.data.artifacts ?? map({});
  showWorkbench: WritableAtom<boolean> = import.meta.hot?.data.showWorkbench ?? atom(false);
  currentView: WritableAtom<WorkbenchViewType> = import.meta.hot?.data.currentView ?? atom("code");
  unsavedFiles: WritableAtom<Set<string>> = import.meta.hot?.data.unsavedFiles ?? atom(new Set<string>());
  modifiedFiles = new Set<string>();
  artifactIdList: string[] = [];
  nodeFiles = new Map<string, FileMap>();
  nodes: WritableAtom<any[]> = import.meta.hot?.data.nodes ?? atom([]);
  actionAlert: WritableAtom<ActionAlert | undefined>
    = import.meta.hot?.data.unsavedFiles ?? atom<ActionAlert | undefined>(undefined);

  constructor(_e2bSandboxPromise?: Promise<any>) {
    // Initialize FilesStore and EditorStore
    this.#filesStore = new FilesStore();
    this.#editorStore = new EditorStore(this.#filesStore);

    if (import.meta.hot) {
      import.meta.hot.data.artifacts = this.artifacts;
      import.meta.hot.data.selectedNodeId = this.selectedNodeId;
      import.meta.hot.data.unsavedFiles = this.unsavedFiles;
      import.meta.hot.data.showWorkbench = this.showWorkbench;
      import.meta.hot.data.currentView = this.currentView;
      import.meta.hot.data.nodes = this.nodes;
      import.meta.hot.data.actionAlert = this.actionAlert;
    }
  }

  async loadProjectFiles(projectId: string | null, fileTree: any, nodes: any[] = []) {
    if (!projectId || projectId === "new") {
      return;
    }

    logger.debug("Loading project files", { projectId, fileCount: Object.keys(fileTree || {}).length });

    this.setDocuments(fileTree);
    this.nodes.set(nodes || []);

    // Initialize project manager based on detected project type
    try {
      await this.#initializeProjectManager(fileTree);
    } catch (error) {
      logger.error("Failed to initialize project manager:", error);
    }
  }

  get previews() {
    return this.#previewsStore.previews;
  }

  get files() {
    return this.#filesStore.files;
  }

  get currentDocument(): ReadableAtom<EditorDocument | undefined> {
    return this.#editorStore.currentDocument;
  }

  get selectedFile(): ReadableAtom<string | undefined> {
    return this.#editorStore.selectedFile;
  }

  get firstArtifact(): ArtifactState | undefined {
    return this.#getArtifact(this.artifactIdList[0]);
  }

  get filesCount(): number {
    return this.#filesStore.filesCount;
  }

  get showTerminal() {
    return this.#terminalStore.showTerminal;
  }

  get alert() {
    return this.actionAlert;
  }

  get projectManager(): ProjectManager | null {
    return this.#projectManager;
  }

  get projectConfig(): ProjectTypeConfig | null {
    return this.#projectConfig;
  }

  /**
   * Initialize the project manager based on detected project type
   */
  async #initializeProjectManager(fileTree: FileMap): Promise<void> {
    logger.debug("Initializing project manager");

    // Dispose existing project manager if any
    if (this.#projectManager) {
      this.#projectManager.dispose();
      this.#projectManager = null;
    }

    // Detect project type
    this.#projectConfig = await detectProjectType(fileTree);
    logger.debug("Detected project type", this.#projectConfig);

    // Create and initialize project manager
    this.#projectManager = ProjectManagerFactory.create(this.#projectConfig);
    await this.#projectManager.initialize();

    // Setup previews using the project manager
    try {
      const previews = await this.#projectManager.setupPreviews();
      this.#previewsStore.previews.set(previews);
      logger.debug("Project manager initialized successfully", {
        type: this.#projectConfig.type,
        previewCount: previews.length
      });
    } catch (error) {
      logger.error("Failed to setup previews with project manager", error);
    }
  }

  toggleTerminal(value?: boolean) {
    this.#terminalStore.toggleTerminal(value);
  }

  attachTerminal(terminal: ITerminal) {
    this.#terminalStore.attachTerminal(terminal);
  }

  onTerminalResize(cols: number, rows: number) {
    this.#terminalStore.onTerminalResize(cols, rows);
  }

  setDocuments(files: FileMap) {
    this.#editorStore.setDocuments(files);

    if (this.#filesStore.filesCount > 0 && this.currentDocument.get() === undefined) {
      for (const [filePath, dirent] of Object.entries(files)) {
        if (dirent?.type === "file") {
          this.setSelectedFile(filePath);
          break;
        }
      }
    }

    // Notify project manager of file changes
    if (this.#projectManager) {
      this.#projectManager.handleFileChanges(files);
    }
  }

  setShowWorkbench(show: boolean) {
    this.showWorkbench.set(show);
  }

  setCurrentDocumentContent(newContent: string) {
    const projectId = getProjectIdFromUrl();
    const currentDocument = this.currentDocument.get();

    if (!projectId || !currentDocument) {
      return;
    }

    const filePath = currentDocument.filePath;
    const originalContent = this.#filesStore.getFile(filePath)?.content;
    const unsavedChanges = originalContent !== undefined && originalContent !== newContent;

    // eslint-disable-next-line unused-imports/no-unused-vars
    const fileTree = this.#filesStore.getFileTree();

    this.#editorStore.updateFile(filePath, newContent);

    if (currentDocument) {
      const previousUnsavedFiles = this.unsavedFiles.get();

      if (unsavedChanges && previousUnsavedFiles.has(currentDocument.filePath)) {
        return;
      }

      const newUnsavedFiles = new Set(previousUnsavedFiles);

      if (unsavedChanges) {
        newUnsavedFiles.add(currentDocument.filePath);
      }
      else {
        newUnsavedFiles.delete(currentDocument.filePath);
      }

      this.unsavedFiles.set(newUnsavedFiles);
    }
  }

  setCurrentDocumentScrollPosition(position: ScrollPosition) {
    const editorDocument = this.currentDocument.get();

    if (!editorDocument) {
      return;
    }

    const { filePath } = editorDocument;

    this.#editorStore.updateScrollPosition(filePath, position);
  }

  setSelectedFile(filePath: string | undefined) {
    this.#editorStore.setSelectedFile(filePath);
  }

  async saveFile(filePath: string) {
    const documents = this.#editorStore.documents.get();
    const document = documents[filePath];

    if (document === undefined) {
      return;
    }

    await this.#filesStore.saveFile(filePath, document.value);

    const newUnsavedFiles = new Set(this.unsavedFiles.get());
    newUnsavedFiles.delete(filePath);

    this.unsavedFiles.set(newUnsavedFiles);
  }

  async saveCurrentDocument() {
    const currentDocument = this.currentDocument.get();

    if (currentDocument === undefined) {
      return;
    }

    await this.saveFile(currentDocument.filePath);
  }

  resetCurrentDocument() {
    const currentDocument = this.currentDocument.get();

    if (currentDocument === undefined) {
      return;
    }

    const { filePath } = currentDocument;
    const file = this.#filesStore.getFile(filePath);

    if (!file) {
      return;
    }

    this.setCurrentDocumentContent(file.content);
  }

  async saveAllFiles() {
    const unsavedFiles = this.unsavedFiles.get();

    for (const filePath of unsavedFiles) {
      await this.saveFile(filePath);
    }
  }

  getFileModifcations() {
    return this.#filesStore.getFileModifications();
  }

  resetAllFileModifications() {
    this.#filesStore.resetFileModifications();
  }

  async syncFilesFromSandbox() {
    await this.#filesStore.syncFilesFromSandbox();
  }

  abortAllActions() {
    // TODO: what do we wanna do and how do we wanna recover from this?
  }

  setErrorHandler(handler: ((error: string) => void) | null) {
    if (handler) {
      this.#errorHandlers = [handler];
    }
    else {
      this.#errorHandlers = [];
    }
  }

  addErrorHandler(handler: (error: string) => void) {
    this.#errorHandlers.push(handler);
  }

  #triggerError(error: string) {
    this.#errorHandlers.forEach(handler => handler(error));
  }

  clearAlert() {
    this.actionAlert.set(undefined);
  }

  addArtifact({ messageId, title, id }: ArtifactCallbackData) {
    const artifact = this.#getArtifact(messageId);

    if (artifact) {
      return;
    }

    if (!this.artifactIdList.includes(messageId)) {
      this.artifactIdList.push(messageId);
    }

    this.artifacts.setKey(messageId, {
      id,
      title,
      closed: false,
      runner: new ActionRunner(Promise.resolve(null), (error: string) => {
        this.actionAlert.set({
          type: "error",
          title: "Action Error",
          description: error,
          content: error,
        });
      }),
    });
  }

  updateArtifact({ messageId }: ArtifactCallbackData, state: Partial<ArtifactUpdateState>) {
    const artifact = this.#getArtifact(messageId);

    if (!artifact) {
      return;
    }

    this.artifacts.setKey(messageId, { ...artifact, ...state });
  }

  async addAction(data: ActionCallbackData) {
    const { messageId } = data;

    const artifact = this.#getArtifact(messageId);

    if (!artifact) {
      unreachable("Artifact not found");
    }

    artifact.runner.addAction(data);
  }

  async runAction(data: ActionCallbackData) {
    const { messageId } = data;

    const artifact = this.#getArtifact(messageId);

    if (!artifact) {
      unreachable("Artifact not found");
    }

    artifact.runner.runAction(data);
  }

  #getArtifact(id: string) {
    const artifacts = this.artifacts.get();
    return artifacts[id];
  }

  setSelectedNodeId(nodeIds: string[]) {
    this.selectedNodeId.set(nodeIds);
  }

  getSelectedNodeId() {
    return this.selectedNodeId.get();
  }

  /**
   * Delegate variant duplication to the project manager if it supports variants
   */
  async duplicateVariant(sourceVariant: string, newPreviewId: string) {
    if (!this.#projectManager) {
      throw new Error("No project manager available for variant duplication");
    }

    // Check if the project manager supports variant duplication
    if ('duplicateVariant' in this.#projectManager && typeof this.#projectManager.duplicateVariant === 'function') {
      const targetVariant = `variant${newPreviewId.split("-")[1]}`;

      try {
        // Get the files to be created from the project manager
        const filesToCreate = await (this.#projectManager as any).duplicateVariant(sourceVariant, targetVariant, this.files.get());

        // Save the files using the files store
        for (const [path, content] of Object.entries(filesToCreate)) {
          const fileContent = content as any;
          if (fileContent.type === "file") {
            this.files.setKey(path, {
              type: "file",
              content: fileContent.content,
              isBinary: false,
            });

            await this.#filesStore.saveFile(path, fileContent.content);
          }
        }

        return true;
      } catch (error) {
        logger.error("Failed to duplicate variant:", error);
        throw error;
      }
    } else {
      throw new Error("Current project type does not support variant duplication");
    }
  }

  /**
   * Setup preview URLs using the current project manager
   */
  async setupPreviewsForDetectedVariants() {
    if (!this.#projectManager) {
      logger.warn("No project manager available for preview setup");
      return [];
    }

    try {
      const previews = await this.#projectManager.setupPreviews();
      this.#previewsStore.previews.set(previews);
      return previews;
    } catch (error) {
      logger.error("Failed to setup previews", error);
      return [];
    }
  }

  /**
   * Create preview shapes using the current project manager
   */
  createPreviewShapes(editor: any, initialDimensions?: { width: number; height: number }) {
    if (!this.#projectManager) {
      logger.warn("No project manager available for shape creation");
      return;
    }

    try {
      this.#projectManager.createPreviewShapes(editor, initialDimensions);
    } catch (error) {
      logger.error("Failed to create preview shapes", error);
    }
  }

  markPreviewReady(port: number) {
    return this.#previewsStore.markPreviewReady(port);
  }

  /**
   * Fix existing HTML files to ensure they have injection listeners
   */
  async fixHTMLInjection() {
    return fixExistingHTMLFiles();
  }
}

export const workbenchStore = new WorkbenchStore(getE2BSandbox());

// eslint-disable-next-line unused-imports/no-unused-vars
function flattenFiles(obj: any, prefix = ""): Record<string, string> {
  let files: Record<string, string> = {};

  for (const [key, value] of Object.entries(obj)) {
    if (value && typeof value === "object" && "file" in value) {
      const fileValue = value as { file: { contents: string } };
      files[prefix + key] = fileValue.file.contents;
    }
    else if (value && typeof value === "object" && "directory" in value) {
      const dirValue = value as { directory: any };
      const nestedFiles = flattenFiles(dirValue.directory, `${prefix + key}/`);
      files = { ...files, ...nestedFiles };
    }
  }

  return files;
}
