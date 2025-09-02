// Global registry for preview components to enable communication with floating toolbar
class PreviewRegistry {
  private previews = new Map<
    string,
    {
      reload: (options?: { force?: boolean; soft?: boolean }) => void;
      setExternalUrl: (url: string) => void;
      getActualUrl: () => string;
    }
  >();

  register(
    nodeId: string,
    methods: {
      reload: (options?: { force?: boolean; soft?: boolean }) => void;
      setExternalUrl: (url: string) => void;
      getActualUrl: () => string;
    }
  ) {
    this.previews.set(nodeId, methods);
  }

  unregister(nodeId: string) {
    this.previews.delete(nodeId);
  }

  reload(nodeId: string, options?: { force?: boolean; soft?: boolean }) {
    const preview = this.previews.get(nodeId);
    if (preview) {
      preview.reload(options);
    }
  }

  // Convenience methods for different reload types
  softReload(nodeId: string) {
    this.reload(nodeId, { soft: true });
  }

  hardReload(nodeId: string) {
    this.reload(nodeId, { force: true });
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
