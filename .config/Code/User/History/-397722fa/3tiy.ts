import type { Editor } from "tldraw";
import { createShapeId } from "tldraw";
import type { PreviewInfo } from "~/lib/stores/previews";
import { getPreviewUrl } from "~/lib/e2b";

import { ProjectType } from "../types";
import { BaseProjectManager } from "./base";

type StorybookStory = {
  id: string;
  name: string;
  title: string;
  importPath: string;
  type: "story";
};

/**
 * Project manager for React projects (with or without Storybook)
 */
export class ReactProjectManager extends BaseProjectManager {
  private previewInfo: PreviewInfo | null = null;
  private stories: StorybookStory[] = [];
  private messageListener: ((event: MessageEvent) => void) | null = null;

  // Grid layout constants for story nodes
  private readonly GRID_COLUMNS = 4;
  private readonly NODE_WIDTH = 1200;
  private readonly NODE_HEIGHT = 800;
  private readonly GRID_PADDING = 100;

  getProjectType(): ProjectType {
    return ProjectType.REACT;
  }

  protected async doInitialize(): Promise<void> {
    // React projects always have Storybook in this system
    this.logger.debug("Initialized React project manager with Storybook");

    // Set up Storybook message listener
    this.setupStorybookMessageListener();
  }

  async setupPreviews(): Promise<PreviewInfo[]> {
    this.logger.debug("Setting up Storybook preview");

    try {
      const baseUrl = await getPreviewUrl(6006);

      this.previewInfo = {
        port: 6006,
        ready: false,
        baseUrl
      };

      this.logger.debug("Storybook preview setup complete", this.previewInfo);

      // Verify the preview is ready
      this.verifyPreviewReady();

      return [this.previewInfo];
    } catch (error) {
      this.logger.error("Failed to setup Storybook preview", error);
      throw error;
    }
  }

  createPreviewShapes(editor: Editor, initialDimensions?: { width: number; height: number }): void {
    this.logger.debug("Creating React Storybook preview shapes", { storyCount: this.stories.length });

    const existingShapes = editor.getCurrentPageShapes();
    const existingNodeMap = new Map(existingShapes.map((shape: any) => [shape.id, shape]));

    // If we have stories loaded, create story nodes
    if (this.stories.length > 0) {
      this.createStoryNodes(editor, existingShapes, existingNodeMap);
    } else {
      // No stories loaded yet, create loading preview shape
      this.createLoadingPreview(editor, existingShapes, initialDimensions);
    }
  }

  private createStoryNodes(editor: Editor, existingShapes: any[], existingNodeMap: Map<any, any>): void {
    // Update default preview with first story if available
    const firstStory = this.stories[0];
    const defaultPreview = document.querySelector('iframe[data-node-id="preview-0"]');
    if (defaultPreview instanceof HTMLIFrameElement && this.previewInfo) {
      const baseUrl = this.previewInfo.baseUrl.split('/iframe.html')[0].replace(/\/+$/, '');
      const newUrl = `${baseUrl}/iframe.html?args=&id=${firstStory.id}`;
      if (defaultPreview.src !== newUrl) {
        defaultPreview.src = newUrl;
      }
    }

    // Create story nodes
    const storyNodes = this.stories.map((story, index) => {
      const nodeId = `preview-${index}`;
      const existingNode = existingNodeMap.get(nodeId);
      const col = index % this.GRID_COLUMNS;
      const row = Math.floor(index / this.GRID_COLUMNS);

      return {
        id: createShapeId(nodeId),
        typeName: "shape" as const,
        type: "previewNode",
        x: existingNode?.x || (this.GRID_PADDING + col * (this.NODE_WIDTH + this.GRID_PADDING)),
        y: existingNode?.y || (this.GRID_PADDING + row * (this.NODE_HEIGHT + this.GRID_PADDING)),
        rotation: 0,
        index: `a${index + 1}` as any,
        parentId: "page:page" as any,
        isLocked: false,
        opacity: 1,
        meta: {},
        props: {
          storyId: story.id,
          title: `${story.title} - ${story.name}`,
          variant: index,
        },
      };
    });

    try {
      // Clear existing story nodes and loading shapes first
      const existingStoryNodes = existingShapes.filter((shape: any) =>
        shape.type === "previewNode" || (shape.type === "preview" && shape.props?.variant === "loading")
      );
      if (existingStoryNodes.length > 0) {
        editor.deleteShapes(existingStoryNodes.map(shape => shape.id));
      }

      editor.createShapes(storyNodes);
      this.logger.debug("React Storybook preview shapes created successfully", { count: storyNodes.length });
    } catch (error) {
      this.logger.error("Error creating React Storybook preview shapes", error);
    }
  }

