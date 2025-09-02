import type { FileMap } from "~/lib/stores/files";
import { detectVariants } from "~/lib/e2b";
import { createScopedLogger } from "~/utils/logger";
import { getProjectIdFromUrl } from "~/utils/projectUtils";

import { ProjectType } from "./types";
import type { ProjectTypeConfig } from "./types";

const logger = createScopedLogger("ProjectTypeDetector");

/**
 * Known Storybook project IDs
 */
const STORYBOOK_PROJECT_IDS = new Set(['516', '545', '546']);

/**
 * Detect the project type based on project ID, file structure, and other indicators
 */
export async function detectProjectType(files?: FileMap): Promise<ProjectTypeConfig> {
  const projectId = getProjectIdFromUrl();

  logger.debug("Detecting project type", { projectId });

  // Check for known Storybook projects first (these are Next.js/React with Storybook)
  if (projectId && STORYBOOK_PROJECT_IDS.has(projectId)) {
    logger.debug("Detected known Storybook project by ID", { projectId });
    // Determine if it's Next.js or React based on project ID or other indicators
    const framework = projectId === '516' ? 'nextjs' : 'react'; // Adjust based on actual project IDs
    return {
      type: framework === 'nextjs' ? ProjectType.NEXTJS : ProjectType.REACT,
      metadata: {
        hasStorybook: true,
        framework,
        stories: [] // Will be populated when stories are loaded
      }
    };
  }

  // If we have files, analyze the file structure
  if (files) {
    const fileStructure = analyzeFileStructure(files);

    // Check for .storybook directory (indicates project with Storybook)
    if (fileStructure.hasStorybookConfig) {
      logger.debug("Detected project with Storybook by .storybook directory");
      // Determine if it's Next.js or React based on file structure
      const framework = fileStructure.hasNextConfig ? 'nextjs' : 'react';
      return {
        type: framework === 'nextjs' ? ProjectType.NEXTJS : ProjectType.REACT,
        metadata: {
          hasStorybook: true,
          framework,
          stories: [],
          entryPoint: findMainEntryPoint(files)
        }
      };
    }

    // Check for variant folders (indicates legacy variant project)
    if (fileStructure.variants.length > 0) {
      logger.debug("Detected legacy variants project", { variants: fileStructure.variants });
      return {
        type: ProjectType.LEGACY_VARIANTS,
        metadata: {
          variants: fileStructure.variants
        }
      };
    }
  }

  // Try to detect variants from the sandbox filesystem
  try {
    const detectedVariants = await detectVariants();
    if (detectedVariants.length > 0) {
      logger.debug("Detected legacy variants project from sandbox", { variants: detectedVariants });
      return {
        type: ProjectType.LEGACY_VARIANTS,
        metadata: {
          variants: detectedVariants
        }
      };
    }
  } catch (error) {
    logger.warn("Failed to detect variants from sandbox", error);
  }

  // Default to Next.js project
  logger.debug("Defaulting to Next.js project type");
  return {
    type: ProjectType.NEXTJS,
    metadata: {
      hasStorybook: false,
      framework: 'nextjs',
      entryPoint: findMainEntryPoint(files)
    }
  };
}

/**
 * Analyze file structure to determine project characteristics
 */
function analyzeFileStructure(files: FileMap) {
  const filePaths = Object.keys(files);
  const variants: number[] = [];
  let hasStorybookConfig = false;
  let hasNextConfig = false;

  for (const path of filePaths) {
    const file = files[path];

    // Check for .storybook directory
    if (path.includes('.storybook') && file?.type === 'folder') {
      hasStorybookConfig = true;
    }

    // Check for Next.js config files
    if (path.includes('next.config') && file?.type === 'file') {
      hasNextConfig = true;
    }

    // Check for variant folders
    const variantMatch = path.match(/\/(variant(\d+))\//);
    if (variantMatch && file?.type === 'folder') {
      const variantNumber = parseInt(variantMatch[2], 10);
      if (!variants.includes(variantNumber)) {
        variants.push(variantNumber);
      }
    }
  }

  variants.sort((a, b) => a - b);

  return {
    hasStorybookConfig,
    hasNextConfig,
    variants
  };
}

/**
 * Find the main entry point for the project
 */
function findMainEntryPoint(files?: FileMap): string {
  if (!files) return 'index.html';

  const filePaths = Object.keys(files);

  // Look for common entry points
  const entryPoints = [
    'pages/index.tsx',
    'pages/index.jsx',
    'src/pages/index.tsx',
    'src/pages/index.jsx',
    'app/page.tsx',
    'app/page.jsx',
    'src/app/page.tsx',
    'src/app/page.jsx',
    'index.tsx',
    'index.jsx',
    'index.html',
    'src/index.tsx',
    'src/index.jsx',
    'src/index.html'
  ];

  for (const entryPoint of entryPoints) {
    if (filePaths.some(path => path.endsWith(entryPoint))) {
      return entryPoint;
    }
  }

  return 'index.html';
}
