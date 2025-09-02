import type { BaseEnvironment } from './base';
import { StorybookEnvironment } from './storybook';
import { VariantEnvironment } from './variants';
import { ProjectType } from '../project-types/types';
import type { FileStructure, ProjectConfig } from '../project-types/types';
import { projectTypeManager } from '../project-types';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('EnvironmentFactory');

/**
 * Environment factory - creates appropriate environment based on project type
 */
export class EnvironmentFactory {
  private environments = new Map<string, BaseEnvironment>();

  /**
   * Get or create environment for a project
   */
  async getEnvironment(projectId: string, files: FileStructure): Promise<BaseEnvironment> {
    // Check if we already have an environment for this project
    const existing = this.environments.get(projectId);
    if (existing) {
      return existing;
    }

    // Detect project type and create appropriate environment
    const detection = projectTypeManager.detectProjectType(projectId, files);
    const environment = this.createEnvironment(projectId, detection.config);

    // Initialize the environment
    await environment.initialize();

    // Cache the environment
    this.environments.set(projectId, environment);

    logger.info('Created and cached environment', {
      projectId,
      type: detection.type,
      confidence: detection.confidence
    });

    return environment;
  }

  /**
   * Create environment instance based on project config
   */
  private createEnvironment(projectId: string, config: ProjectConfig): BaseEnvironment {
    switch (config.type) {
      case ProjectType.NEXTJS_STORYBOOK:
      case ProjectType.REACT_STORYBOOK:
        return new StorybookEnvironment(projectId, config);

      case ProjectType.LEGACY_VARIANTS:
        return new VariantEnvironment(projectId, config);

      default:
        throw new Error(`Unsupported project type: ${config.type}`);
    }
  }

  /**
   * Get cached environment if it exists
   */
  getCachedEnvironment(projectId: string): BaseEnvironment | null {
    return this.environments.get(projectId) || null;
  }

  /**
   * Clear environment cache for a project
   */
  async clearEnvironment(projectId: string): Promise<void> {
    const environment = this.environments.get(projectId);
    if (environment) {
      await environment.cleanup();
      this.environments.delete(projectId);
      logger.debug('Cleared environment cache', { projectId });
    }
  }

  /**
   * Clear all environment caches
   */
  async clearAllEnvironments(): Promise<void> {
    for (const [_projectId, environment] of this.environments) {
      await environment.cleanup();
    }
    this.environments.clear();
    logger.debug('Cleared all environment caches');
  }

  /**
   * Get environment type for a project without creating it
   */
  getProjectType(projectId: string, files: FileStructure): ProjectType {
    const detection = projectTypeManager.detectProjectType(projectId, files);
    return detection.type;
  }

  /**
   * Check if project supports variants
   */
  supportsVariants(projectId: string, files: FileStructure): boolean {
    return projectTypeManager.supportsVariants(projectId, files);
  }

  /**
   * Check if project supports stories
   */
  supportsStories(projectId: string, files: FileStructure): boolean {
    return projectTypeManager.supportsStories(projectId, files);
  }
}

// Export singleton instance
export const environmentFactory = new EnvironmentFactory();

// Re-export types and classes
export { BaseEnvironment } from './base';
export type { Action, PreviewInfo } from './base';
export { StorybookEnvironment } from './storybook';
export { VariantEnvironment } from './variants';
