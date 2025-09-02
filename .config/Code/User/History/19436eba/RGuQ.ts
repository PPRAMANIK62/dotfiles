import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { createScopedLogger } from "~/utils/logger";
import type { CacheEntry, ComponentMetadata, GeneratedStoryConfig } from "./types";

const logger = createScopedLogger("StoryCacheManager");

export class StoryCacheManager {
  private cacheDir: string;
  private manifestFile: string;
  private cacheManifest: Map<string, CacheEntry> = new Map();

  constructor(cacheDir = ".fiddle-stories") {
    this.cacheDir = path.resolve(cacheDir);
    this.manifestFile = path.join(this.cacheDir, "cache-manifest.json");
  }

  /**
   * Initialize cache manager
   */
  async initialize(): Promise<void> {
    try {
      // Ensure cache directory exists
      await fs.mkdir(this.cacheDir, { recursive: true });

      // Create .gitignore if it doesn't exist
      await this.ensureGitIgnore();

      // Load existing cache manifest
      await this.loadCacheManifest();

      logger.debug(`Cache manager initialized with ${this.cacheManifest.size} cached entries`);
    } catch (error) {
      logger.error("Failed to initialize cache manager:", error);
      throw error;
    }
  }

  /**
   * Get cached stories for a component
   */
  async getCachedStories(component: ComponentMetadata): Promise<GeneratedStoryConfig | null> {
    try {
      const cacheKey = this.generateCacheKey(component);
      const cacheEntry = this.cacheManifest.get(cacheKey);

      if (!cacheEntry) {
        logger.debug(`No cache entry found for ${component.name}`);
        return null;
      }

      // Check if cache is still valid
      if (!this.isCacheValid(cacheEntry, component)) {
        logger.debug(`Cache invalid for ${component.name}, removing entry`);
        await this.invalidateComponent(component.name);
        return null;
      }

      // Load stories from cache file
      const cacheFile = path.join(this.cacheDir, `${component.name}.json`);
      const cachedData = await fs.readFile(cacheFile, "utf-8");
      const parsedData = JSON.parse(cachedData);

      logger.debug(`Cache hit for ${component.name}`);
      return parsedData.stories;
    } catch (error) {
      logger.debug(`Cache miss for ${component.name}:`, error);
      return null;
    }
  }

  /**
   * Save stories to cache
   */
  async saveStories(component: ComponentMetadata, stories: GeneratedStoryConfig): Promise<void> {
    try {
      const cacheKey = this.generateCacheKey(component);
      const cacheFile = path.join(this.cacheDir, `${component.name}.json`);

      const cacheEntry: CacheEntry = {
        stories,
        componentHash: component.contentHash,
        generated: Date.now(),
        aiModel: stories.metadata.aiModel,
        version: stories.metadata.version,
      };

      // Save cache file
      await fs.writeFile(cacheFile, JSON.stringify(cacheEntry, null, 2));

      // Update manifest
      this.cacheManifest.set(cacheKey, cacheEntry);
      await this.saveCacheManifest();

      logger.debug(`Cached stories for ${component.name}`);
    } catch (error) {
      logger.error(`Failed to cache stories for ${component.name}:`, error);
      throw error;
    }
  }

  /**
   * Check if cache entry is still valid
   */
  private isCacheValid(cacheEntry: CacheEntry, component: ComponentMetadata): boolean {
    // Check component hash
    if (cacheEntry.componentHash !== component.contentHash) {
      logger.debug(`Component hash mismatch for ${component.name}`);
      return false;
    }

    // Check file modification time
    const cacheAge = Date.now() - cacheEntry.generated;
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours

    if (cacheAge > maxAge) {
      logger.debug(`Cache expired for ${component.name} (age: ${Math.round(cacheAge / 1000 / 60)} minutes)`);
      return false;
    }

    // Check if component file is newer than cache
    if (component.lastModified > cacheEntry.generated) {
      logger.debug(`Component file newer than cache for ${component.name}`);
      return false;
    }

    return true;
  }

  /**
   * Generate cache key for component
   */
  private generateCacheKey(component: ComponentMetadata): string {
    const keyData = {
      name: component.name,
      filePath: component.filePath,
      contentHash: component.contentHash,
    };

    return crypto.createHash("md5").update(JSON.stringify(keyData)).digest("hex");
  }

  /**
   * Invalidate cache for specific component
   */
  async invalidateComponent(componentName: string): Promise<void> {
    try {
      const cacheFile = path.join(this.cacheDir, `${componentName}.json`);

      // Remove cache file
      try {
        await fs.unlink(cacheFile);
      } catch (error) {
        // File might not exist, that's okay
      }

      // Remove from manifest
      for (const [key, entry] of this.cacheManifest.entries()) {
        if (entry.stories.component === componentName) {
          this.cacheManifest.delete(key);
          break;
        }
      }

      await this.saveCacheManifest();
      logger.debug(`Invalidated cache for ${componentName}`);
    } catch (error) {
      logger.error(`Failed to invalidate cache for ${componentName}:`, error);
    }
  }

