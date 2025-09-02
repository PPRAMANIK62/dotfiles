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
import { logger } from "~/utils/logger";

import type { FileMap } from "./files";

import { EditorStore } from "./editor";
import { FilesStore } from "./files";
import { PreviewsStore } from "./previews";
import { TerminalStore } from "./terminal";
import { environmentFactory, BaseEnvironment, VariantEnvironment, VariantEnvironment } from "../environments";
import { projectTypeManager } from "../project-types";
import { shouldUseLegacyPreviewSetup } from "../compatibility/demo-projects";
import type { PreviewInfo } from "../environments/base";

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

type StorybookStory = {
  id: string;
  name: string;
  title: string;
  importPath: string;
  type: "story";
};

export class WorkbenchStore {
  #filesStore: FilesStore;
  #editorStore: EditorStore;
  #terminalStore = new TerminalStore();
  #errorHandlers: ((error: string) => void)[] = [];
  #currentEnvironment: BaseEnvironment | null = null;
  #currentProjectId: string | null = null;
  #previews = atom<PreviewInfo[]>([]);

  // Grid layout constants
  #GRID_COLUMNS = 4;
  #NODE_WIDTH = 1200;
  #NODE_HEIGHT = 800;
  #GRID_PADDING = 100;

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
  storybookStories: WritableAtom<StorybookStory[]> = import.meta.hot?.data.storybookStories ?? atom([]);

  constructor(_e2bSandboxPromise?: Promise<any>) {
    // Initialize FilesStore and EditorStore
    this.#filesStore = new FilesStore();
    this.#editorStore = new EditorStore(this.#filesStore);

    if (typeof window !== 'undefined') {
      window.addEventListener('message', (event) => {
        if (event.data.type === 'STORYBOOK_STORIES_LOADED') {
          const stories = event.data.stories;
          this.storybookStories.set(stories);
          const existingNodes = this.nodes.get();
          const existingNodeMap = new Map(existingNodes.map((node) => [node.id, node]));
          if (stories.length > 0) {
            const firstStory = stories[0];
            const defaultPreview = document.querySelector('iframe[data-node-id="preview-0"]');
            if (defaultPreview instanceof HTMLIFrameElement) {
              const baseUrl = defaultPreview.src.split('/iframe.html')[0].replace(/\/+$/, '');
              const newUrl = `${baseUrl}/iframe.html?args=&id=${firstStory.id}`;
              if (defaultPreview.src !== newUrl) {
                defaultPreview.src = newUrl;
              }
            }
          }
          const storyNodes = stories.map((story: any, index: any) => {
            const previewNum = index;
            const nodeId = `preview-${previewNum}`;
            const existingNode = existingNodeMap.get(nodeId);
            const col = previewNum % this.#GRID_COLUMNS;
            const row = Math.floor(previewNum / this.#GRID_COLUMNS);
            const newNode = {
              id: nodeId,
              type: 'previewNode',
              position: existingNode?.position || {
                x: this.#GRID_PADDING + col * (this.#NODE_WIDTH + this.#GRID_PADDING),
                y: this.#GRID_PADDING + row * (this.#NODE_HEIGHT + this.#GRID_PADDING),
              },
              data: {
                storyId: story.id,
                title: `${story.title} - ${story.name}`,
                variant: previewNum,
              },
            };
            return newNode;
          });
          this.nodes.set(storyNodes);
        }
      });
    }

    if (import.meta.hot) {
      import.meta.hot.data.artifacts = this.artifacts;
      import.meta.hot.data.selectedNodeId = this.selectedNodeId;
      import.meta.hot.data.unsavedFiles = this.unsavedFiles;
      import.meta.hot.data.showWorkbench = this.showWorkbench;
      import.meta.hot.data.currentView = this.currentView;
      import.meta.hot.data.nodes = this.nodes;
      import.meta.hot.data.actionAlert = this.actionAlert;
      import.meta.hot.data.storybookStories = this.storybookStories;
    }
  }

  async loadProjectFiles(projectId: string | null, fileTree: any, nodes: any[] = []) {
    if (!projectId || projectId === "new") {
      return;
    }

    this.setDocuments(fileTree);
    this.nodes.set(nodes || []);
    this.#currentProjectId = projectId;

    // Setup environment and previews
    try {
      await this.#initializeEnvironment(projectId, fileTree);
    } catch (error) {
      console.warn("Failed to setup environment for project:", error);
    }
  }

  /**
   * Initialize environment for the project
   */
  async #initializeEnvironment(projectId: string, fileTree: any) {
    try {
      // Keep demo projects unchanged using compatibility layer
      if (shouldUseLegacyPreviewSetup(projectId)) {
        const { getPreviewUrl } = await import("~/lib/e2b");
        const storybookUrl = await getPreviewUrl(6006);
        this.#addPreview(6006, storybookUrl);
        return;
      }

      // Convert FileMap to FileStructure for environment detection
      const fileStructure = this.convertFileMapToFileStructure(fileTree);

      // Get or create environment for this project
      this.#currentEnvironment = await environmentFactory.getEnvironment(projectId, fileStructure);

      // Setup previews using environment
      const previews = await this.#currentEnvironment.setupPreviews();
      this.#previews.set(previews);

      logger.debug('Environment initialized successfully', {
        projectId,
        environmentType: this.#currentEnvironment.type,
        previewCount: previews.length
      });
    } catch (error) {
      logger.error('Failed to initialize environment', { projectId, error });
      throw error;
    }
  }

