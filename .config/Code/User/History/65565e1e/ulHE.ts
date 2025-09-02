import { hotReloadManager } from "./hotReloadManager";

// Global registry for preview components to enable communication with floating toolbar
class PreviewRegistry {
  private previews = new Map<
    string,
    {
      reload: () => void;
      setExternalUrl: (url: string) => void;
      getActualUrl: () => string;
    }
  >();

  register(
    nodeId: string,
    methods: {
      reload: () => void;
      setExternalUrl: (url: string) => void;
      getActualUrl: () => string;
    }
  ) {
    this.previews.set(nodeId, methods);
  }

  unregister(nodeId: string) {
    this.previews.delete(nodeId);
  }

  reload(nodeId: string) {
    const preview = this.previews.get(nodeId);
    if (preview) {
      preview.reload();
    }
  }

  async hotReload(nodeId: string) {
    // Use the hot reload manager for smooth updates
    return await hotReloadManager.hotReload(nodeId, {
      strategy: "hot",
      timeout: 3000,
      retries: 1,
    });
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