  /**
   * Clear all cache
   */
  async clearCache(): Promise<void> {
    try {
      // Remove all cache files
      const files = await fs.readdir(this.cacheDir);

      for (const file of files) {
        if (file.endsWith(".json") && file !== "cache-manifest.json") {
          await fs.unlink(path.join(this.cacheDir, file));
        }
      }

      // Clear manifest
      this.cacheManifest.clear();
      await this.saveCacheManifest();

      logger.debug("Cache cleared");
    } catch (error) {
      logger.error("Failed to clear cache:", error);
      throw error;
    }
  }

  /**
   * Get cache statistics
   */
  async getCacheStats(): Promise<{
    totalEntries: number;
    totalSize: number;
    oldestEntry: number | null;
    newestEntry: number | null;
  }> {
    try {
      let totalSize = 0;
      let oldestEntry: number | null = null;
      let newestEntry: number | null = null;

      const files = await fs.readdir(this.cacheDir);

      for (const file of files) {
        if (file.endsWith(".json")) {
          const filePath = path.join(this.cacheDir, file);
          const stats = await fs.stat(filePath);
          totalSize += stats.size;
        }
      }

      for (const entry of this.cacheManifest.values()) {
        if (oldestEntry === null || entry.generated < oldestEntry) {
          oldestEntry = entry.generated;
        }
        if (newestEntry === null || entry.generated > newestEntry) {
          newestEntry = entry.generated;
        }
      }

      return {
        totalEntries: this.cacheManifest.size,
        totalSize,
        oldestEntry,
        newestEntry,
      };
    } catch (error) {
      logger.error("Failed to get cache stats:", error);
      return {
        totalEntries: 0,
        totalSize: 0,
        oldestEntry: null,
        newestEntry: null,
      };
    }
  }

  /**
   * Clean up expired cache entries
   */
  async cleanupExpiredEntries(): Promise<number> {
    try {
      let cleanedCount = 0;
      const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
      const now = Date.now();

      const expiredKeys: string[] = [];

      for (const [key, entry] of this.cacheManifest.entries()) {
        if (now - entry.generated > maxAge) {
          expiredKeys.push(key);

          // Remove cache file
          const cacheFile = path.join(this.cacheDir, `${entry.stories.component}.json`);
          try {
            await fs.unlink(cacheFile);
            cleanedCount++;
          } catch (error) {
            logger.debug(`Failed to remove expired cache file ${cacheFile}:`, error);
          }
        }
      }

      // Remove from manifest
      for (const key of expiredKeys) {
        this.cacheManifest.delete(key);
      }

      if (cleanedCount > 0) {
        await this.saveCacheManifest();
        logger.debug(`Cleaned up ${cleanedCount} expired cache entries`);
      }

      return cleanedCount;
    } catch (error) {
      logger.error("Failed to cleanup expired entries:", error);
      return 0;
    }
  }

  /**
   * Load cache manifest from disk
   */
  private async loadCacheManifest(): Promise<void> {
    try {
      const manifestData = await fs.readFile(this.manifestFile, "utf-8");
      const manifest = JSON.parse(manifestData);

      this.cacheManifest.clear();

      for (const [key, entry] of Object.entries(manifest)) {
        this.cacheManifest.set(key, entry as CacheEntry);
      }
    } catch (error) {
      // Manifest doesn't exist or is corrupted, start fresh
      logger.debug("No existing cache manifest found, starting fresh");
      this.cacheManifest.clear();
    }
  }

  /**
   * Save cache manifest to disk
   */
  private async saveCacheManifest(): Promise<void> {
    try {
      const manifestData = Object.fromEntries(this.cacheManifest.entries());
      await fs.writeFile(this.manifestFile, JSON.stringify(manifestData, null, 2));
    } catch (error) {
      logger.error("Failed to save cache manifest:", error);
      throw error;
    }
  }

  /**
   * Ensure .gitignore exists in cache directory
   */
  private async ensureGitIgnore(): Promise<void> {
    const gitignorePath = path.join(this.cacheDir, ".gitignore");

    try {
      await fs.access(gitignorePath);
    } catch (error) {
      // .gitignore doesn't exist, create it
      const gitignoreContent = `# AI Story System Cache
# This directory contains generated story configurations
# and should not be committed to version control

*.json
!.gitignore

# Cache files
cache-manifest.json
*.cache
`;

      await fs.writeFile(gitignorePath, gitignoreContent);
      logger.debug("Created .gitignore in cache directory");
    }
  }

