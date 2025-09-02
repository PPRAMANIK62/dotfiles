import { createScopedLogger } from '~/utils/logger';
import { isDemoMode } from '../config/features';

const logger = createScopedLogger('DemoProjectsCompatibility');

/**
 * Demo project IDs that should maintain their hardcoded behavior
 */
export const DEMO_PROJECT_IDS = ['516', '545', '546', 'demo-storybook', 'demo-react'] as const;

export type DemoProjectId = typeof DEMO_PROJECT_IDS[number];

/**
 * Check if a project ID is a demo project
 */
export function isDemoProject(projectId: string | null): projectId is DemoProjectId {
  if (!projectId) return false;
  return DEMO_PROJECT_IDS.includes(projectId as DemoProjectId);
}

/**
 * Get template for demo projects (preserves original hardcoded logic)
 */
export function getDemoTemplate(projectId: DemoProjectId): string {
  const E2B_TEMPLATE_NAME = isDemoMode() ? "fiddle-template-test-2" : "fiddle-template";

  switch (projectId) {
    case '516':
    case '545':
    case '546':
    case 'demo-storybook':
      return E2B_TEMPLATE_NAME;
    case 'demo-react':
      return 'fiddle-template-react';
    default:
      logger.warn('Unknown demo project ID, defaulting to Next.js template', { projectId });
      return E2B_TEMPLATE_NAME;
  }
}

/**
 * Get port for demo projects (preserves original hardcoded logic)
 */
export function getDemoPort(projectId: DemoProjectId): number {
  switch (projectId) {
    case '516':
    case '545':
    case '546':
    case 'demo-storybook':
      return 6006; // Original Storybook port for demo projects
    case 'demo-react':
      return 6006; // Demo React also uses 6006
    default:
      logger.warn('Unknown demo project ID, defaulting to port 6006', { projectId });
      return 6006;
  }
}

/**
 * Check if demo project should use legacy preview setup
 */
export function shouldUseLegacyPreviewSetup(projectId: string | null): boolean {
  return isDemoProject(projectId);
}

/**
 * Setup previews for demo projects (preserves original logic)
 */
export async function setupDemoProjectPreviews(projectId: DemoProjectId): Promise<void> {
  logger.debug('Setting up demo project previews', { projectId });

  const { getPreviewUrl } = await import("~/lib/e2b");
  const { workbenchStore } = await import("~/lib/stores/workbench");

  const port = getDemoPort(projectId);
  const previewUrl = await getPreviewUrl(port);

  // Use the old preview store method to maintain compatibility
  workbenchStore.previews.get(); // Access the preview store
  // Note: This will need to be updated to use the actual preview store method

  logger.info('Demo project previews setup complete', { projectId, port, previewUrl });
}
