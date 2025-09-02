import type { TLComponents, TLUiAssetUrlOverrides, TLUiOverrides } from "tldraw";

import { useStore } from "@nanostores/react";
import { useCallback, useEffect, useState } from "react";
import {
  DefaultQuickActions,
  DefaultQuickActionsContent,
  DefaultStylePanel,
  DefaultStylePanelContent,
  OverflowingToolbar,
  TldrawUiButton,
  TldrawUiMenuItem,
  useEditor,
  useIsToolSelected,
  useRelevantStyles,
  useTools,
} from "tldraw";

import { ChatDescription } from "~/lib/persistence/ChatDescription.client";
import { chatStore } from "~/lib/stores/chat";
import { previewRegistry } from "~/lib/stores/previewRegistry";
import { workbenchStore } from "~/lib/stores/workbench";
import { PreviewToolbar } from "./PreviewToolbar";

export const customUiOverrides: TLUiOverrides = {
  tools(editor, tools) {
    tools["spot-edit"] = {
      id: "spot-edit",
      icon: "crosshair",
      label: "Spot Edit",
      onSelect: () => {
        editor.setCurrentTool("spot-edit");
      },
    };

    tools.custRect = {
      id: "custRect",
      icon: "bounding-box",
      label: "Custom Rectangle",
      kbd: "f",
      onSelect: () => {
        editor.setCurrentTool("custRect");
      },
    };

    return tools;
  },
  actions(editor, actions) {
    // Override duplicate action to prevent it when editing text
    const originalDuplicate = actions.duplicate;
    if (originalDuplicate) {
      actions.duplicate = {
        ...originalDuplicate,
        onSelect: (source: any) => {
          // Don't duplicate if currently editing a text shape
          if (editor.getEditingShapeId()) {
            return;
          }
          // Call original duplicate action
          originalDuplicate.onSelect(source);
        },
      };
    }

    return actions;
  },
};

// Component for floating preview toolbar
function FloatingPreviewToolbar() {
  const editor = useEditor();
  const [selectedPreviewShape, setSelectedPreviewShape] = useState<any>(null);
  const [currentUrl, setCurrentUrl] = useState("");
  const [externalUrl, _setExternalUrl] = useState<string | undefined>();
  const previews = useStore(workbenchStore.previews);
  const activePreview = previews[0];

  // Track selected shapes
  useEffect(() => {
    const handleSelectionChange = () => {
      const selectedShapes = editor.getSelectedShapes();
      const previewShape = selectedShapes.find((shape) => shape.type === "preview");

      if (previewShape) {
        setSelectedPreviewShape(previewShape);

        // Get the actual URL from the registry
        const nodeId = (previewShape.props as any).nodeId || previewShape.id;
        const actualUrl = previewRegistry.getActualUrl(nodeId);

        if (actualUrl) {
          setCurrentUrl(actualUrl);
        } else if (activePreview) {
          const { baseUrl } = activePreview;
          setCurrentUrl(baseUrl);
        }
      } else {
        setSelectedPreviewShape(null);
      }
    };

    editor.on("change", handleSelectionChange);
    handleSelectionChange(); // Initial check

    return () => {
      editor.off("change", handleSelectionChange);
    };
  }, [editor, activePreview, externalUrl, selectedPreviewShape]);

  const handleReload = useCallback(() => {
    if (selectedPreviewShape) {
      const nodeId = (selectedPreviewShape.props as any).nodeId || selectedPreviewShape.id;
      previewRegistry.reload(nodeId, true); // Force reload for manual refresh
    }
  }, [selectedPreviewShape]);

  const handleUrlChange = useCallback(
    (newUrl: string) => {
      if (selectedPreviewShape) {
        const nodeId = (selectedPreviewShape.props as any).nodeId || selectedPreviewShape.id;
        previewRegistry.setExternalUrl(nodeId, newUrl);
        setCurrentUrl(newUrl);
      }
    },
    [selectedPreviewShape]
  );

  if (!selectedPreviewShape) return null;

  return (
    <PreviewToolbar
      selectedPreviewShape={selectedPreviewShape}
      onReload={handleReload}
      onUrlChange={handleUrlChange}
      currentUrl={currentUrl}
    />
  );
}

export const components: TLComponents = {
  Toolbar: (props) => {
    const tools = useTools();
    const isSpotEditSelected = useIsToolSelected(tools["spot-edit"]);
    const isSelectionSelected = useIsToolSelected(tools.select);
    const isHandSelected = useIsToolSelected(tools.hand);
    const isCustRectSelected = useIsToolSelected(tools.custRect);
    const isRectSelected = useIsToolSelected(tools.rectangle);
    const isCircleSelected = useIsToolSelected(tools.ellipse);
    const isTextSelected = useIsToolSelected(tools.text);

    return (
      <OverflowingToolbar {...props}>
        <TldrawUiMenuItem {...tools.select} isSelected={isSelectionSelected} />
        <TldrawUiMenuItem {...tools["spot-edit"]} isSelected={isSpotEditSelected} />
        <TldrawUiMenuItem {...tools.hand} isSelected={isHandSelected} />
        <TldrawUiMenuItem {...tools.custRect} isSelected={isCustRectSelected} />
        <TldrawUiMenuItem {...tools.ellipse} isSelected={isCircleSelected} />
        <TldrawUiMenuItem {...tools.rectangle} isSelected={isRectSelected} />
        <TldrawUiMenuItem {...tools.text} isSelected={isTextSelected} />
        <TldrawUiMenuItem {...tools.arrow} isSelected={isHandSelected} />
        <TldrawUiMenuItem {...tools.asset} isSelected={isHandSelected} />
        <TldrawUiMenuItem {...tools.eraser} isSelected={isHandSelected} />
        <TldrawUiMenuItem {...tools.draw} isSelected={isHandSelected} />
        <TldrawUiMenuItem {...tools.oval} isSelected={isHandSelected} />
      </OverflowingToolbar>
    );
  },
  InFrontOfTheCanvas: () => {
    return <FloatingPreviewToolbar />;
  },
  PageMenu: null,
  QuickActions: (props) => {
    const chat = useStore(chatStore);

    if (!chat.started) {
      return null;
    }

    return (
      <DefaultQuickActions {...props}>
        <TldrawUiButton type="primary">
          <div className="flex items-center gap-2 p-2">
            <a
              href="/"
              className="text-2xl font-semibold text-accent flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <div className="i-ph:caret-left text-xl" />
              <span className="text-sm font-normal text-fiddle-elements-textPrimary whitespace-nowrap overflow-hidden text-ellipsis">
                <ChatDescription />
              </span>
            </a>
          </div>
        </TldrawUiButton>
        <DefaultQuickActionsContent />
      </DefaultQuickActions>
    );
  },
  StylePanel: (props) => {
    const editor = useEditor();
    const selectionRotatedPageBounds = editor.getSelectionRotatedPageBounds();

    if (!selectionRotatedPageBounds) {
      return null;
    }

    const styles = useRelevantStyles();

    return (
      <DefaultStylePanel {...props}>
        <DefaultStylePanelContent styles={styles} />
      </DefaultStylePanel>
    );
  },
};

export const customAssetUrls: TLUiAssetUrlOverrides = {
  icons: {
    crosshair: "/crosshair.svg",
    "bounding-box": "/BoundingBox.svg",
  },
};