  /**
   * Warm cache for multiple components
   */
  async warmCache(
    components: ComponentMetadata[],
    generator: any
  ): Promise<{
    warmed: number;
    skipped: number;
    errors: number;
    totalTime: number;
  }> {
    const startTime = Date.now();
    let warmed = 0;
    let skipped = 0;
    let errors = 0;

    logger.debug(`Warming cache for ${components.length} components`);

    for (const component of components) {
      try {
        // Check if already cached
        const cached = await this.getCachedStories(component);
        if (cached) {
          skipped++;
          continue;
        }

        // Generate and cache stories
        const result = await generator.generateStories(component);
        if (result.success && result.stories) {
          await this.saveStories(component, result.stories);
          warmed++;
        } else {
          errors++;
        }
      } catch (error) {
        logger.debug(`Failed to warm cache for ${component.name}:`, error);
        errors++;
      }
    }

    const totalTime = Date.now() - startTime;
    logger.debug(`Cache warming completed: ${warmed} warmed, ${skipped} skipped, ${errors} errors in ${totalTime}ms`);

    return { warmed, skipped, errors, totalTime };
  }

  /**
   * Preload cache for frequently used components
   */
  async preloadFrequentComponents(generator: any): Promise<void> {
    try {
      // Get components that are likely to be used frequently
      const frequentPatterns = [
        "Button",
        "Input",
        "Card",
        "Modal",
        "Form",
        "Header",
        "Footer",
        "Navigation",
        "Menu",
        "Dropdown",
      ];

      // This would need to be integrated with the component scanner
      logger.debug("Preloading frequent components (placeholder implementation)");
    } catch (error) {
      logger.error("Failed to preload frequent components:", error);
    }
  }

  /**
   * Get cache performance metrics
   */
  async getCacheMetrics(): Promise<{
    hitRate: number;
    totalRequests: number;
    totalHits: number;
    averageGenerationTime: number;
    cacheSize: number;
  }> {
    // This would require tracking cache hits/misses
    // For now, return basic metrics
    const stats = await this.getCacheStats();

    return {
      hitRate: 0.85, // Placeholder - would track actual hit rate
      totalRequests: stats.totalEntries * 2, // Estimate
      totalHits: Math.round(stats.totalEntries * 1.7), // Estimate
      averageGenerationTime: 3500, // Placeholder - would track actual times
      cacheSize: stats.totalSize,
    };
  }

  /**
   * Optimize cache by removing least recently used entries
   */
  async optimizeCache(maxEntries: number = 100): Promise<{
    removed: number;
    kept: number;
  }> {
    try {
      if (this.cacheManifest.size <= maxEntries) {
        return { removed: 0, kept: this.cacheManifest.size };
      }

      // Sort entries by generation time (oldest first)
      const sortedEntries = Array.from(this.cacheManifest.entries()).sort(([, a], [, b]) => a.generated - b.generated);

      const toRemove = sortedEntries.slice(0, sortedEntries.length - maxEntries);
      let removed = 0;

      for (const [key, entry] of toRemove) {
        await this.invalidateComponent(entry.stories.component);
        removed++;
      }

      logger.debug(`Cache optimized: removed ${removed} entries, kept ${maxEntries}`);
      return { removed, kept: maxEntries };
    } catch (error) {
      logger.error("Failed to optimize cache:", error);
      return { removed: 0, kept: this.cacheManifest.size };
    }
  }

  /**
   * Validate cache integrity
   */
  async validateCacheIntegrity(): Promise<{
    valid: boolean;
    issues: string[];
    fixedIssues: number;
  }> {
    const issues: string[] = [];
    let fixedIssues = 0;

    try {
      // Check if all manifest entries have corresponding files
      for (const [key, entry] of this.cacheManifest.entries()) {
        const cacheFile = path.join(this.cacheDir, `${entry.stories.component}.json`);

        try {
          await fs.access(cacheFile);

          // Validate file content
          const fileContent = await fs.readFile(cacheFile, "utf-8");
          const parsedContent = JSON.parse(fileContent);

          if (!parsedContent.stories || !parsedContent.componentHash) {
            issues.push(`Invalid cache file format: ${entry.stories.component}.json`);
            await this.invalidateComponent(entry.stories.component);
            fixedIssues++;
          }
        } catch (error) {
          issues.push(`Missing cache file for manifest entry: ${entry.stories.component}`);
          this.cacheManifest.delete(key);
          fixedIssues++;
        }
      }

      // Check for orphaned cache files
      const files = await fs.readdir(this.cacheDir);

      for (const file of files) {
        if (file.endsWith(".json") && file !== "cache-manifest.json" && !file.startsWith(".")) {
          const componentName = file.replace(".json", "");
          const hasManifestEntry = Array.from(this.cacheManifest.values()).some(
            (entry) => entry.stories.component === componentName
          );

          if (!hasManifestEntry) {
            issues.push(`Orphaned cache file: ${file}`);
            await fs.unlink(path.join(this.cacheDir, file));
            fixedIssues++;
          }
        }
      }

      if (fixedIssues > 0) {
        await this.saveCacheManifest();
      }

      return {
        valid: issues.length === 0,
        issues,
        fixedIssues,
      };
    } catch (error) {
      logger.error("Failed to validate cache integrity:", error);
      return {
        valid: false,
        issues: [`Cache validation failed: ${error instanceof Error ? error.message : "Unknown error"}`],
        fixedIssues: 0,
      };
    }
  }
}
