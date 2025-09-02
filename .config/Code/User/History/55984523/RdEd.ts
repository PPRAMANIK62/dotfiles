import fs from "node:fs/promises";
import path from "node:path";
import type { ViteDevServer } from "vite";
import { createServer } from "vite";
import { createScopedLogger } from "~/utils/logger";
import { StorySystem } from "./index";
import type { GeneratedStoryConfig, StorySystemOptions } from "./types";

const logger = createScopedLogger("StoryServer");

export interface StoryServerConfig {
  port: number;
  host: string;
  open: boolean;
  cors: boolean;
  storySystemOptions?: StorySystemOptions;
}

export class StoryServer {
  private server: ViteDevServer | null = null;
  private storySystem: StorySystem;
  private stories: Map<string, GeneratedStoryConfig> = new Map();
  private isInitialized = false;

  constructor(private config: StoryServerConfig) {
    this.storySystem = new StorySystem(config.storySystemOptions);
  }

  /**
   * Start the story server
   */
  async start(): Promise<void> {
    try {
      logger.debug(`Starting AI Story Server on port ${this.config.port}`);

      // Initialize story system
      await this.initializeStorySystem();

      // Create Vite server
      this.server = await createServer({
        configFile: false,
        root: process.cwd(),
        server: {
          port: this.config.port,
          host: this.config.host,
          open: this.config.open,
          cors: this.config.cors,
        },
        plugins: [
          // React plugin for component rendering
          {
            name: "vite:react",
            async config() {
              return {
                esbuild: {
                  jsx: "automatic",
                },
              };
            },
          },
          // AI Story handler plugin
          {
            name: "ai-story-handler",
            configureServer: (server) => {
              // Handle story index endpoint
              server.middlewares.use("/index.json", this.handleIndexJson.bind(this));

              // Handle iframe endpoint
              server.middlewares.use("/iframe.html", this.handleIframe.bind(this));

              // Handle individual story routes
              server.middlewares.use("/stories", this.handleStoryRoute.bind(this));

              // Handle story regeneration
              server.middlewares.use("/api/regenerate", this.handleRegenerate.bind(this));

              // Handle story assets
              server.middlewares.use("/story-assets", this.handleAssets.bind(this));
            },
          },
        ],
        define: {
          global: "globalThis",
        },
        optimizeDeps: {
          include: ["react", "react-dom"],
        },
      });

      await this.server.listen();

      const serverUrl = `http://${this.config.host}:${this.config.port}`;
      logger.debug(`✅ AI Story Server running at ${serverUrl}`);

      console.log(`\n🎨 AI Story Server Started`);
      console.log(`📍 Server: ${serverUrl}`);
      console.log(`📋 Stories: ${serverUrl}/index.json`);
      console.log(`🖼️  Preview: ${serverUrl}/iframe.html`);
      console.log(`🔄 Regenerate: ${serverUrl}/api/regenerate`);
    } catch (error) {
      logger.error("Failed to start story server:", error);
      throw error;
    }
  }

  /**
   * Stop the story server
   */
  async stop(): Promise<void> {
    if (this.server) {
      await this.server.close();
      this.server = null;
      logger.debug("Story server stopped");
    }
  }

