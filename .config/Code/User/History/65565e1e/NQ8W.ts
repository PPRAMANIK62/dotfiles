// Global registry for preview components to enable communication with floating toolbar
class PreviewRegistry {
  private previews = new Map<
    string,
    {
      reload: () => void;
      smartUpdate?: () => void;
      setExternalUrl: (url: string) => void;
      getActualUrl: () => string;
    }
  >();

  register(
    nodeId: string,
    methods: {
      reload: () => void;
      smartUpdate?: () => void;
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

  smartUpdate(nodeId: string) {
    const preview = this.previews.get(nodeId);
    if (preview && preview.smartUpdate) {
      preview.smartUpdate();
    } else if (preview) {
      // Fallback to regular reload if smartUpdate not available
      preview.reload();
    }
  }

  setExternalUrl(nodeId: string, url: string) {
    const preview = this.previews.get(nodeId);
    if (preview) {
      preview.setExternalUrl(url);
    }
  }

  getAllRegistered(): string[] {
    return Array.from(this.previews.keys());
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
