import type { IndexKey } from "tldraw";
import { createShapeBase, sanitizeShapeProps } from "../utils/shapeUtils";

// Preview shape creation strategies
export interface PreviewShapeConfig {
  type: 'workbench' | 'variant' | 'nextjs' | 'placeholder';
  data: any;
  position?: { x: number; y: number };
  dimensions?: { width: number; height: number };
}

export function createPreviewShapeFromConfig(
  config: PreviewShapeConfig,
  previews: any[],
  initialDimensions?: { width: number; height: number } | null
): any {
  const basePort = Number(previews[0]?.port) || 6006;
  const baseUrl = String(previews[0]?.baseUrl || "");

  switch (config.type) {
    case 'workbench': {
      const node = config.data;
      const rawProps = {
        w: Number(initialDimensions?.width) || 1200,
        h: Number(initialDimensions?.height) || 800,
        variant: String(node.data?.variant || "variant1"),
        nodeId: String(node.id),
        port: basePort,
        url: baseUrl,
      };
      return {
        type: "preview",
        x: Number(node.position?.x) || 100,
        y: Number(node.position?.y) || 100,
        props: sanitizeShapeProps(rawProps, initialDimensions),
      };
    }
    case 'variant': {
      const { variant, index } = config.data;
      const variantNum = Number.parseInt(variant.replace("variant", ""));
      const rawProps = {
        w: Number(initialDimensions?.width) || 1200,
        h: Number(initialDimensions?.height) || 800,
        variant: String(variant),
        nodeId: String(`preview-${variantNum}`),
        port: basePort,
        url: baseUrl,
      };
      return createShapeBase(
        `preview-${variantNum}`,
        "preview",
        100 + (variantNum - 1) * 900,
        100,
        `a${index + 1}` as IndexKey,
        sanitizeShapeProps(rawProps, initialDimensions)
      );
    }
    case 'nextjs': {
      const rawProps = {
        w: Number(initialDimensions?.width) || 800,
        h: Number(initialDimensions?.height) || 600,
        variant: "nextjs-app",
        nodeId: "nextjs-preview",
        port: basePort,
        url: baseUrl,
      };
      return createShapeBase("nextjs-preview", "preview", 100, 100, "a1" as IndexKey, sanitizeShapeProps(rawProps, initialDimensions));
    }
    case 'placeholder': {
      const rawProps = {
        w: Number(initialDimensions?.width) || 800,
        h: Number(initialDimensions?.height) || 600,
        variant: "loading",
        nodeId: "preview-loading",
        port: 6006,
        url: "",
      };
      return createShapeBase("preview-loading", "preview", 100, 100, "a1" as IndexKey, sanitizeShapeProps(rawProps, initialDimensions));
    }
    default:
      throw new Error(`Unknown preview shape type: ${config.type}`);
  }
}
