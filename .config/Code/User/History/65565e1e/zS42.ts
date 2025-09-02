// Global registry for preview components to enable communication with floating toolbar
interface PreviewMethods {
  reload: (forceReload?: boolean) => void;
  hotReload?: (changes?: { contentType?: "html" | "css" | "js"; content?: string; filePath?: string }) => void;
  setExternalUrl: (url: string) => void;
  getActualUrl: () => string;
}

class PreviewRegistry {
  private previews = new Map<string, PreviewMethods>();

  register(nodeId: string, methods: PreviewMethods) {
    this.previews.set(nodeId, methods);
  }

  unregister(nodeId: string) {
    this.previews.delete(nodeId);
  }

  reload(nodeId: string, forceReload = false) {
    const preview = this.previews.get(nodeId);
    if (preview) {
      preview.reload(forceReload);
    }
  }

  hotReload(nodeId: string, changes?: { contentType?: "html" | "css" | "js"; content?: string; filePath?: string }) {
    const preview = this.previews.get(nodeId);
    if (preview?.hotReload) {
      preview.hotReload(changes);
    }
  }

  setExternalUrl(nodeId: string, url: string) {
    const preview = this.previews.get(nodeId);
    if (preview) {
      preview.setExternalUrl(url);
    }
  }

  getActualUrl(nodeId: string): string {
    const preview = this.previews.get(nodeId);
    if (preview) {
      return preview.getActualUrl();
    }
    return "";
  }
}

export const previewRegistry = new PreviewRegistry();
