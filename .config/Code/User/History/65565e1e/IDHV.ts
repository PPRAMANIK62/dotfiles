// Global registry for preview components to enable communication with floating toolbar
class PreviewRegistry {
  private previews = new Map<
    string,
    {
      reload: () => void;
      smartUpdate?: () => void;
      hotUpdate?: (fileData: { filePath: string; content: string; fileType: string }) => void;
      setExternalUrl: (url: string) => void;
      getActualUrl: () => string;
    }
  >();

  register(
    nodeId: string,
    methods: {
      reload: () => void;
      smartUpdate?: () => void;
      hotUpdate?: (fileData: { filePath: string; content: string; fileType: string }) => void;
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

  hotUpdate(nodeId: string, fileData: { filePath: string; content: string; fileType: string }) {
    const preview = this.previews.get(nodeId);
    if (preview && preview.hotUpdate) {
      preview.hotUpdate(fileData);
    } else if (preview && preview.smartUpdate) {
      // Fallback to smart update if hot update not available
      preview.smartUpdate();
    } else if (preview) {
      // Final fallback to regular reload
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
