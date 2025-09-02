import { BaseEnvironment, type PreviewInfo, type Action } from './base';
import { ProjectType, type ProjectConfig } from '../project-types/types';
import { StorybookPreviewStrategy } from '../preview-strategies/storybook';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('StorybookEnvironment');

/**
 * Environment manager for Storybook-based projects (Next.js and React)
 * Handles both Next.js + Storybook and React + Storybook projects
 */
export class StorybookEnvironment extends BaseEnvironment {
  private previewStrategy: StorybookPreviewStrategy;

  constructor(projectId: string, config: ProjectConfig) {
    super(projectId, config);

    if (config.type !== ProjectType.NEXTJS_STORYBOOK && config.type !== ProjectType.REACT_STORYBOOK) {
      throw new Error(`StorybookEnvironment can only handle Storybook project types, got: ${config.type}`);
    }

    this.previewStrategy = new StorybookPreviewStrategy(projectId, config.defaultPort);
  }

  /**
   * Initialize the Storybook environment
   */
  async initialize(): Promise<void> {
    logger.info('Initializing Storybook environment', {
      projectId: this.projectId,
      type: this.config.type,
      port: this.config.defaultPort
    });

    // Storybook environments don't need special initialization
    // The E2B template handles Storybook setup
  }

  /**
   * Setup previews for Storybook environment
   * Storybook projects have a single preview on their default port
   */
  async setupPreviews(): Promise<PreviewInfo[]> {
    try {
      logger.debug('Setting up Storybook preview', {
        projectId: this.projectId,
        port: this.config.defaultPort
      });

      // Get the preview URL for the default port
      const baseUrl = await getPreviewUrl(this.config.defaultPort);

      this.previewInfo = {
        port: this.config.defaultPort,
        ready: false,
        baseUrl
      };

      // Verify the preview is ready
      await this.verifyPreviewReady();

      logger.info('Storybook preview setup complete', {
        projectId: this.projectId,
        port: this.config.defaultPort,
        baseUrl
      });

      return [this.previewInfo];
    } catch (error) {
      logger.error('Failed to setup Storybook preview', {
        projectId: this.projectId,
        error
      });
      throw error;
    }
  }

  /**
   * Handle file changes in Storybook environment
   */
  async handleFileChange(filePath: string, content: string): Promise<void> {
    logger.debug('Handling file change in Storybook environment', {
      projectId: this.projectId,
      filePath
    });

    // Storybook has built-in hot reloading
    // No special handling needed for file changes
    // The preview will automatically update via Storybook's HMR
  }

  /**
   * Check if this environment can handle a specific action
   */
  canHandleAction(action: Action): boolean {
    // Storybook environment handles standard file and shell actions
    // but NOT variant-specific actions
    return action.type === 'file' || action.type === 'shell' || action.type === 'genEditor';
  }

  /**
   * Execute an action in Storybook environment
   */
  async executeAction(action: Action): Promise<void> {
    if (!this.canHandleAction(action)) {
      throw new Error(`StorybookEnvironment cannot handle action type: ${action.type}`);
    }

    logger.debug('Executing action in Storybook environment', {
      projectId: this.projectId,
      actionType: action.type
    });

    // Storybook environments use standard action execution
    // No special environment-specific logic needed
    // The actual execution is handled by the base action runner
  }

  /**
   * Verify that the Storybook preview is ready
   */
  private async verifyPreviewReady(): Promise<void> {
    if (!this.previewInfo) return;

    try {
      // Wait a bit for Storybook to start
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Try to fetch the preview URL
      await fetch(this.previewInfo.baseUrl, {
        method: 'HEAD',
        mode: 'no-cors'
      });

      this.previewInfo.ready = true;
      logger.debug('Storybook preview verified as ready', {
        projectId: this.projectId,
        port: this.previewInfo.port
      });
    } catch (error) {
      logger.warn('Storybook preview verification failed, will retry', {
        projectId: this.projectId,
        error
      });

      // Retry after delay
      setTimeout(() => {
        this.verifyPreviewReady();
      }, 5000);
    }
  }

  /**
   * Get current preview info
   */
  getPreviewInfo(): PreviewInfo | null {
    return this.previewInfo;
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    logger.debug('Cleaning up Storybook environment', { projectId: this.projectId });
    this.previewInfo = null;
  }
}