  /**
   * Initialize story system and load stories
   */
  private async initializeStorySystem(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      logger.debug("Initializing story system...");

      await this.storySystem.initialize();

      // Load all stories
      const allStories = await this.storySystem.getAllStories();
      this.stories = allStories;

      logger.debug(`Loaded ${this.stories.size} component stories`);
      this.isInitialized = true;
    } catch (error) {
      logger.error("Failed to initialize story system:", error);
      throw error;
    }
  }

  /**
   * Handle /index.json endpoint - Storybook compatible
   */
  private async handleIndexJson(req: any, res: any): Promise<void> {
    try {
      logger.debug("Serving story index");

      // Add cache-busting headers
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");

      // Generate fresh index
      const storyIndex = await this.storySystem.generateStoryIndex();

      res.end(JSON.stringify(storyIndex, null, 2));
    } catch (error) {
      logger.error("Failed to serve story index:", error);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: "Failed to generate story index" }));
    }
  }

  /**
   * Handle /iframe.html endpoint - Component isolation
   */
  private async handleIframe(req: any, res: any): Promise<void> {
    try {
      logger.debug("Serving iframe HTML");

      const iframeHtml = this.generateIframeHTML();

      res.setHeader("Content-Type", "text/html");
      res.setHeader("Cache-Control", "no-cache");
      res.end(iframeHtml);
    } catch (error) {
      logger.error("Failed to serve iframe:", error);
      res.statusCode = 500;
      res.end("<html><body>Error loading iframe</body></html>");
    }
  }

  /**
   * Handle /stories/* routes - Individual story rendering
   */
  private async handleStoryRoute(req: any, res: any): Promise<void> {
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const pathParts = url.pathname.split("/").filter(Boolean);

      if (pathParts.length < 3) {
        res.statusCode = 404;
        res.end("Story not found");
        return;
      }

      const [, componentName, storyName] = pathParts;

      logger.debug(`Serving story: ${componentName}/${storyName}`);

      const story = this.stories.get(componentName);
      if (!story) {
        res.statusCode = 404;
        res.end(`Component ${componentName} not found`);
        return;
      }

      const variation = story.variations.find((v) => v.name.toLowerCase().replace(/\s+/g, "-") === storyName);

      if (!variation) {
        res.statusCode = 404;
        res.end(`Story ${storyName} not found for ${componentName}`);
        return;
      }

      // Generate story HTML
      const storyHtml = this.generateStoryHTML(story, variation);

      res.setHeader("Content-Type", "text/html");
      res.end(storyHtml);
    } catch (error) {
      logger.error("Failed to serve story route:", error);
      res.statusCode = 500;
      res.end("Error loading story");
    }
  }

  /**
   * Handle /api/regenerate endpoint - Force story regeneration
   */
  private async handleRegenerate(req: any, res: any): Promise<void> {
    try {
      if (req.method !== "POST") {
        res.statusCode = 405;
        res.end("Method not allowed");
        return;
      }

      logger.debug("Regenerating stories...");

      // Force regenerate all stories
      const result = await this.storySystem.forceRegenerate();

      // Reload stories
      this.stories = await this.storySystem.getAllStories();

      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          success: result.success,
          regenerated: result.results.size,
          time: result.totalTime,
        })
      );
    } catch (error) {
      logger.error("Failed to regenerate stories:", error);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: "Regeneration failed" }));
    }
  }

  /**
   * Handle /story-assets/* - Static assets for stories
   */
  private async handleAssets(req: any, res: any): Promise<void> {
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const assetPath = url.pathname.replace("/story-assets/", "");

      // Serve static assets (CSS, images, etc.)
      const fullPath = path.resolve(process.cwd(), "public", assetPath);

      try {
        const content = await fs.readFile(fullPath);
        const ext = path.extname(fullPath);

        // Set appropriate content type
        const contentTypes: Record<string, string> = {
          ".css": "text/css",
          ".js": "application/javascript",
          ".png": "image/png",
          ".jpg": "image/jpeg",
          ".svg": "image/svg+xml",
        };

        res.setHeader("Content-Type", contentTypes[ext] || "application/octet-stream");
        res.end(content);
      } catch (error) {
        logger.error("Failed to serve asset:", error);
        res.statusCode = 404;
        res.end("Asset not found");
      }
    } catch (error) {
      logger.error("Failed to serve asset:", error);
      res.statusCode = 500;
      res.end("Error loading asset");
    }
  }

  /**
   * Generate iframe HTML with injection scripts
   */
  private generateIframeHTML(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Story Preview</title>
  <style>
    body {
      margin: 0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #ffffff;
    }

    .story-container {
      max-width: 100%;
      margin: 0 auto;
    }

    .story-header {
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid #e5e5e5;
    }

    .story-title {
      font-size: 24px;
      font-weight: 600;
      margin: 0 0 8px 0;
      color: #1a1a1a;
    }

    .story-description {
      font-size: 14px;
      color: #666;
      margin: 0;
    }

    .story-content {
      padding: 24px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      background: #fafafa;
    }

    /* Injection script styles */
    .fiddle-selected {
      outline: 2px solid #0066cc !important;
      outline-offset: 2px;
    }

    .fiddle-hovered {
      outline: 1px dashed #0066cc !important;
      outline-offset: 1px;
    }

    .fiddle-loading {
      pointer-events: none !important;
      position: relative !important;
      opacity: 0.6;
    }

    .fiddle-loading::after {
      content: '';
      position: absolute;
      inset: 0;
      background: rgba(255, 255, 255, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
  </style>
</head>
<body>
  <div class="story-container">
    <div class="story-header">
      <h1 class="story-title">AI Generated Story</h1>
      <p class="story-description">Component story generated by AI</p>
    </div>

    <div class="story-content" id="story-root">
      <!-- Story content will be injected here -->
      <p>Loading story...</p>
    </div>
  </div>

  <script>
    // Injection script for compatibility with existing system
    ${this.getInjectionScript()}
  </script>
</body>
</html>`;
  }

  /**
   * Generate HTML for individual story
   */
  private generateStoryHTML(story: GeneratedStoryConfig, variation: any): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${story.title} - ${variation.name}</title>
</head>
<body>
  <div id="root"></div>

  <script type="module">
    // Story rendering logic would go here
    // This would import the actual component and render it with the variation props
    console.log('Story:', ${JSON.stringify({ story: story.title, variation: variation.name, props: variation.props })});
  </script>
</body>
</html>`;
  }

  /**
   * Get injection script for iframe compatibility
   */
  private getInjectionScript(): string {
    // Return the existing injection script logic
    // This maintains compatibility with the current system
    return `
      let isSelectionMode = false;
      let selectedElement = null;
      let hoveredElement = null;
      let currentNodeId = null;
      let storiesFetched = false;

      // Message handler for parent communication
      window.addEventListener('message', function(event) {
        if (event.source !== window.parent) return;

        if (event.data?.type === 'SELECTION_MODE_CHANGE') {
          isSelectionMode = event.data.enabled;
          currentNodeId = event.data.nodeId;
        }

        if (event.data?.type === 'FETCH_AI_STORIES') {
          fetchAIStories();
        }
      });

      // Fetch AI stories (compatible with existing system)
      async function fetchAIStories() {
        if (storiesFetched) return;

        try {
          const timestamp = Date.now();
          const response = await fetch(\`./index.json?t=\${timestamp}\`, {
            cache: 'no-cache'
          });

          if (!response.ok) throw new Error(\`HTTP \${response.status}\`);

          const data = await response.json();

          (window.top || window.parent).postMessage({
            type: 'AI_STORIES_LOADED',
            stories: Object.values(data.entries)
          }, '*');

          storiesFetched = true;
        } catch (error) {
          console.error('Error fetching AI stories:', error);
          (window.top || window.parent).postMessage({
            type: 'AI_STORIES_ERROR',
            error: error.message
          }, '*');
        }
      }

      // Element selection handlers
      document.addEventListener('click', function(event) {
        if (!isSelectionMode) return;
        event.preventDefault();

        if (selectedElement) {
          selectedElement.classList.remove('fiddle-selected');
        }

        const target = event.target;
        if (target instanceof HTMLElement) {
          selectedElement = target;
          target.classList.add('fiddle-selected');

          const rect = target.getBoundingClientRect();

          window.parent.postMessage({
            type: 'ELEMENT_SELECTED',
            element: {
              jsx: \`<\${target.tagName.toLowerCase()}>\${target.textContent || ''}</\${target.tagName.toLowerCase()}>\`,
              styles: [],
              position: rect,
              nodeId: currentNodeId
            }
          }, '*');
        }
      });

      // Hover handlers
      document.addEventListener('mouseover', function(event) {
        if (!isSelectionMode) return;

        const target = event.target;
        if (target instanceof HTMLElement && target !== selectedElement) {
          if (hoveredElement) {
            hoveredElement.classList.remove('fiddle-hovered');
          }
          hoveredElement = target;
          target.classList.add('fiddle-hovered');
        }
      });

      document.addEventListener('mouseout', function(event) {
        if (!isSelectionMode) return;

        const target = event.target;
        if (target instanceof HTMLElement && target === hoveredElement) {
          target.classList.remove('fiddle-hovered');
          hoveredElement = null;
        }
      });

      // Initialize
      window.parent.postMessage({ type: 'FIDDLE_INJECTION_READY' }, '*');

      // Auto-fetch stories on load
      if (window.location.pathname === '/iframe.html') {
        fetchAIStories();
      }
    `;
  }
}

// Export convenience function
export function createStoryServer(config: StoryServerConfig): StoryServer {
  return new StoryServer(config);
}