  private createLoadingPreview(editor: Editor, existingShapes: any[], initialDimensions?: { width: number; height: number }): void {
    // Check if loading preview already exists
    const existingLoadingShapes = existingShapes.filter((shape: any) =>
      shape.type === "preview" && shape.props?.variant === "loading"
    );

    if (existingLoadingShapes.length > 0) {
      this.logger.debug("Loading preview already exists, skipping creation");
      return;
    }

    const width = Math.max(200, initialDimensions?.width || 800);
    const height = Math.max(150, initialDimensions?.height || 600);

    const loadingShape = {
      id: createShapeId("react-loading"),
      typeName: "shape" as const,
      type: "preview",
      x: 100,
      y: 100,
      rotation: 0,
      index: "a1" as any,
      parentId: "page:page" as any,
      isLocked: false,
      opacity: 1,
      meta: {},
      props: {
        w: width,
        h: height,
        variant: "loading",
        nodeId: "react-loading",
        port: this.previewInfo?.port || 6006,
        url: this.previewInfo?.baseUrl || "",
      },
    };

    try {
      editor.createShapes([loadingShape]);
      this.logger.debug("React loading preview shape created successfully");

      // Trigger story fetching after a short delay to ensure iframe is loaded
      setTimeout(() => {
        this.triggerStoryFetching();
      }, 1000);
    } catch (error) {
      this.logger.error("Error creating React loading preview shape", error);
    }
  }

  dispose(): void {
    super.dispose();
    if (this.messageListener && typeof window !== 'undefined') {
      window.removeEventListener('message', this.messageListener);
      this.messageListener = null;
    }
  }

  private setupStorybookMessageListener(): void {
    if (typeof window === 'undefined') return;

    this.messageListener = (event: MessageEvent) => {
      // Log all messages to debug what's being received
      if (event.data?.type) {
        this.logger.debug("Received message", { type: event.data.type, origin: event.origin });
      }

      if (event.data.type === 'STORYBOOK_STORIES_LOADED') {
        this.logger.debug("Storybook stories loaded", { count: event.data.stories.length });
        console.log("STORYBOOK_STORIES_LOADED received:", event.data.stories);
        this.stories = event.data.stories;

        // Update config with stories
        this.updateConfig({
          ...this.config,
          metadata: {
            ...this.config.metadata,
            stories: this.stories
          }
        });

        // Trigger shape recreation now that stories are loaded
        this.recreateShapesWithStories();
      }

      if (event.data.type === 'STORYBOOK_STORIES_ERROR') {
        this.logger.error("Error loading Storybook stories", { error: event.data.error });
        console.error("STORYBOOK_STORIES_ERROR:", event.data.error);
      }
    };

    window.addEventListener('message', this.messageListener);
    this.logger.debug("Storybook message listener setup complete");
  }

  private recreateShapesWithStories(): void {
    // Find the Tldraw editor instance and recreate shapes
    // This is a simplified approach - in practice, the workbench store would handle this
    this.logger.debug("Stories loaded, need to recreate shapes with story data");

    // Post a message to notify the workbench that stories are ready
    if (typeof window !== 'undefined') {
      window.postMessage({
        type: 'PROJECT_STORIES_READY',
        projectType: 'react',
        stories: this.stories
      }, '*');
    }
  }

  /**
   * Manually trigger story fetching from all preview iframes
   */
  private triggerStoryFetching(): void {
    this.logger.debug("Manually triggering story fetching from iframes");

    // Find all preview iframes and send fetch message
    const iframes = document.querySelectorAll('iframe[data-node-id]') as NodeListOf<HTMLIFrameElement>;

    iframes.forEach(iframe => {
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          type: 'FETCH_STORYBOOK_STORIES'
        }, '*');
        this.logger.debug("Sent FETCH_STORYBOOK_STORIES to iframe", { nodeId: iframe.dataset.nodeId });
      }
    });
  }

  private async verifyPreviewReady(): Promise<void> {
    if (!this.previewInfo) return;

    try {
      this.logger.debug("Verifying Storybook preview readiness", {
        port: this.previewInfo.port,
        baseUrl: this.previewInfo.baseUrl
      });

      // Wait a bit for the server to start
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Try to fetch the preview URL to verify it's accessible
      await fetch(this.previewInfo.baseUrl, {
        method: 'HEAD',
        mode: 'no-cors'
      });

      this.previewInfo.ready = true;
      this.logger.debug("Storybook preview is ready");
    } catch (error) {
      this.logger.warn("Storybook preview not yet ready", error);
      // Don't throw - the preview might become ready later
    }
  }

  /**
   * Get the current stories
   */
  getStories(): StorybookStory[] {
    return this.stories;
  }
}
