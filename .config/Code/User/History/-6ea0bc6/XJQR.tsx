import type { Editor, IndexKey, TLParentId } from "tldraw";

import { useStore } from "@nanostores/react";
import { useEffect, useRef, useState } from "react";
import { createShapeId, DefaultColorThemePalette, DefaultDashStyle, DefaultFontStyle, Tldraw, toRichText } from "tldraw";
import "tldraw/tldraw.css";

import { selectedElementStore, selectionModeStore } from "~/lib/stores/selection";
import { workbenchStore } from "~/lib/stores/workbench";
import { getProjectIdFromUrl } from "~/utils/projectUtils";
import type { BaseEnvironment } from "~/lib/environments";
import { environmentFactory } from "~/lib/environments";
import { createScopedLogger } from "~/utils/logger";

import { customShapeUtils } from "./shapes";
import { customTools } from "./tools";
import { components, customAssetUrls, customUiOverrides } from "./ui/customizations";
import { setGlobalEditor } from "./ui/Preview";
import { loadProjectData, saveProjectData } from "./utils/persistence";
import { OverlayPrompt } from "./OverlayPrompt";
import { onMount } from "nanostores";

const logger = createScopedLogger("TldrawCanvas");

type TldrawCanvasProps = {
  onMount?: (editor: Editor) => void;
  onSelectionChange?: (selectedShapes: any[]) => void;
  isDemo?: boolean;
  onNodeSelect?: (nodeId: string | null) => void;
  _sendMessage?: (message: string) => void;
  _isStreaming?: boolean;
  initialDimensions?: { width: number; height: number } | null;
  projectData?: any;
  onDataChange?: (data: any) => void;
};

DefaultColorThemePalette.darkMode.grey.solid = '#000000';
DefaultDashStyle.setDefaultValue('solid');
DefaultFontStyle.setDefaultValue('mono');

