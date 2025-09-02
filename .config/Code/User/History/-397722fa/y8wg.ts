import type { Editor } from "tldraw";
import { createShapeId } from "tldraw";
import type { PreviewInfo } from "~/lib/stores/previews";
import { getPreviewUrl } from "~/lib/e2b";
import { INJECTION_SCRIPTS } from "~/api/injection-script";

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
  private injectionScriptSent = false;
  private hasStorybook = false;

  // Grid layout constants for story nodes
  private readonly GRID_COLUMNS = 4;
  private readonly NODE_WIDTH = 1200;
  private readonly NODE_HEIGHT = 800;
  private readonly GRID_PADDING = 100;

  getProjectType(): ProjectType {
    return ProjectType.REACT;
  }

  protected async doInitialize(): Promise<void> {
    // Check if this project has Storybook
    this.hasStorybook = this.config.metadata?.hasStorybook || false;
    this.logger.debug("Initialized React project manager", { hasStorybook: this.hasStorybook });

    if (this.hasStorybook) {
      this.setupStorybookMessageListener();
    }

    // Set up message listener for injection ready
    if (typeof window !== 'undefined') {
      this.setupInjectionListener();
    }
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

  createPreviewShapes(editor: Editor, _initialDimensions?: { width: number; height: number }): void {
    this.logger.debug("Creating Storybook preview shapes", { storyCount: this.stories.length });

    if (this.stories.length === 0) {
      this.logger.debug("No stories available, skipping shape creation");
      return;
    }

    const existingShapes = editor.getCurrentPageShapes();
    const existingNodeMap = new Map(existingShapes.map((shape: any) => [shape.id, shape]));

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
      // Clear existing story nodes first
      const existingStoryNodes = existingShapes.filter((shape: any) => shape.type === "previewNode");
      if (existingStoryNodes.length > 0) {
        editor.deleteShapes(existingStoryNodes.map(shape => shape.id));
      }

      editor.createShapes(storyNodes);
      this.logger.debug("Storybook preview shapes created successfully", { count: storyNodes.length });
    } catch (error) {
      this.logger.error("Error creating Storybook preview shapes", error);
    }
  }

  dispose(): void {
    super.dispose();
    if (this.messageListener && typeof window !== 'undefined') {
      window.removeEventListener('message', this.messageListener);
      this.messageListener = null;
    }
  }

  private setupInjectionListener(): void {
    const injectionListener = (event: MessageEvent) => {
      if (event.data?.type === 'FIDDLE_INJECTION_READY' && !this.injectionScriptSent) {
        this.logger.debug("Received FIDDLE_INJECTION_READY, sending injection script");
        this.sendInjectionScript();
      }
    };

    window.addEventListener('message', injectionListener);
    this.logger.debug("Set up injection listener for React project");
  }

  private sendInjectionScript(): void {
    // Find all preview iframes
    const iframes = document.querySelectorAll('iframe[data-node-id]') as NodeListOf<HTMLIFrameElement>;

    iframes.forEach(iframe => {
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          type: 'FIDDLE_INJECT_SCRIPT',
          script: INJECTION_SCRIPTS
        }, '*');
        this.logger.debug("Sent injection script to iframe", { nodeId: iframe.dataset.nodeId });
      }
    });

    this.injectionScriptSent = true;
  }

  private setupStorybookMessageListener(): void {
    if (typeof window === 'undefined') return;

    this.messageListener = (event: MessageEvent) => {
      if (event.data.type === 'STORYBOOK_STORIES_LOADED') {
        this.logger.debug("Storybook stories loaded", { count: event.data.stories.length });
        this.stories = event.data.stories;

        // Update config with stories
        this.updateConfig({
          ...this.config,
          metadata: {
            ...this.config.metadata,
            stories: this.stories
          }
        });

        // Trigger shape creation if we have an editor reference
        // This would need to be handled by the workbench store
        this.logger.debug("Stories updated, shapes will be recreated by workbench");
      }
    };

    window.addEventListener('message', this.messageListener);
    this.logger.debug("Storybook message listener setup complete");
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
