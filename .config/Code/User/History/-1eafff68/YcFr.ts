import { beforeEach, describe, expect, it, vi } from "vitest";
import { hotReloadManager } from "../hotReloadManager";

// Mock iframe element
class MockIframe {
  src = "";
  contentWindow = {
    postMessage: vi.fn(),
  };

  addEventListener = vi.fn();
  removeEventListener = vi.fn();
}

describe("HotReloadManager", () => {
  let mockIframe: MockIframe;

  beforeEach(() => {
    mockIframe = new MockIframe();
    vi.clearAllMocks();
  });

  it("should register and unregister previews", () => {
    const nodeId = "test-preview";
    const url = "http://localhost:3000";

    hotReloadManager.register(nodeId, mockIframe as any, url);

    const status = hotReloadManager.getStatus();
    expect(status).toHaveLength(1);
    expect(status[0]).toEqual({
      nodeId,
      url,
      supportsHotReload: true, // localhost should support HMR
    });

    hotReloadManager.unregister(nodeId);

    const statusAfterUnregister = hotReloadManager.getStatus();
    expect(statusAfterUnregister).toHaveLength(0);
  });

  it("should detect hot reload support correctly", () => {
    const testCases = [
      { url: "http://localhost:3000", expected: true },
      { url: "http://127.0.0.1:5173", expected: true },
      { url: "https://storybook.example.com", expected: true },
      { url: "https://example.com", expected: false },
    ];

    testCases.forEach(({ url, expected }) => {
      hotReloadManager.register("test", mockIframe as any, url);
      const status = hotReloadManager.getStatus();
      expect(status[0].supportsHotReload).toBe(expected);
      hotReloadManager.unregister("test");
    });
  });

  it("should attempt soft reload when hot reload is not supported", async () => {
    const nodeId = "test-preview";
    const url = "https://example.com"; // No HMR support

    hotReloadManager.register(nodeId, mockIframe as any, url);

    const result = await hotReloadManager.hotReload(nodeId, {
      strategy: "hot",
      timeout: 100, // Short timeout for test
    });

    // Should fallback to soft reload and succeed
    expect(result).toBe(true);
    expect(mockIframe.src).toContain("example.com");
    expect(mockIframe.src).toContain("_t="); // Cache bust parameter
  });

  it("should use harsh reload strategy when requested", async () => {
    const nodeId = "test-preview";
    const url = "http://localhost:3000";

    hotReloadManager.register(nodeId, mockIframe as any, url);

    const result = await hotReloadManager.hotReload(nodeId, {
      strategy: "harsh",
    });

    expect(result).toBe(true);
    // Should have set to about:blank first (harsh reload)
    expect(mockIframe.src).toBe("about:blank");
  });

  it("should handle hot reload timeout gracefully", async () => {
    const nodeId = "test-preview";
    const url = "http://localhost:3000";

    // Mock global window if it doesn't exist
    const originalWindow = global.window;
    if (!global.window) {
      global.window = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      } as any;
    }

    hotReloadManager.register(nodeId, mockIframe as any, url);

    const result = await hotReloadManager.hotReload(nodeId, {
      strategy: "hot",
      timeout: 50, // Very short timeout
    });

    // Should fallback to soft reload after timeout
    expect(result).toBe(true);

    // Restore original window
    if (!originalWindow) {
      delete (global as any).window;
    }
  });
});
