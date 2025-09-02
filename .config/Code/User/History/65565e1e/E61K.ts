// Global registry for preview components to enable communication with floating toolbar
class PreviewRegistry {
  private previews = new Map<
    string,
    {
      reload: () => void;
      hotReload: () => void;
      setupInitialIframe: () => void;
      setExternalUrl: (url: string) => void;
      getActualUrl: () => string;
    }
  >();

  register(
    nodeId: string,
    methods: {
      reload: () => void;
      hotReload: () => void;
      setupInitialIframe: () => void;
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

  hotReload(nodeId: string) {
    const preview = this.previews.get(nodeId);
    if (preview) {
      preview.hotReload();
    }
  }

  setupInitialIframe(nodeId: string) {
    const preview = this.previews.get(nodeId);
    if (preview) {
      preview.setupInitialIframe();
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
