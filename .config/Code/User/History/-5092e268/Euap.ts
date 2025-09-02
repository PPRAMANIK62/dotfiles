import type { Editor } from "tldraw";
import { selectedElementStore, selectionModeStore } from "~/lib/stores/selection";
import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("CanvasEvents");

export interface CanvasEventHandlers {
  onSelectionChange?: (selectedShapes: any[]) => void;
  onNodeSelect?: (nodeId: string | null) => void;
}

/**
 * Setup canvas event handlers
 */
export function setupCanvasEventHandlers(
  editor: Editor,
  handlers: CanvasEventHandlers
): () => void {
  const { onSelectionChange, onNodeSelect } = handlers;

  // Handle selection changes
  const handleSelectionChange = () => {
    try {
      const selectedShapes = editor.getSelectedShapes();

      // Update selection store
      if (selectedShapes.length > 0) {
        const shape = selectedShapes[0];
        // Convert TLShape to SelectedElement format
        const selectedElement = {
          jsx: "",
          styles: [],
          styleFilePaths: [],
          position: {
            x: shape.x,
            y: shape.y,
            width: 100, // Default width
            height: 100 // Default height
          }
        };
        selectedElementStore.setElement(selectedElement);

        // Handle node selection for preview shapes
        if (shape.type === "preview" && (shape.props as any)?.nodeId && onNodeSelect) {
          onNodeSelect((shape.props as any).nodeId);
        }
      } else {
        selectedElementStore.setElement(null);
        if (onNodeSelect) {
          onNodeSelect(null);
        }
      }

      // Call external handler
      if (onSelectionChange) {
        onSelectionChange(selectedShapes);
      }

      logger.debug("Selection changed", {
        count: selectedShapes.length,
        types: selectedShapes.map(s => s.type)
      });
    } catch (error) {
      logger.error("Error handling selection change", error);
    }
  };

  // Handle shape changes (for persistence)
  const handleShapeChange = () => {
    try {
      // Auto-save project data could be triggered here
      logger.debug("Canvas shapes changed");
    } catch (error) {
      logger.error("Error handling shape change", error);
    }
  };

  // Setup event listeners using a polling approach for selection changes
  let lastSelectionCount = 0;
  const checkSelectionChanges = () => {
    const currentSelection = editor.getSelectedShapes();
    if (currentSelection.length !== lastSelectionCount) {
      lastSelectionCount = currentSelection.length;
      handleSelectionChange();
    }
  };

  // Poll for selection changes
  const selectionInterval = setInterval(checkSelectionChanges, 100);

  // Listen for general changes
  editor.on('change', handleShapeChange);

  // Return cleanup function
  return () => {
    clearInterval(selectionInterval);
    // Note: Tldraw event cleanup is handled automatically
    // when the editor is destroyed
  };
}

/**
 * Handle canvas keyboard shortcuts
 */
export function setupCanvasKeyboardShortcuts(editor: Editor): () => void {
  const handleKeyDown = (event: KeyboardEvent) => {
    try {
      // Handle custom keyboard shortcuts
      if (event.metaKey || event.ctrlKey) {
        switch (event.key) {
          case 's':
            event.preventDefault();
            // Save project
            logger.debug("Save shortcut triggered");
            break;
          case 'z':
            if (event.shiftKey) {
              event.preventDefault();
              editor.redo();
            } else {
              event.preventDefault();
              editor.undo();
            }
            break;
          case 'a':
            event.preventDefault();
            editor.selectAll();
            break;
        }
      }

      // Handle selection mode changes
      if (event.key === 'Escape') {
        selectionModeStore.setSelectionMode(null);
        selectedElementStore.setElement(null);
      }
    } catch (error) {
      logger.error("Error handling keyboard shortcut", error);
    }
  };

  // Add event listener
  document.addEventListener('keydown', handleKeyDown);

  // Return cleanup function
  return () => {
    document.removeEventListener('keydown', handleKeyDown);
  };
}

/**
 * Handle canvas mouse events
 */
export function setupCanvasMouseEvents(
  editor: Editor,
  setPromptPosition: (position: { x: number; y: number } | null) => void
): () => void {
  const handleDoubleClick = (event: MouseEvent) => {
    try {
      // Get canvas coordinates
      const canvasRect = editor.getContainer().getBoundingClientRect();
      const x = event.clientX - canvasRect.left;
      const y = event.clientY - canvasRect.top;

      // Convert to world coordinates
      const worldPoint = editor.screenToPage({ x, y });

      // Show prompt at clicked position
      setPromptPosition({ x: worldPoint.x, y: worldPoint.y });

      logger.debug("Canvas double-clicked", { x: worldPoint.x, y: worldPoint.y });
    } catch (error) {
      logger.error("Error handling canvas double-click", error);
    }
  };

  // Add event listener to canvas container
  const container = editor.getContainer();
  container.addEventListener('dblclick', handleDoubleClick);

  // Return cleanup function
  return () => {
    container.removeEventListener('dblclick', handleDoubleClick);
  };
}
