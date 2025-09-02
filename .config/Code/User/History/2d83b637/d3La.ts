import { BaseEnvironment } from './base';
import type { Action, PreviewInfo } from './base';
import { ProjectType } from '../project-types/types';
import type { ProjectConfig } from '../project-types/types';
import { getPreviewUrl, detectVariants } from '../e2b';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('VariantEnvironment');

/**
 * Environment manager for legacy JavaScript projects with variants
 * Completely isolated from Storybook logic
 */
export class VariantEnvironment extends BaseEnvironment {
  private previewStrategy: VariantPreviewStrategy;

  constructor(projectId: string, config: ProjectConfig) {
    super(projectId, config);

    if (config.type !== ProjectType.LEGACY_VARIANTS) {
      throw new Error(`VariantEnvironment can only handle legacy variant projects, got: ${config.type}`);
    }

    this.previewStrategy = new VariantPreviewStrategy(projectId);
  }

  /**
   * Initialize the variant environment
   */
  async initialize(): Promise<void> {
    logger.info('Initializing Variant environment', {
      projectId: this.projectId
    });

    // Variant environments are initialized through preview strategy
  }

  /**
   * Setup previews for all detected variants
   */
  async setupPreviews(): Promise<PreviewInfo[]> {
    return await this.previewStrategy.setupPreviews();
  }

  /**
   * Handle file changes in variant environment
   */
  async handleFileChange(filePath: string, content: string): Promise<void> {
    logger.debug('Handling file change in variant environment', {
      projectId: this.projectId,
      filePath
    });

    // Check if this is a variant-specific file
    const variantMatch = filePath.match(/^variant(\d+)\//);
    if (variantMatch) {
      const variantNumber = parseInt(variantMatch[1], 10);
      logger.debug('File change affects variant', {
        projectId: this.projectId,
        variant: variantNumber,
        filePath
      });

      // Ensure preview exists for this variant
      const existingPreview = this.previewStrategy.getPreview(this.getPortForVariant(variantNumber));
      if (!existingPreview) {
        await this.previewStrategy.addPreview({
          port: this.getPortForVariant(variantNumber),
          variant: variantNumber
        });
      }
    }
  }

  /**
   * Check if this environment can handle a specific action
   */
  canHandleAction(action: Action): boolean {
    // Variant environment handles file, shell actions and variant-specific actions
    return action.type === 'file' || action.type === 'shell' || action.type === 'genEditor';
  }

  /**
   * Execute an action in variant environment
   */
  async executeAction(action: Action): Promise<void> {
    if (!this.canHandleAction(action)) {
      throw new Error(`VariantEnvironment cannot handle action type: ${action.type}`);
    }

    logger.debug('Executing action in variant environment', {
      projectId: this.projectId,
      actionType: action.type
    });

    // Handle variant-specific logic after action execution
    if (action.type === 'file' && action.filePath) {
      await this.handleFileChange(action.filePath, action.content || '');
    }
  }

  /**
   * Add a preview for a specific variant
   */
  async addVariantPreview(variantNumber: number): Promise<PreviewInfo> {
    return await this.previewStrategy.addPreview({
      port: this.getPortForVariant(variantNumber),
      variant: variantNumber
    });
  }

  /**
   * Get port for a specific variant
   */
  private getPortForVariant(variantNumber: number): number {
    return 6007 + variantNumber - 1; // 6007 for variant1, 6008 for variant2, etc.
  }

  /**
   * Get all current previews
   */
  getAllPreviews(): PreviewInfo[] {
    return this.previewStrategy.getAllPreviews();
  }

  /**
   * Get preview for specific variant
   */
  getVariantPreview(variantNumber: number): PreviewInfo | null {
    const port = this.getPortForVariant(variantNumber);
    return this.previewStrategy.getPreview(port);
  }

  /**
   * Get next available variant number
   */
  getNextVariantNumber(): number {
    return this.previewStrategy.getNextVariantNumber();
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    logger.debug('Cleaning up variant environment', { projectId: this.projectId });
    await this.previewStrategy.cleanup();
  }
}