  /**
   * Add a preview to the previews list
   */
  #addPreview(port: number, baseUrl: string, variant?: number, storyId?: string) {
    const currentPreviews = this.#previews.get();
    const newPreview: PreviewInfo = {
      port,
      ready: false,
      baseUrl,
      variant,
      storyId
    };

    // Check if preview already exists
    const existingIndex = currentPreviews.findIndex(p => p.port === port);
    if (existingIndex >= 0) {
      // Update existing preview
      const updatedPreviews = [...currentPreviews];
      updatedPreviews[existingIndex] = newPreview;
      this.#previews.set(updatedPreviews);
    } else {
      // Add new preview
      this.#previews.set([...currentPreviews, newPreview]);
    }

    // Verify the preview URL is accessible
    this.#verifyPreviewReady(port);
  }

  /**
   * Mark a preview as ready
   */
  #markPreviewReady(port: number) {
    const currentPreviews = this.#previews.get();
    const updatedPreviews = currentPreviews.map(preview =>
      preview.port === port ? { ...preview, ready: true } : preview
    );
    this.#previews.set(updatedPreviews);
  }

  /**
   * Verify if a preview URL is accessible
   */
  async #verifyPreviewReady(port: number) {
    try {
      // Wait a bit for the server to start
      await new Promise(resolve => setTimeout(resolve, 2000));

      const preview = this.#previews.get().find(p => p.port === port);
      if (!preview) return;

      // Try to fetch the preview URL
      await fetch(preview.baseUrl, {
        method: 'HEAD',
        mode: 'no-cors'
      });

      this.#markPreviewReady(port);
      logger.debug('Preview verified as ready', { port });
    } catch (error) {
      logger.warn('Preview verification failed, will retry', { port, error });

      // Retry after delay
      setTimeout(() => {
        this.#verifyPreviewReady(port);
      }, 5000);
    }
  }

  get previews() {
    return this.#previews;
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

  async duplicateVariant(sourceVariant: string, newPreviewId: string) {
    const sourceNumber = Number.parseInt(sourceVariant.replace("variant", ""));
    const targetNumber = Number.parseInt(newPreviewId.split("-")[1]);

    if (Number.isNaN(sourceNumber) || Number.isNaN(targetNumber)) {
      throw new TypeError(`Invalid variant numbers: source=${sourceNumber}, target=${targetNumber}`);
    }

    const targetVariant = `variant${targetNumber}`;

    try {
      const sourceFiles = Object.entries(this.files.get())
        .filter(([path]) => path.includes(`variant${sourceNumber}`))
        .reduce(
          (acc, [path, content]) => {
            const newPath = path.replace(`variant${sourceNumber}`, targetVariant);
            acc[newPath] = content;

            return acc;
          },
          {} as Record<string, any>,
        );

      for (const [path, content] of Object.entries(sourceFiles)) {
        if (content.type === "file") {
          this.files.setKey(path, {
            type: "file",
            content: content.content,
            isBinary: false,
          });

          await this.#filesStore.saveFile(path, content.content);
        }
      }

      // Add preview for the new variant using environment
      await this.addPreviewForVariant(targetNumber);

      return true;
    }
    catch (error) {
      console.error("Failed to duplicate variant:", error);
      throw error;
    }
  }

  /**
   * Returns an array of variant folder names found in the file system.
   * Variants are folders that match the pattern 'variant\d+'.
   */
  getVariants(): string[] {
    const fileTree = this.#filesStore.getFileTree();
    const variants: Set<string> = new Set();

    for (const path in fileTree) {
      const normalizedFilePath = path.replace(/^\/home\/user\//, "");

      // Check if the path starts with variant followed by numbers
      const variantMatch = normalizedFilePath.match(/^(variant\d+)/);
      if (variantMatch) {
        variants.add(variantMatch[1]);
      }
    }

    return Array.from(variants);
  }

  /**
   * Setup preview URLs for all detected variants in the sandbox
   * @deprecated Use setupPreviewsWithEnvironment instead
   */
  async setupPreviewsForDetectedVariants() {
    logger.warn("Using deprecated setupPreviewsForDetectedVariants - consider using environment-based approach");

    // Simple fallback for demo projects - just setup a basic preview on port 6006
    const { getPreviewUrl } = await import("~/lib/e2b");
    const hostUrl = await getPreviewUrl(6006);
    this.#addPreview(6006, hostUrl);

    return [{ port: 6006, ready: false, baseUrl: hostUrl }];
  }

  /**
   * Setup previews using environment-specific logic
   */
  async setupPreviewsWithEnvironment(projectId: string, fileTree: any) {
    try {
      // Convert FileMap to FileStructure for environment detection
      const fileStructure = this.convertFileMapToFileStructure(fileTree);

      // Get the appropriate environment for this project
      const environment = await environmentFactory.getEnvironment(projectId, fileStructure);
      this.#currentEnvironment = environment;

      // Setup previews using environment-specific logic
      const previews = await environment.setupPreviews();
      this.#previews.set(previews);

      logger.debug('Setup previews with environment', {
        projectId,
        environmentType: environment.type,
        previewCount: previews.length
      });
    } catch (error) {
      logger.error('Failed to setup previews with environment', { projectId, error });
      // Fallback to simple preview for demo projects
      if (shouldUseLegacyPreviewSetup(projectId)) {
        const { getPreviewUrl } = await import("~/lib/e2b");
        const storybookUrl = await getPreviewUrl(6006);
        this.#addPreview(6006, storybookUrl);
      }
    }
  }

  /**
   * Convert FileMap to FileStructure for project type detection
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

  /**
   * Get next variant number - only for legacy variant projects
   */
  getNextVariantNumber(): number {
    const projectId = getProjectIdFromUrl();
    const fileMap = this.#filesStore.getFileTree();
    const fileStructure = this.convertFileMapToFileStructure(fileMap);

    // Check if this project supports variants
    if (!projectId || !projectTypeManager.supportsVariants(projectId, fileStructure)) {
      logger.warn('getNextVariantNumber called on non-variant project', { projectId });
      return 1;
    }

    const variants = this.getVariants();
    const variantNumbers = variants
      .map(variant => Number.parseInt(variant.replace("variant", "")))
      .filter(num => !Number.isNaN(num));

    const nextNumber = variantNumbers.length > 0 ? Math.max(...variantNumbers) + 1 : 1;
    return nextNumber;
  }

  /**
   * Add preview for variant - only for legacy variant projects
   */
  async addPreviewForVariant(variantNumber: number) {
    const projectId = getProjectIdFromUrl();
    if (!projectId) {
      logger.warn('addPreviewForVariant called without project ID');
      return;
    }

    // Use environment to add variant preview
    if (this.#currentEnvironment && this.#currentEnvironment.supportsVariants()) {
      const variantEnv = this.#currentEnvironment as VariantEnvironment;
      const previewInfo = await variantEnv.addVariantPreview(variantNumber);

      // Update our previews list
      const currentPreviews = this.#previews.get();
      this.#previews.set([...currentPreviews, previewInfo]);

      return previewInfo;
    } else {
      logger.warn('addPreviewForVariant called on non-variant environment', { projectId });
      return;
    }
  }

  markPreviewReady(port: number) {
    this.#markPreviewReady(port);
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
