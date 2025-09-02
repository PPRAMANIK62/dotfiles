import { useStore } from "@nanostores/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Pane } from "tweakpane";
import { PanelHeader } from "~/components/ui/PanelHeader";
import { selectedElementStore } from "~/lib/stores/selection";
import { addOrUpdateEditorConfig, getEditorConfig } from "~/lib/supabase/projectService";
import { flattenConfigToParams } from "~/utils/configTransforms";

export function AnimationPanel() {
  const containerRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<Pane | null>(null);
  const paramsRef = useRef<Record<string, any>>({});
  const selectedElement = useStore(selectedElementStore.element);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanup = () => {
    if (paneRef.current) {
      paneRef.current.dispose();
      paneRef.current = null;
    }
  };

  const handleControlChange = async (name: string, value: any) => {
    if (!selectedElement?.nodeId || !selectedElement?.configId) {
      return;
    }

    const nodeId = selectedElement.nodeId as string;
    const configId = selectedElement.configId as string;
    const currentConfig = await getEditorConfig(nodeId, configId);

    let updated = false;
    if (currentConfig?.config) {
      for (const [_folder, controls] of Object.entries(currentConfig.config as Record<string, any>)) {
        for (const [controlName, control] of Object.entries(controls as Record<string, any>)) {
          if (controlName === name) {
            (control as any).value = value;
            updated = true;
            break;
          }
        }
      }
    }

    // Update the live params so the iframe receives the latest values
    paramsRef.current[name] = value;

    // Broadcast the update to all iframes so animations update across pages
    const iframes = Array.from(document.querySelectorAll("iframe")) as HTMLIFrameElement[];
    for (const iframe of iframes) {
      if (iframe?.contentWindow) {
        iframe.contentWindow.postMessage(
          {
            type: "UPDATE_ANIMATION",
            payload: {
              configId: selectedElement.configId,
              params: paramsRef.current,
            },
          },
          "*"
        );
      }
    }

    if (updated) {
      try {
        await addOrUpdateEditorConfig(selectedElement.nodeId, selectedElement.configId, currentConfig.config);
      } catch (error) {
        console.error("Error auto-saving changes:", error);
        toast.error("Failed to save changes");
      }
    }
  };

  useEffect(() => {
    if (!selectedElement?.configId || !selectedElement?.nodeId || !containerRef.current) {
      cleanup();
      return;
    }

    let mounted = true;

    const initializePane = async () => {
      cleanup();
      setIsLoading(true);
      setError(null);

      try {
        const nodeId = selectedElement.nodeId as string;
        const configId = selectedElement.configId as string;
        const config = await getEditorConfig(nodeId, configId);

        if (!config || !mounted || !containerRef.current) {
          return;
        }

        const pane = new Pane({
          container: containerRef.current,
          title: "Animation Controls",
        });

        paneRef.current = pane;
        paramsRef.current = flattenConfigToParams(config);

        // Send initial update so animations trigger even when a saved config exists
        const iframes = Array.from(document.querySelectorAll("iframe")) as HTMLIFrameElement[];
        for (const iframe of iframes) {
          iframe.contentWindow?.postMessage(
            {
              type: "UPDATE_ANIMATION",
              payload: {
                configId: selectedElement.configId,
                params: paramsRef.current,
              },
            },
            "*"
          );
        }

        Object.entries(config.config as Record<string, any>).forEach(([folder, controls]) => {
          // Tweakpane addFolder exists at runtime; TS types can be loose here
          const folderPane: any = (pane as any).addFolder({ title: folder });
          Object.entries(controls as Record<string, any>).forEach(([name, control]) => {
            folderPane
              .addBinding(paramsRef.current, name, {
                min: (control as any).min,
                max: (control as any).max,
                step: (control as any).step,
                label: name,
                options: (control as any).options,
              })
              .on("change", (ev: any) => {
                if (mounted) {
                  handleControlChange(name, ev.value);
                }
              });
          });
        });

        if (!mounted) {
          pane.dispose();
          paneRef.current = null;
        }
      } catch (error) {
        console.error("Error initializing controls:", error);
        setError("Failed to initialize controls");
      } finally {
        if (mounted) {
          setIsLoading(false);
          setError(null);
        }
      }
    };

    initializePane();

    return () => {
      mounted = false;
      cleanup();
    };
  }, [selectedElement?.configId, selectedElement?.nodeId]);

  if (!selectedElement?.configId) {
    return null;
  }

  return (
    <div className="h-full flex flex-col shadow-sm overflow-hidden">
      <PanelHeader>
        <span>Animation Controls</span>
      </PanelHeader>
      <div className="flex-1 overflow-auto">
        <div ref={containerRef}>
          {selectedElement?.configId && (
            <div className="text-sm">
              {isLoading && <div className="text-xs text-gray-500">Loading configuration...</div>}
              {error && <div className="text-xs text-red-500">{error}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