export function TldrawCanvas({
  onMount,
  onSelectionChange,
  onNodeSelect,
  _sendMessage: __sendMessage,
  _isStreaming: __isStreaming,
  projectData,
  initialDimensions,
  onDataChange,
}: TldrawCanvasProps) {
  const selectionMode = useStore(selectionModeStore.selectionType);
  const selectedElement = useStore(selectedElementStore.element);

  const [_promptPosition, setPromptPosition] = useState<{ x: number; y: number } | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [overlayPrompt, setOverlayPrompt] = useState<{
    x: number;
    y: number;
    type: 'spot_edit' | 'animate';
    nodeId: string;
    configId?: string;
    elementId?: string;
  } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Handle keyboard events for creating prompt shapes
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!editor) return;

      // Only handle '/' key when not in an input field AND not editing a text shape
      if (event.key === '/'
        && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
        && !editor.getEditingShapeId()) {
        event.preventDefault();

        const selectedShapes = editor.getSelectedShapes();
        if (selectedShapes.length === 0) return;

        // Remove any existing prompt shapes first
        const existingPromptShapes = editor.getCurrentPageShapes().filter((shape: any) => shape.type === "prompt");
        existingPromptShapes.forEach((shape: any) => {
          editor.deleteShape(shape.id);
        });

        // Calculate position near selected shapes (similar to makeReal.ts logic)
        const bounds = editor.getSelectionPageBounds();
        if (!bounds) return;

        const maxX = bounds.x + bounds.w;
        const midY = bounds.y + bounds.h / 2;

        // Create prompt shape
        const promptShapeId = createShapeId('prompt-shape');
        editor.createShape({
          id: promptShapeId,
          typeName: "shape" as const,
          type: "prompt",
          x: maxX + 60, // to the right of the selection
          y: midY - 24, // center vertically (48/2)
          rotation: 0,
          index: "a1" as any,
          parentId: "page:page" as any,
          isLocked: false,
          opacity: 1,
          meta: {},
          props: {
            w: 320,
            h: 48,
            nodeId: "",
            configId: "",
            isStreaming: false,
          },
        });
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [editor]);

  // track project changes to reset canvas when switching projects
  useEffect(() => {
    const projectId = getProjectIdFromUrl();

    if (projectId !== currentProjectId) {
      setCurrentProjectId(projectId);

      // clear the editor when project changes to force a reset
      if (editor && projectId !== currentProjectId) {
        editor.store.clear();
      }
    }
  }, [currentProjectId, editor]);

  // function to update prompt position based on current selection
  const updatePromptPosition = () => {
    if (!selectionMode) {
      setPromptPosition(null);
      return;
    }

    // prioritize preview element selection over tldraw shape selection
    if (selectedElement) {
      // use position from preview element selection
      const position = {
        x: selectedElement.position.x + selectedElement.position.width / 3,
        y: selectedElement.position.y + 120,
      };
      setPromptPosition(position);
      return;
    }
    if (editor) {
      const selectedShapes = editor.getSelectedShapes();
      if (selectedShapes.length === 0) {
        setPromptPosition(null);
        return;
      }

      const shape = selectedShapes[0];
      const bounds = editor.getShapePageBounds(shape);

      if (bounds) {
        const position = {
          x: bounds.x + bounds.w / 2,
          y: bounds.y + 120,
        };
        setPromptPosition(position);
      }
    }
  };

  // effect to handle prompt positioning when selection mode or element changes
  useEffect(() => {
    updatePromptPosition();
    if ((selectionMode === "animate" || selectionMode === "spot_edit") && selectedElement && canvasRef.current && editor) {
      // Check if we have a selected PreviewShape
      const selectedShapes = editor.getSelectedShapes();
      const selectedPreviewShape = selectedShapes.find(shape => shape.type === "preview");

      let overlayX, overlayY;

      if (selectedPreviewShape) {
        // Use PreviewShape coordinates (TLDraw page coordinates)
        const shapeX = selectedPreviewShape.x + (selectedPreviewShape.props as any).w / 2;
        const shapeY = selectedPreviewShape.y + (selectedPreviewShape.props as any).h;
        const screenPoint = editor.pageToScreen({ x: shapeX, y: shapeY });

        overlayX = screenPoint.x - 160; // Center the prompt box
        overlayY = screenPoint.y - 60; // Position above the shape
      } else {
        // Use iframe element coordinates (need to convert properly)
        const pageX = selectedElement.position.x + selectedElement.position.width / 2;
        const pageY = selectedElement.position.y + selectedElement.position.height;
        const screenPoint = editor.pageToScreen({ x: pageX, y: pageY });

        overlayX = screenPoint.x;
        overlayY = screenPoint.y + 30;
      }

      setOverlayPrompt({
        x: overlayX,
        y: overlayY,
        type: selectionMode,
        nodeId: selectedElement.nodeId || "unknown",
        configId: selectedElement.configId || "unknown",
        elementId: selectedElement.elementId || "unknown",
      });
    } else {
      setOverlayPrompt(null);
    }
  }, [selectionMode, selectedElement, editor]);

  const handleMount = (editor: Editor) => {
    setEditor(editor);
    setGlobalEditor(editor);

    editor.user.updateUserPreferences({
      colorScheme: "dark",
    });

    // load initial project data if provided
    if (projectData) {
      const shapes = loadProjectData(projectData);

      if (shapes.length > 0) {
        editor.createShapes(shapes);
      }
    }

    // create preview shapes using environment system
    const createPreviewShapes = async () => {
      const projectId = getProjectIdFromUrl();
      if (!projectId) {
        logger.warn("No project ID found, skipping preview shape creation");
        return;
      }

      try {
        const files = workbenchStore.files.get();
        const previews = workbenchStore.previews.get();
        const workbenchNodes = workbenchStore.nodes.get();

        // Get environment for this project
        const fileStructure = workbenchStore.convertFileMapToFileStructure(files);
        const environment = await environmentFactory.getEnvironment(projectId, fileStructure);

        logger.debug("Creating preview shapes with environment", {
          projectId,
          environmentType: environment.type,
          previewCount: previews.length,
          nodeCount: workbenchNodes?.length || 0
        });

        // Environment-aware preview shape creation
        if (environment.supportsStories() && workbenchNodes && workbenchNodes.length > 0) {
          // Storybook environment - create shapes from workbench nodes (stories)
          await createStorybookPreviewShapes(workbenchNodes, previews, environment);
        } else if (environment.supportsVariants()) {
          // Variant environment - create shapes from variant previews
          await createVariantPreviewShapes(previews, environment);
        } else {
          // Default environment - create single preview shape
          await createSinglePreviewShape(previews, environment);
        }
      } catch (error) {
        logger.error("Failed to create preview shapes with environment", error);
        // Fallback to basic preview shape creation
        createFallbackPreviewShape();
      }
    };

    // Create preview shapes for Storybook stories
    const createStorybookPreviewShapes = async (workbenchNodes: any[], previews: any[], environment: BaseEnvironment) => {
      const existingShapes = editor.getCurrentPageShapes();
      const existingPreviewShapes = existingShapes.filter((shape: any) => shape.type === "preview");

      const existingNodeIdMap: Record<string, boolean> = {};
      existingPreviewShapes.forEach((shape: any) => {
        if (shape.props?.nodeId) {
          existingNodeIdMap[shape.props.nodeId] = true;
        }
      });

      const newWorkbenchShapes = workbenchNodes
        .filter(node => !existingNodeIdMap[node.id])
        .map((node) => {
          const sanitizedProps = {
            w: Math.max(200, Number(initialDimensions?.width) || 1200),
            h: Math.max(150, Number(initialDimensions?.height) || 800),
            variant: String(node.data?.variant || "story"),
            nodeId: String(node.id),
            port: Math.max(1, Number(previews[0]?.port) || 6006),
            url: String(previews[0]?.baseUrl || ""),
          };

          return {
            type: "preview",
            x: Number(node.position?.x) || 100,
            y: Number(node.position?.y) || 100,
            props: sanitizedProps,
          };
        });

      if (newWorkbenchShapes.length > 0) {
        try {
          editor.createShapes(newWorkbenchShapes);
          logger.debug("Created Storybook preview shapes", { count: newWorkbenchShapes.length });
        } catch (error) {
          logger.error("Error creating Storybook preview shapes", error);
        }
      }
    };

    // Create preview shapes for variant environment
    const createVariantPreviewShapes = async (previews: any[], environment: BaseEnvironment) => {
      // Remove any placeholder loading shapes
      const currentShapes = editor.getCurrentPageShapes();
      const placeholderShapes = currentShapes.filter((shape: any) =>
        shape.type === "preview" && shape.props?.variant === "loading"
      );
      if (placeholderShapes.length > 0) {
        editor.deleteShapes(placeholderShapes.map(shape => shape.id));
      }

      // Use environment's preview information instead of manual variant detection
      const variantPreviews = previews.filter((preview: any) => preview.variant);

      if (variantPreviews.length > 0) {
        const variantShapes = editor.getCurrentPageShapes();
        const existingVariantShapes = variantShapes.filter((shape: any) => shape.type === "preview");

        const existingVariantMap: Record<string, boolean> = {};
        existingVariantShapes.forEach((shape: any) => {
          if (shape.props?.variant) {
            existingVariantMap[shape.props.variant] = true;
          }
        });

        const newVariantShapes = variantPreviews
          .filter((preview: any) => !existingVariantMap[`variant${preview.variant}`])
          .map((preview: any, index: number) => {
            const variantName = `variant${preview.variant}`;
            const sanitizedProps = {
              w: Math.max(200, Number(initialDimensions?.width) || 1200),
              h: Math.max(150, Number(initialDimensions?.height) || 800),
              variant: variantName,
              nodeId: `preview-${preview.variant}`,
              port: preview.port,
              url: preview.baseUrl,
            };

            return {
              id: createShapeId(`preview-${preview.variant}`),
              typeName: "shape" as const,
              type: "preview",
              x: 100 + (preview.variant - 1) * 900,
              y: 100,
              rotation: 0,
              index: `a${index + 1}` as IndexKey,
              parentId: "page:page" as TLParentId,
              isLocked: false,
              opacity: 1,
              meta: {},
              props: sanitizedProps,
            };
          });

        if (newVariantShapes.length > 0) {
          try {
            editor.createShapes(newVariantShapes);
            logger.debug("Created variant preview shapes", { count: newVariantShapes.length });
          } catch (error) {
            logger.error("Error creating variant preview shapes", error);
          }
        }
      }
    };

    // Create single preview shape for default environments
    const createSinglePreviewShape = async (previews: any[], environment: BaseEnvironment) => {
      const existingShapes = editor.getCurrentPageShapes();
      const existingPreviewShapes = existingShapes.filter((shape: any) => shape.type === "preview");

      if (existingPreviewShapes.length === 0 && previews.length > 0) {
        // Remove any placeholder loading shapes first
        const placeholderShapes = existingShapes.filter((shape: any) =>
          shape.type === "preview" && shape.props?.variant === "loading"
        );
        if (placeholderShapes.length > 0) {
          editor.deleteShapes(placeholderShapes.map(shape => shape.id));
        }

        const sanitizedProps = {
          w: Math.max(200, Number(initialDimensions?.width) || 800),
          h: Math.max(150, Number(initialDimensions?.height) || 600),
          variant: "app",
          nodeId: "app-preview",
          port: previews[0].port,
          url: previews[0].baseUrl,
        };

        const appPreviewShape = {
          id: createShapeId("app-preview"),
          typeName: "shape" as const,
          type: "preview",
          x: 100,
          y: 100,
          rotation: 0,
          index: "a1" as IndexKey,
          parentId: "page:page" as TLParentId,
          isLocked: false,
          opacity: 1,
          meta: {},
          props: sanitizedProps,
        };

        try {
          editor.createShapes([appPreviewShape]);
          logger.debug("Created single preview shape");
        } catch (error) {
          logger.error("Error creating single preview shape", error);
        }
      }
    };

    // Fallback preview shape creation
    const createFallbackPreviewShape = () => {
        }
        else if (existingPreviewShapes.length === 0) {
          // No variants detected and no existing preview shapes - create a single Next.js app preview shape
          // Remove any placeholder loading shapes first
          const placeholderShapes = editor.getCurrentPageShapes().filter((shape: any) =>
            shape.type === "preview" && shape.props?.variant === "loading"
          );
          if (placeholderShapes.length > 0) {
            editor.deleteShapes(placeholderShapes.map(shape => shape.id));
          }
          const sanitizedProps = {
            w: Math.max(200, Number(initialDimensions?.width) || 800),
            h: Math.max(150, Number(initialDimensions?.height) || 600),
            variant: "nextjs-app",
            nodeId: "nextjs-preview",
            port: Math.max(1, Number(previews[0]?.port) || 6006),
            url: String(previews[0]?.baseUrl || ""),
          };

          const nextjsPreviewShape = {
            id: createShapeId("nextjs-preview"),
            typeName: "shape" as const,
            type: "preview",
            x: 100,
            y: 100,
            rotation: 0,
            index: "a1" as IndexKey,
            parentId: "page:page" as TLParentId,
            isLocked: false,
            opacity: 1,
            meta: {},
            props: sanitizedProps,
          };

          try {
            editor.createShapes([nextjsPreviewShape]);
          }
          catch (error) {
            console.error("Error creating Next.js preview shape:", error);
            console.error("Next.js preview shape data:", nextjsPreviewShape);
          }
        }
      }
    };

    // subscribe to workbench changes to create preview shapes
    const unsubscribeFiles = workbenchStore.files.subscribe(createPreviewShapes);
    const unsubscribePreviews = workbenchStore.previews.subscribe(createPreviewShapes);
    const unsubscribeNodes = workbenchStore.nodes.subscribe(createPreviewShapes);

    // initial creation
    setTimeout(createPreviewShapes, 1000);

    // also trigger preview setup for Next.js apps
    setTimeout(async () => {
      try {
        // Create a placeholder preview shape immediately to show loading state
        const existingShapes = editor.getCurrentPageShapes();
        const existingPreviewShapes = existingShapes.filter((shape: any) => shape.type === "preview");

        if (existingPreviewShapes.length === 0) {
          // Create a placeholder preview shape that will show loading state
          const placeholderShape = {
            id: createShapeId("preview-loading"),
            typeName: "shape" as const,
            type: "preview",
            x: 100,
            y: 100,
            rotation: 0,
            index: "a1" as IndexKey,
            parentId: "page:page" as TLParentId,
            isLocked: false,
            opacity: 1,
            meta: {},
            props: {
              w: Math.max(200, Number(initialDimensions?.width) || 800),
              h: Math.max(150, Number(initialDimensions?.height) || 600),
              variant: "loading",
              nodeId: "preview-loading",
              port: 6006,
              url: "",
            },
          };

          editor.createShapes([placeholderShape]);
        }

        // Setup previews using the new environment-based approach
        const projectId = getProjectIdFromUrl();
        const fileTree = workbenchStore.files.get();

        if (projectId) {
          await workbenchStore.setupPreviewsWithEnvironment(projectId, fileTree);
        } else {
          // Fallback for cases without project ID
          await workbenchStore.setupPreviewsForDetectedVariants();
        }
      }
      catch (error) {
        console.error("Failed to setup previews on mount:", error);
      }
    }, 500);

    // store cleanup functions
    (editor as any)._fiddleCleanup = () => {
      unsubscribeFiles();
      unsubscribePreviews();
      unsubscribeNodes();
    };

    const handleSelectionChange = () => {
      const selectedShapes = editor.getSelectedShapes();
      onSelectionChange?.(selectedShapes);

      // update prompt position when selection changes
      updatePromptPosition();

      // Clean up prompt shapes when selection changes
      const existingPromptShapes = editor.getCurrentPageShapes().filter((shape: any) => shape.type === "prompt");
      if (selectedShapes.length === 0) {
        // Remove prompt shapes when nothing is selected
        existingPromptShapes.forEach((shape: any) => {
          editor.deleteShape(shape.id);
        });
      }

      // handle node selection for compatibility
      if (selectedShapes.length > 0) {
        const shape = selectedShapes[0];

        // for preview shapes, use the nodeId prop, otherwise use the shape ID
        const nodeId
          = shape.type === "preview" && shape.props && "nodeId" in shape.props && shape.props.nodeId
            ? (shape.props.nodeId as string)
            : shape.id;
        onNodeSelect?.(nodeId);
      }
      else {
        onNodeSelect?.(null);
      }
    };

    const handleDataChange = () => {
      if (onDataChange) {
        const shapes = editor.getCurrentPageShapes();
        const projectData = saveProjectData(shapes);
        onDataChange(projectData);
      }
    };

    // Track previous shapes for duplication detection
    let previousShapes = editor.getCurrentPageShapes();

    editor.on("change", () => {
      handleSelectionChange();
      handleDataChange();

      // Check for shape duplication
      const currentShapes = editor.getCurrentPageShapes();
      const newShapes = currentShapes.filter(shape =>
        !previousShapes.some(prevShape => prevShape.id === shape.id)
      );

      if (newShapes.length > 0) {
        // Check if we have multiple shapes of the same type (indicating duplication)
        const shapeTypeCounts = currentShapes.reduce((counts, shape) => {
          counts[shape.type] = (counts[shape.type] || 0) + 1;
          return counts;
        }, {} as Record<string, number>);

        const isDuplication = newShapes.some(newShape => {
          const isNotExcluded = newShape.type !== "prompt"
            && newShape.type !== "animatePrompt"
            && newShape.type !== "spotEditPrompt";

          // If we have multiple shapes of the same type and this is not an excluded type
          const hasMultipleOfSameType = shapeTypeCounts[newShape.type] > 1;

          const isDuplicate = isNotExcluded && hasMultipleOfSameType;

          return isDuplicate;
        });

        if (isDuplication) {
          // Import eventBus dynamically to avoid circular dependencies
          import("~/lib/events/eventBus").then(({ eventBus, eventTypes }) => {
            eventBus.emit(eventTypes.FRAME_DUPLICATED);
          });
        }
      }

      // Update previous shapes for next comparison
      previousShapes = currentShapes;
    });

    // Add triggerCritique function to window for PromptShape to call
    (window as any).triggerCritique = async (promptType: string, question: string) => {
      if (!editor) return;

      // Get selected shapes for screenshot
      const selectedShapes = editor.getSelectedShapes();
      if (selectedShapes.length === 0) return;

      try {
        // Capture screenshot of selected shapes
        const bounds = editor.getSelectionPageBounds();
        if (!bounds) return;

        const maxSize = 800;
        const scale = Math.min(1, maxSize / bounds.width, maxSize / bounds.height);

        const { blob } = await editor.toImage(selectedShapes, {
          scale,
          background: true,
          format: "png",
        });

        if (!blob) return;

        // Convert blob to base64
        const reader = new FileReader();
        reader.onload = async () => {
          const base64Image = reader.result as string;

          // Create text shape for streaming response
          const responseShapeId = createShapeId('critique-response');
          const textShapeProps = {
            color: "white",
            size: "m",
            richText: toRichText('Thinking...')
          };

          editor.createShape({
            id: responseShapeId,
            typeName: "shape" as const,
            type: "text",
            x: bounds.x + bounds.w + 60,
            y: bounds.y,
            rotation: 0,
            index: "a1" as any,
            parentId: "page:page" as any,
            isLocked: false,
            opacity: 1,
            meta: {},
            props: textShapeProps,
          });

          // Call the make-real API with streaming
          const response = await fetch('/api/make-real', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              image: base64Image,
              text: question,
              promptType,
              previousPreviews: [],
              theme: "light",
            }),
          });

          if (response.ok) {
            // Handle JSON response
            const result = await response.json() as any;
            editor.updateShape({
              id: responseShapeId,
              type: "text",
              props: {
                ...textShapeProps,
                w: 200,
                richText: toRichText(result.text || "No response received")
              },
            });
          }

          // Remove the prompt shape
          const promptShapes = editor.getCurrentPageShapes().filter((shape: any) => shape.type === "prompt");
          promptShapes.forEach((shape: any) => {
            editor.deleteShape(shape.id);
          });
        };
        reader.readAsDataURL(blob);
      } catch (error) {
        console.error('Error triggering critique:', error);
      }
    };

    onMount?.(editor);
  };

  return (
    <div ref={canvasRef} className="w-full h-full relative">
      <Tldraw
        shapeUtils={customShapeUtils}
        tools={customTools}
        components={components}
        overrides={customUiOverrides}
        assetUrls={customAssetUrls}
        onMount={handleMount}
        // persistenceKey={currentProjectId ? `fiddle-canvas-v2-${currentProjectId}` : "fiddle-canvas-v2-default"}
        className="w-full h-full"
      />

      {/* Overlay prompt input - positioned absolutely above everything */}
      {overlayPrompt && (
        <OverlayPrompt
          x={overlayPrompt.x}
          y={overlayPrompt.y}
          type={overlayPrompt.type}
          nodeId={overlayPrompt.nodeId}
          configId={overlayPrompt.configId}
          elementId={overlayPrompt.elementId}
          onClose={() => setOverlayPrompt(null)}
        />
      )}
    </div>
  );
}
