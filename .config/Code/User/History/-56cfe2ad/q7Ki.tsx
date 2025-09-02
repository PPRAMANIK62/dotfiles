import { useStore } from "@nanostores/react";
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { componentDetectionService } from "~/lib/component-detection/index.unused";
import { previewRegistry } from "~/lib/stores/previewRegistry";
import { selectedElementStore, selectionModeStore } from "~/lib/stores/selection";
import { workbenchStore } from "~/lib/stores/workbench";
import type { ActionAlert } from "~/types/actions";

// Simple global editor reference
let globalEditor: any = null;
export function setGlobalEditor(editor: any) {
  globalEditor = editor;
}

export const Preview = memo(
  forwardRef(
    (
      {
        nodeId,
        isSelected,
        viewportDimensions,
        onHover,
        externalUrl,
        variant,
        ..._props
      }: {
        nodeId: string;
        isSelected: boolean;
        viewportDimensions: { width: number; height: number };
        onHover?: (nodeId: string, elementData: any) => void;
        externalUrl?: string;
        variant?: string;
      },
      ref
    ) => {
      const iframeRef = useRef<HTMLIFrameElement>(null);
      const [activePreviewIndex, setActivePreviewIndex] = useState(0);
      const hasSelectedPreview = useRef(false);
      const previews = useStore(workbenchStore.previews);
      const activePreview = previews[activePreviewIndex];
      const selectedElement = useStore(selectedElementStore.element);
      const [_url, setUrl] = useState("");
      const [iframeUrl, setIframeUrl] = useState<string | undefined>();
      const [loadError, setLoadError] = useState(false);
      const previewIndex = parseInt(nodeId.split("-")[1]);
      const isSelectionMode = useStore(selectionModeStore.isSelectionMode);
      const selectionType = useStore(selectionModeStore.selectionType);
      const [scriptLoaded, setScriptLoaded] = useState(false);
      const [registryExternalUrl, setRegistryExternalUrl] = useState<string | undefined>();
      const [actualUrl, setActualUrl] = useState("");

      // All function definitions must come after hooks but before useEffects
      // Hot reload function that attempts to refresh content without full page reload
      const attemptHotReload = useCallback(async (iframe: HTMLIFrameElement, targetUrl: string): Promise<boolean> => {
        try {
          if (!iframe.contentWindow) {
            return false;
          }

          // Try to trigger hot reload via postMessage first
          iframe.contentWindow.postMessage(
            {
              type: "HOT_RELOAD_REQUEST",
              url: targetUrl,
            },
            "*"
          );

          // Give it a moment to respond
          await new Promise((resolve) => setTimeout(resolve, 500));

          // For now, we'll consider it successful if the iframe still has content
          // In a more sophisticated implementation, we'd wait for a response message
          return iframe.contentWindow && iframe.src !== "about:blank";
        } catch (error) {
          console.warn("Hot reload attempt failed:", error);
          return false;
        }
      }, []);

      // Full iframe reload function
      const performFullIframeReload = useCallback((iframe: HTMLIFrameElement, targetUrl: string) => {
        // Force reload by setting to blank first, then the target URL
        iframe.src = "about:blank";
        setTimeout(() => {
          if (iframe) {
            iframe.src = targetUrl;
          }
        }, 100);

        // Reset the storiesFetched flag when manually reloading
        setTimeout(() => {
          if (iframe?.contentWindow) {
            iframe.contentWindow.postMessage(
              {
                type: "RESET_STORYBOOK_FETCH",
              },
              "*"
            );
          }
        }, 300);
      }, []);

      const reloadPreview = useCallback(() => {
        const effectiveExternalUrl = registryExternalUrl || externalUrl;

        if (iframeRef.current) {
          const urlToReload = effectiveExternalUrl || iframeUrl;
          if (urlToReload) {
            performFullIframeReload(iframeRef.current, urlToReload);
          } else {
            console.warn("No URL available for reload");
          }
        } else {
          console.warn("No iframe ref available for reload");
        }
      }, [registryExternalUrl, externalUrl, iframeUrl, performFullIframeReload]);

      const findMinPortIndex = useCallback(
        (minIndex: number, preview: { port: number }, index: number, array: { port: number }[]) => {
          return preview.port < array[minIndex].port ? index : minIndex;
        },
        []
      );

      useImperativeHandle(
        ref,
        () => ({
          reload: reloadPreview,
        }),
        [reloadPreview]
      );

      // Register with preview registry for floating toolbar communication
      useEffect(() => {
        previewRegistry.register(nodeId, {
          reload: reloadPreview,
          setExternalUrl: setRegistryExternalUrl,
          getActualUrl: () => actualUrl,
        });

        return () => {
          previewRegistry.unregister(nodeId);
        };
      }, [nodeId, reloadPreview, actualUrl]);

      useEffect(() => {
        // If external URL is provided (from prop or registry), use it directly
        const effectiveExternalUrl = registryExternalUrl || externalUrl;
        if (effectiveExternalUrl) {
          setUrl(effectiveExternalUrl);
          setIframeUrl(effectiveExternalUrl);
          setActualUrl(effectiveExternalUrl);
          return;
        }

        if (!activePreview) {
          setUrl("");
          setIframeUrl(undefined);
          return;
        }

        const { baseUrl, ready } = activePreview;
        const nodes = workbenchStore.nodes.get();
        const currentNode = nodes.find((n) => n.id === nodeId);

        // Construct URL based on whether it's a Storybook story or variant
        let targetUrl = baseUrl;
        if (currentNode?.data?.storyId) {
          targetUrl = `${baseUrl}/iframe.html?args=&id=${currentNode.data.storyId}`;
        } else if (variant) {
          // Use only the host URL for variants
          targetUrl = baseUrl;
        }

        setUrl(targetUrl);
        setActualUrl(targetUrl);

        if (ready) {
          setIframeUrl(targetUrl);
          if (iframeRef.current) {
            setLoadError(false);

            // Check if iframe already has content loaded (likely after AI operations)
            const isIframeAlreadyLoaded =
              iframeRef.current.contentWindow &&
              iframeRef.current.src &&
              iframeRef.current.src !== "about:blank" &&
              iframeRef.current.src !== targetUrl;

            if (isIframeAlreadyLoaded) {
              // Try hot reload first to avoid jarring refresh
              attemptHotReload(iframeRef.current, targetUrl).then((success) => {
                if (!success) {
                  // Hot reload failed, perform full reload
                  performFullIframeReload(iframeRef.current!, targetUrl);
                }
              });
            } else {
              // Fresh load or same URL - proceed with normal loading
              const loadTimeout = setTimeout(() => {
                setLoadError(true);
              }, 8000);

              const handleLoad = () => {
                clearTimeout(loadTimeout);
                setLoadError(false);

                // Reset the storiesFetched flag when iframe loads
                setTimeout(() => {
                  if (iframeRef.current?.contentWindow) {
                    iframeRef.current.contentWindow.postMessage(
                      {
                        type: "RESET_STORYBOOK_FETCH",
                      },
                      "*"
                    );
                  }
                }, 200);
              };

              iframeRef.current.addEventListener("load", handleLoad);
              iframeRef.current.src = targetUrl;

              // Reset the storiesFetched flag when iframe is loaded
              setTimeout(() => {
                if (iframeRef.current?.contentWindow) {
                  iframeRef.current.contentWindow.postMessage(
                    {
                      type: "RESET_STORYBOOK_FETCH",
                    },
                    "*"
                  );
                }
              }, 500);

              return () => {
                clearTimeout(loadTimeout);
                iframeRef.current?.removeEventListener("load", handleLoad);
              };
            }
          }
        }
      }, [activePreview, previewIndex, nodeId, externalUrl, registryExternalUrl, variant]);

      const findMinPortIndex = useCallback(
        (minIndex: number, preview: { port: number }, index: number, array: { port: number }[]) => {
          return preview.port < array[minIndex].port ? index : minIndex;
        },
        []
      );

      useEffect(() => {
        if (previews.length > 1 && !hasSelectedPreview.current) {
          const minPortIndex = previews.reduce(findMinPortIndex, 0);

          setActivePreviewIndex(minPortIndex);
        }
      }, [previews]);

      useEffect(() => {
        const handleMessage = async (event: MessageEvent) => {
          if (event.source !== iframeRef.current?.contentWindow) {
            return;
          }

          if (event.data.type === "VITE_BUILD_ERROR") {
            const { message, file } = event.data.error;
            // Filter out ResizeObserver loop errors as they are harmless browser warnings
            if (typeof message.message === "string" && message.message.includes("ResizeObserver loop")) {
              return;
            }
            const alert: ActionAlert = {
              type: "VITE_BUILD_ERROR",
              title: "Preview Error",
              description: message.message,
              content: `${message}\n${file}`,
              source: "preview",
            };
            workbenchStore.actionAlert.set(alert);
          } else if (event.data.type === "FIDDLE_INJECTION_READY") {
            setScriptLoaded(true);
          } else if (event.data.type === "FIDDLE_SCRIPT_INJECTED") {
            if (event.data.success) {
            } else {
              console.error("Failed to inject user script:", event.data.error);
            }
          } else if (event.data.type === "ELEMENT_SELECTED") {
            const files = workbenchStore.files.get();

            if (!files || Object.keys(files).length === 0) {
              console.error("No files found in store");
              return;
            }

            try {
              // Get the DOM element from the iframe if available
              const iframeElement = iframeRef.current;
              let domElement: Element | null = null;

              if (iframeElement && event.data.element.elementId) {
                const iframeDoc = iframeElement.contentDocument || iframeElement.contentWindow?.document;
                if (iframeDoc) {
                  domElement = iframeDoc.querySelector(`[data-config-id="${event.data.element.configId}"]`);
                }
              }

              let componentFilePath: string;
              let styleFilePaths: string[] = [];
              let detectionInfo: any = null;

              if (domElement) {
                // Try the new component detection system
                const detectionResult = await componentDetectionService.detectComponent(domElement, files);

                if (detectionResult) {
                  componentFilePath = detectionResult.componentFilePath;
                  styleFilePaths = detectionResult.relatedFiles.filter((path) =>
                    /\.(css|scss|less|sass|styl)$/.test(path)
                  );
                  detectionInfo = {
                    componentName: detectionResult.componentName,
                    confidence: detectionResult.confidence,
                    method: detectionResult.method,
                    reasoning: detectionResult.reasoning,
                    relatedFiles: detectionResult.relatedFiles,
                  };
                } else {
                  // Fallback to old method if new detection fails
                  console.warn("⚠️ Component detection failed, using fallback method");
                  componentFilePath = fallbackComponentDetection(files);
                  styleFilePaths = Object.keys(files).filter((path) => /\.(css|scss|less|sass|styl)$/.test(path));
                }
              } else {
                // No DOM element available, use fallback
                console.warn("⚠️ No DOM element available, using fallback method");
                componentFilePath = fallbackComponentDetection(files);
                styleFilePaths = Object.keys(files).filter((path) => /\.(css|scss|less|sass|styl)$/.test(path));
              }

              if (!componentFilePath) {
                console.error("❌ Could not identify component file");
                return;
              }

              const elementData = {
                jsx: event.data.element.jsx,
                styles: event.data.element.styles,
                styleFilePaths,
                position: event.data.element.position,
                nodeId: event.data.element.nodeId,
                configId: event.data.element.configId,
                elementId: event.data.element.elementId,
                detectionInfo, // Add detection metadata for debugging/AI context
              };

              selectedElementStore.setElement(elementData);
            } catch (error) {
              console.error("❌ Error in component detection:", error);

              // Emergency fallback
              const componentFilePath = fallbackComponentDetection(files);
              const styleFilePaths = Object.keys(files).filter((path) => /\.(css|scss|less|sass|styl)$/.test(path));

              if (componentFilePath) {
                const elementData = {
                  jsx: event.data.element.jsx,
                  styles: event.data.element.styles,
                  styleFilePaths,
                  position: event.data.element.position,
                  nodeId: event.data.element.nodeId,
                  configId: event.data.element.configId,
                  elementId: event.data.element.elementId,
                  detectionInfo: { method: "emergency-fallback", confidence: 0.1 },
                };
                selectedElementStore.setElement(elementData);
              }
            }

            // Select the corresponding PreviewShape
            if (globalEditor && event.data.element.nodeId === nodeId) {
              // Find the shape with matching nodeId
              const shapes = globalEditor.getCurrentPageShapes();
              const matchingShape = shapes.find(
                (shape: any) => shape.type === "preview" && shape.props.nodeId === event.data.element.nodeId
              );
              if (matchingShape) {
                globalEditor.setSelectedShapes([matchingShape.id]);
              }
            }
          } else if (event.data.type === "ANIMATION_ELEMENT_SELECTED") {
            const { configId, position, nodeId } = event.data.element;

            selectedElementStore.setElement({
              jsx: "",
              styles: [],
              styleFilePaths: [],
              position,
              nodeId,
              configId,
            });
          }
        };

        window.addEventListener("message", handleMessage);

        return () => window.removeEventListener("message", handleMessage);
      }, [nodeId]);

      useEffect(() => {
        if (!iframeRef.current?.contentWindow || !scriptLoaded) {
          return;
        }

        iframeRef.current.contentWindow.postMessage(
          {
            type: "SELECTION_MODE_CHANGE",
            enabled: isSelectionMode,
            nodeId,
            selectionType,
          },
          "*"
        );
      }, [isSelectionMode, selectionType, scriptLoaded, nodeId]);

      useEffect(() => {
        if (!selectedElement && iframeRef.current?.contentWindow && scriptLoaded) {
          iframeRef.current.contentWindow.postMessage(
            {
              type: "CLEAR_SELECTION",
            },
            "*"
          );
        }
      }, [selectedElement, scriptLoaded]);

      useEffect(() => {
        if (!isSelectionMode && iframeRef.current?.contentWindow && scriptLoaded) {
          iframeRef.current.contentWindow.postMessage(
            {
              type: "CLEAR_SELECTION",
            },
            "*"
          );
        }
      }, [isSelectionMode, scriptLoaded]);

      useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
          if (event.source !== iframeRef.current?.contentWindow) {
            return;
          }

          if (event.data.type === "HOVER_ELEMENT" && onHover) {
            onHover(nodeId, event.data.data);
          }
        };

        window.addEventListener("message", handleMessage);

        return () => window.removeEventListener("message", handleMessage);
      }, [nodeId, onHover]);

      return (
        <div className={`w-full h-full flex flex-col ${isSelected ? "ring-2 ring-blue-500" : ""}`}>
          <div style={{ width: viewportDimensions.width, height: viewportDimensions.height }} className="flex-1">
            {loadError ? (
              <div
                className="w-full h-full flex items-center justify-center text-fiddle-elements-textPrimary"
                style={{ backgroundColor: "var(--fiddle-elements-bg-depth-2)" }}
              >
                <div className="text-center p-4">
                  <p className="text-red-500 mb-2">Preview failed to load</p>
                  <p className="text-sm">Please try refreshing the page</p>
                  <button
                    onClick={() => {
                      reloadPreview();
                    }}
                    className="mt-2 px-3 py-1 rounded text-sm"
                    style={{
                      backgroundColor: "var(--fiddle-elements-button-primary-background)",
                      color: "var(--fiddle-elements-button-primary-text)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "var(--fiddle-elements-button-primary-backgroundHover)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "var(--fiddle-elements-button-primary-background)";
                    }}
                  >
                    Retry
                  </button>
                </div>
              </div>
            ) : (
              <iframe
                ref={iframeRef}
                className="border-none w-full h-full"
                src={iframeUrl}
                sandbox="allow-scripts allow-same-origin"
                referrerPolicy="no-referrer"
                data-node-id={nodeId}
              />
            )}
          </div>
        </div>
      );
    }
  )
);

/**
 * Fallback component detection method (old approach)
 * Used when the new detection system fails
 */
function fallbackComponentDetection(files: Record<string, any>): string {
  // First, try to find component files
  let componentFilePath = Object.keys(files).find((path) => /\.(tsx|jsx|vue|svelte|astro)$/.test(path));

  // If no component files found, look for HTML files
  if (!componentFilePath) {
    componentFilePath = Object.keys(files).find((path) => /\.html$/.test(path));
  }

  return componentFilePath || "";
}
