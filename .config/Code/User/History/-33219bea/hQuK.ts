import type { Preview } from "@storybook/nextjs";
import "../src/app/globals.css";

// Interface for React elements with internal properties
interface ReactElement extends HTMLElement {
  _reactInternalFiber?: unknown;
  _reactInternalInstance?: unknown;
}

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: "dark",
      values: [
        {
          name: "dark",
          value: "#040404",
        },
        {
          name: "light",
          value: "#ffffff",
        },
      ],
    },
  },
};

// Initialize Fiddle injection scripts for spot edit and animate tools
if (typeof window !== "undefined") {
  // Injection script variables
  let isSelectionMode = false;
  let isAnimationMode = false;
  let selectedElement: HTMLElement | null = null;
  let hoveredElement: HTMLElement | null = null;
  let currentNodeId: string | null = null;
  let animatableElements: HTMLElement[] = [];
  let controlsElements: HTMLElement[] = [];
  let storiesFetched = false;

  // Add state for HMR detection
  let hmrSupported = false;
  let viteHmrClient: any = null;

  // Create and inject styles
  const style = document.createElement("style");
  style.textContent = `
    .fiddle-selected {
      outline: 1px solid blue !important;
    }
    .fiddle-hovered {
      outline: 1px dashed blue !important;
    }
    .fiddle-animatable {
      outline: 1px solid blue !important;
      position: relative;
    }
    .fiddle-controls {
      position: absolute;
      right: 0;
      bottom: 0;
      background: #171717;
      color: white;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 12px;
      z-index: 1000;
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
    }
    .fiddle-animatable:hover .fiddle-controls {
      opacity: 1;
    }
    .fiddle-loading {
      pointer-events: none !important;
      position: relative !important;
    }
    .fiddle-loading::after {
      content: '';
      position: absolute;
      inset: 0;
      background-color: rgba(75, 75, 75, 0.5);
      animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      z-index: 1000;
    }
    @keyframes pulse {
      0%, 100% {
        opacity: 1;
      }
      50% {
        opacity: .5;
      }
    }
  `;
  document.head.appendChild(style);

  // Function to fetch Storybook stories
  function fetchStorybookStories() {
    if (storiesFetched) {
      return;
    }

    try {
      // Add cache-busting parameter to prevent browser caching
      const timestamp = Date.now();
      const response = fetch(`./index.json?t=${timestamp}`, {
        cache: "no-cache",
      });

      response
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          (window.top || window.parent).postMessage(
            {
              type: "STORYBOOK_STORIES_LOADED",
              stories: Object.values(data.entries),
            },
            "*"
          );

          storiesFetched = true;
        })
        .catch((error) => {
          console.error("Error fetching Storybook stories:", error);
          (window.top || window.parent).postMessage(
            {
              type: "STORYBOOK_STORIES_ERROR",
              error: error.message,
            },
            "*"
          );
        });
    } catch (error) {
      console.error("Error fetching Storybook stories:", error);
      (window.top || window.parent).postMessage(
        {
          type: "STORYBOOK_STORIES_ERROR",
          error: error.message,
        },
        "*"
      );
    }
  }

  // Clear selection function
  function clearSelection() {
    if (selectedElement) {
      selectedElement.classList.remove("fiddle-selected", "fiddle-loading");
      selectedElement = null;
    }
    if (hoveredElement) {
      hoveredElement.classList.remove("fiddle-hovered");
      hoveredElement = null;
    }
  }

  // Clear animation mode
  function clearAnimationMode() {
    animatableElements.forEach((element) => {
      element.classList.remove("fiddle-animatable");
    });
    controlsElements.forEach((control) => {
      control.remove();
    });
    animatableElements = [];
    controlsElements = [];
  }

  // Hot update functions
  function hotUpdateCSS(filePath, content) {
    try {
      // Find existing style tag for this file or create new one
      let styleTag = document.querySelector(`style[data-file-path="${filePath}"]`);

      if (!styleTag) {
        // Create new style tag
        styleTag = document.createElement("style");
        styleTag.setAttribute("data-file-path", filePath);
        document.head.appendChild(styleTag);
      }

      // Update the CSS content
      styleTag.textContent = content;
      console.log(`✅ Hot updated CSS: ${filePath}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to hot update CSS ${filePath}:`, error);
      return false;
    }
  }

  function hotUpdateHTML(content) {
    try {
      // Parse the new HTML content
      const parser = new DOMParser();
      const newDoc = parser.parseFromString(content, "text/html");

      // Update the body content while preserving scripts and styles
      const currentBody = document.body;
      const newBody = newDoc.body;

      if (newBody && currentBody) {
        // Save current scripts and styles
        const existingScripts = Array.from(
          currentBody.querySelectorAll('script[data-file-path], script[src*="injection"]')
        );
        const existingStyles = Array.from(document.head.querySelectorAll("style[data-file-path]"));

        // Update body content
        currentBody.innerHTML = newBody.innerHTML;

        // Re-append preserved scripts and styles
        existingScripts.forEach((script) => {
          if (script.parentNode) {
            currentBody.appendChild(script);
          }
        });

        console.log("✅ Hot updated HTML content");
        return true;
      }
      return false;
    } catch (error) {
      console.error("❌ Failed to hot update HTML:", error);
      return false;
    }
  }

  // Initialize HMR detection
  function initializeHMRDetection() {
    // Check if Vite HMR is available
    if ((window as any).__vite_plugin_react_preamble_installed__ || (window as any).import?.meta?.hot) {
      hmrSupported = true;
      console.log("🔥 Vite HMR detected");

      // Try to access Vite's HMR client
      if ((window as any).import?.meta?.hot) {
        viteHmrClient = (window as any).import.meta.hot;

        // Listen for HMR updates
        viteHmrClient?.on("vite:beforeUpdate", () => {
          console.log("🔄 HMR update starting...");
        });

        viteHmrClient?.on("vite:afterUpdate", () => {
          console.log("✅ HMR update completed");
          (window.top || window.parent).postMessage(
            {
              type: "HMR_UPDATE_SUCCESS",
            },
            "*"
          );
        });

        viteHmrClient?.on("vite:error", (error: any) => {
          console.error("❌ HMR update failed:", error);
          (window.top || window.parent).postMessage(
            {
              type: "HMR_UPDATE_FAILED",
              error: error.message,
            },
            "*"
          );
        });
      }
    }

    // Check for other HMR systems (webpack, etc.)
    if ((window as any).module?.hot || (window as any).__webpack_require__?.hmr) {
      hmrSupported = true;
      console.log("🔥 Webpack HMR detected");
    }

    // Notify parent about HMR capability
    (window.top || window.parent).postMessage(
      {
        type: "HMR_CAPABILITY_DETECTED",
        supported: hmrSupported,
      },
      "*"
    );
  }

  // Initialize animations for elements with config panels
  function initializeAnimations() {
    clearAnimationMode();

    // First, look for elements that already have data-config-id
    let elements = Array.from(document.querySelectorAll("[data-config-id]"));

    // If no elements with data-config-id exist, and we have a selected element, make it animatable
    if (elements.length === 0 && selectedElement && selectedElement instanceof HTMLElement) {
      // Generate a unique identifier for the selected element
      let elementId = selectedElement.dataset.configId || selectedElement.id;
      if (!elementId) {
        const tagName = selectedElement.tagName.toLowerCase();
        const text = selectedElement.textContent?.trim().substring(0, 20) || "";
        const index = Array.from(selectedElement.parentNode?.children || []).indexOf(selectedElement);
        elementId = `${tagName}-${text.replace(/[^a-z0-9]/gi, "")}-${index}`;
        selectedElement.dataset.configId = elementId;
      }
      elements = [selectedElement];
    }

    elements.forEach((element) => {
      if (element instanceof HTMLElement) {
        element.classList.add("fiddle-animatable");

        // Ensure element has a config ID
        let configId = element.dataset.configId;
        if (!configId) {
          const tagName = element.tagName.toLowerCase();
          const text = element.textContent?.trim().substring(0, 20) || "";
          const index = Array.from(element.parentNode?.children || []).indexOf(element);
          configId = `${tagName}-${text.replace(/[^a-z0-9]/gi, "")}-${index}`;
          element.dataset.configId = configId;
        }

        // Create controls div with icon
        const controls = document.createElement("div");
        controls.className = "fiddle-controls";
        // Use a settings/gear icon (⚙️) or controls icon (🎛️)
        controls.innerHTML = "⚙️";
        controls.dataset.forConfigId = configId;

        // Add click handler for controls
        controls.addEventListener("click", (e) => {
          e.stopPropagation();
          const rect = element.getBoundingClientRect();
          window.parent.postMessage(
            {
              type: "ANIMATION_ELEMENT_SELECTED",
              element: {
                configId,
                position: rect,
                nodeId: currentNodeId,
              },
            },
            "*"
          );
        });

        element.appendChild(controls);

        // Store references
        animatableElements.push(element);
        controlsElements.push(controls);
      }
    });

    // Animation mode setup complete
  }

  // Message listener for parent window communication
  window.addEventListener("message", (event) => {
    if (event.data?.type === "SELECTION_MODE_CHANGE") {
      const { enabled, nodeId, selectionType } = event.data;
      isSelectionMode = enabled;
      isAnimationMode = selectionType === "animate";
      currentNodeId = nodeId;

      if (!enabled) {
        clearSelection();
        clearAnimationMode();
      } else if (isAnimationMode) {
        initializeAnimations();
      }
    }

    if (event.data?.type === "CLEAR_SELECTION") {
      clearSelection();
    }

    if (event.data?.type === "UPDATE_ANIMATION") {
      const { configId, elementId, params } = event.data.payload;

      const targetElement = document.querySelector(`[data-config-id="${configId || elementId}"]`);

      if (targetElement) {
        const updateEvent = new CustomEvent("animation:update", {
          detail: params,
        });
        targetElement.dispatchEvent(updateEvent);
      }
    }

    if (event.data?.type === "SET_LOADING_STATE") {
      const { loading } = event.data;
      if (selectedElement instanceof HTMLElement) {
        if (loading) {
          selectedElement.classList.add("fiddle-loading");
          selectedElement.classList.remove("fiddle-selected");
        } else {
          selectedElement.classList.remove("fiddle-loading");
        }
      }
    }

    // Add handler for fetching stories
    if (event.data?.type === "FETCH_STORYBOOK_STORIES") {
      fetchStorybookStories();
    }

    // Add handler for resetting story fetch state
    if (event.data?.type === "RESET_STORYBOOK_FETCH") {
      storiesFetched = false;
    }

    // Injection listener for dynamic script injection
    if (event.data?.type === "FIDDLE_INJECT_SCRIPT") {
      try {
        const script = document.createElement("script");
        script.textContent = event.data.script;
        document.head.appendChild(script);
      } catch (err) {
        console.error("Failed to execute injected script:", err);
      }
    }

    // Handle hot update requests for specific file types
    if (event.data?.type === "HOT_UPDATE_FILE") {
      const { filePath, content, fileType } = event.data;
      console.log(`🔥 Hot updating ${fileType} file: ${filePath}`);

      try {
        let success = false;

        if (fileType === "css") {
          success = hotUpdateCSS(filePath, content);
        } else if (fileType === "html") {
          success = hotUpdateHTML(content);
        } else if (fileType === "js" || fileType === "ts" || fileType === "jsx" || fileType === "tsx") {
          // For JS/TS files, try to use existing HMR if available
          if (hmrSupported && viteHmrClient) {
            console.log("🔄 Delegating to Vite HMR for JS/TS update");
            // Let Vite handle JS/TS updates
            success = true;
          } else {
            // No HMR available, will need to reload
            success = false;
          }
        }

        if (success) {
          (window.top || window.parent).postMessage(
            {
              type: "HOT_UPDATE_SUCCESS",
              filePath,
            },
            "*"
          );
        } else {
          (window.top || window.parent).postMessage(
            {
              type: "HOT_UPDATE_FAILED",
              filePath,
              reason: "Hot update not supported for this file type",
            },
            "*"
          );
        }
      } catch (error) {
        console.error("❌ Hot update failed:", error);
        (window.top || window.parent).postMessage(
          {
            type: "HOT_UPDATE_FAILED",
            filePath,
            error: (error as Error).message,
          },
          "*"
        );
      }
    }
  });

  // Add a document-level click handler in the capture phase to ensure selection always works

  document.addEventListener(
    "click",
    (event) => {
      if (!isSelectionMode || isAnimationMode) return;

      const target = event.target;
      if (!(target instanceof HTMLElement)) return;

      // Clear previous selection
      clearSelection();

      // Set new selection
      selectedElement = target;
      target.classList.add("fiddle-selected");

      // Get element information
      const rect = target.getBoundingClientRect();

      // Detect if we're in a React environment
      const reactTarget = target as ReactElement;
      const isReactEnvironment = !!(
        reactTarget._reactInternalFiber ||
        reactTarget._reactInternalInstance ||
        Object.keys(target).find((key) => key.startsWith("__reactInternalInstance"))
      );

      // Generate JSX representation
      let jsx = `<${target.tagName.toLowerCase()}`;

      if (target.id) {
        jsx += ` id="${target.id}"`;
      }
      if (target.className) {
        // Use appropriate attribute based on environment
        jsx += isReactEnvironment ? ` className="${target.className}"` : ` class="${target.className}"`;
      }

      jsx += `>${target.textContent?.trim() || ""}</${target.tagName.toLowerCase()}>`;

      // Get stylesheet rules
      const styles: string[] = [];
      Array.from(document.styleSheets).forEach((sheet) => {
        try {
          Array.from(sheet.cssRules).forEach((rule) => {
            if (rule instanceof CSSStyleRule && target.matches(rule.selectorText)) {
              styles.push(`${rule.selectorText} { ${rule.style.cssText} }`);
            }
          });
        } catch {
          // Skip cross-origin stylesheets
        }
      });

      const configId = target.dataset.configId || target.id;

      window.parent.postMessage(
        {
          type: "ELEMENT_SELECTED",
          element: {
            jsx,
            styles,
            position: rect,
            nodeId: currentNodeId,
            configId,
            elementId: configId,
          },
        },
        "*"
      );
    },
    true
  ); // <-- capture phase

  // Add hover effects
  document.addEventListener("mouseover", (event) => {
    if (!isSelectionMode || isAnimationMode) return;

    const target = event.target;
    if (target instanceof HTMLElement && target !== selectedElement) {
      if (hoveredElement && hoveredElement !== target) {
        hoveredElement.classList.remove("fiddle-hovered");
      }
      hoveredElement = target;
      target.classList.add("fiddle-hovered");

      // Send hover data to parent
      window.parent.postMessage(
        {
          type: "HOVER_ELEMENT",
          data: {
            /* ... */
          },
        },
        "*"
      );
    }
  });

  document.addEventListener("mouseout", (event) => {
    if (!isSelectionMode || isAnimationMode) return;

    const target = event.target;
    if (target instanceof HTMLElement && target === hoveredElement) {
      target.classList.remove("fiddle-hovered");
      hoveredElement = null;
    }
  });

  // Initialize when DOM is ready
  document.addEventListener("DOMContentLoaded", () => {
    // Call initialization after FIDDLE_INJECTION_READY
    window.parent.postMessage({ type: "FIDDLE_INJECTION_READY" }, "*");
    initializeAnimations();

    // Initialize HMR detection
    initializeHMRDetection();

    // Reset storiesFetched flag on page load to ensure fresh fetching
    storiesFetched = false;

    // Try to fetch stories on load
    if (window.location.pathname === "/iframe.html") {
      fetchStorybookStories();
    }
  });

  // If DOM is already loaded, initialize immediately
  if (document.readyState === "loading") {
    // DOM is still loading, wait for DOMContentLoaded
  } else {
    // DOM is already loaded
    window.parent.postMessage({ type: "FIDDLE_INJECTION_READY" }, "*");
    initializeAnimations();

    // Initialize HMR detection
    initializeHMRDetection();

    // Reset storiesFetched flag
    storiesFetched = false;

    // Try to fetch stories
    if (window.location.pathname === "/iframe.html") {
      fetchStorybookStories();
    }
  }
}

export default preview;
