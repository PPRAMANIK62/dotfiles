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
  private previews = new Map<number, PreviewInfo>();
  private basePort = 6007; // Start from 6007 for variants

  constructor(projectId: string, config: ProjectConfig) {
    super(projectId, config);

    if (config.type !== ProjectType.LEGACY_VARIANTS) {
      throw new Error(`VariantEnvironment can only handle legacy variant projects, got: ${config.type}`);
    }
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
    try {
      logger.debug('Setting up variant previews', { projectId: this.projectId });

      // Detect all variants in the sandbox filesystem
      const variantNumbers = await detectVariants();
      logger.debug('Detected variants', { projectId: this.projectId, variants: variantNumbers });

      // Clear existing previews
      this.previews.clear();

      // Create preview for each variant
      const previewInfos: PreviewInfo[] = [];

      for (const variantNumber of variantNumbers) {
        const port = this.getPortForVariant(variantNumber);
        const baseUrl = await getPreviewUrl(port);

        const previewInfo: PreviewInfo = {
          port,
          ready: false,
          baseUrl,
          variant: variantNumber
        };

        this.previews.set(variantNumber, previewInfo);
        previewInfos.push(previewInfo);

        logger.debug('Added variant preview', {
          projectId: this.projectId,
          variant: variantNumber,
          port,
          baseUrl
        });
      }

      logger.info('Variant previews setup complete', {
        projectId: this.projectId,
        variantCount: variantNumbers.length
      });

      return previewInfos;
    } catch (error) {
      logger.error('Failed to setup variant previews', {
        projectId: this.projectId,
        error
      });
      throw error;
    }
  }

  /**
   * Handle file changes in variant environment
   */
  async handleFileChange(filePath: string, _content: string): Promise<void> {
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
      if (!this.previews.has(variantNumber)) {
        await this.addVariantPreview(variantNumber);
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
    const port = this.getPortForVariant(variantNumber);
    const baseUrl = await getPreviewUrl(port);

    const previewInfo: PreviewInfo = {
      port,
      ready: false,
      baseUrl,
      variant: variantNumber
    };

    this.previews.set(variantNumber, previewInfo);

    logger.info('Added variant preview', {
      projectId: this.projectId,
      variant: variantNumber,
      port,
      baseUrl
    });

    return previewInfo;
  }

  /**
   * Get port for a specific variant
   */
  private getPortForVariant(variantNumber: number): number {
    return this.basePort + variantNumber - 1; // 6007 for variant1, 6008 for variant2, etc.
  }

  /**
   * Get all current previews
   */
  getAllPreviews(): PreviewInfo[] {
    return Array.from(this.previews.values());
  }

  /**
   * Get preview for specific variant
   */
  getVariantPreview(variantNumber: number): PreviewInfo | null {
    return this.previews.get(variantNumber) || null;
  }

  /**
   * Get next available variant number
   */
  getNextVariantNumber(): number {
    const existingVariants = Array.from(this.previews.keys());
    return existingVariants.length > 0 ? Math.max(...existingVariants) + 1 : 1;
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    logger.debug('Cleaning up variant environment', { projectId: this.projectId });
    this.previews.clear();
  }
}
