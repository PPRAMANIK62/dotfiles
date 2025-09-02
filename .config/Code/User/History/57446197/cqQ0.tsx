import { useStore } from "@nanostores/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Pane } from "tweakpane";
import { PanelHeader } from "~/components/ui/PanelHeader";
import { selectedElementStore } from "~/lib/stores/selection";
import { addOrUpdateEditorConfig, getEditorConfig } from "~/lib/supabase/projectService";
import { flattenConfigToParams } from "~/utils/configTransforms";

// Helper function to get config key with proper typing
function getConfigKey(element: any): string | null {
  const key = element?.configId || element?.elementId;
  return key || null;
}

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
    if (!selectedElement?.nodeId || (!selectedElement?.configId && !selectedElement?.elementId)) {
      return;
    }

    const configKey = getConfigKey(selectedElement);
    if (!configKey) return;

    const nodeId = selectedElement.nodeId as string;
    const currentConfig = await getEditorConfig(nodeId, configKey);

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

<<<<<<< Updated upstream
    const iframe = document.querySelector(`iframe[data-node-id="${selectedElement.nodeId}"]`) as HTMLIFrameElement;
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage(
        {
          type: 'UPDATE_ANIMATION',
          payload: {
            configId: selectedElement.configId,
            elementId: selectedElement.elementId,
            params: paramsRef.current,
=======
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
>>>>>>> Stashed changes
          },
          "*"
        );
      }
    }

    if (updated) {
      try {
        await addOrUpdateEditorConfig(selectedElement.nodeId, configKey as string, currentConfig);
      } catch (error) {
        console.error("Error auto-saving changes:", error);
        toast.error("Failed to save changes");
      }
    }
  };

  useEffect(() => {
    const configKey = getConfigKey(selectedElement);
    if (!configKey || !selectedElement?.nodeId || !containerRef.current) {
      cleanup();
      return;
    }

    let mounted = true;

    const initializePane = async (key: string) => {
      cleanup();
      setIsLoading(true);
      setError(null);

      try {
<<<<<<< Updated upstream
        const config = await getEditorConfig(selectedElement.nodeId!, key);
=======
        const nodeId = selectedElement.nodeId as string;
        const configId = selectedElement.configId as string;
        const config = await getEditorConfig(nodeId, configId);
>>>>>>> Stashed changes

        if (!config || !mounted || !containerRef.current) {
          return;
        }

        const pane = new Pane({
          container: containerRef.current,
          title: "Animation Controls",
        });

        paneRef.current = pane;
        paramsRef.current = flattenConfigToParams(config);

<<<<<<< Updated upstream
        Object.entries(config.config).forEach(([folder, controls]) => {
          const folderPane = (pane as any).addFolder({ title: folder });
          Object.entries(controls as any).forEach(([name, control]: [string, any]) => {
=======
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
>>>>>>> Stashed changes
            folderPane
              .addBinding(paramsRef.current, name, {
                min: (control as any).min,
                max: (control as any).max,
                step: (control as any).step,
                label: name,
                options: (control as any).options,
              })
<<<<<<< Updated upstream
              .on('change', (ev: any) => {
=======
              .on("change", (ev: any) => {
>>>>>>> Stashed changes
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

    initializePane(configKey);

    return () => {
      mounted = false;
      cleanup();
    };
  }, [selectedElement?.configId, selectedElement?.elementId, selectedElement?.nodeId]);

  if (!selectedElement?.configId && !selectedElement?.elementId) {
    return null;
  }

  return (
    <div className="h-full flex flex-col shadow-sm overflow-hidden">
      <PanelHeader>
        <span>Animation Controls</span>
      </PanelHeader>
      <div className="flex-1 overflow-auto">
        <div ref={containerRef}>
          {(selectedElement?.configId || selectedElement?.elementId) && (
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
