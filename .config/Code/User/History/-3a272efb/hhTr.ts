import type { Editor } from "tldraw";
import type { FileMap } from "~/lib/stores/files";
import type { PreviewInfo } from "~/lib/stores/previews";

/**
 * Enum defining the different project types supported by the system
 */
export enum ProjectType {
  /** Next.js applications (may or may not have Storybook) */
  NEXTJS = 'nextjs',
  /** React applications (may or may not have Storybook) */
  REACT = 'react',
  /** Legacy projects with variant folders (variant1, variant2, etc.) */
  LEGACY_VARIANTS = 'legacy-variants'
}

/**
 * Configuration for project type detection
 */
export interface ProjectTypeConfig {
  /** The detected project type */
  type: ProjectType;
  /** Additional metadata specific to the project type */
  metadata?: {
    /** Whether the project has Storybook configured */
    hasStorybook?: boolean;
    /** For projects with Storybook: list of story IDs */
    stories?: Array<{
      id: string;
      name: string;
      title: string;
      importPath: string;
    }>;
    /** For variant projects: list of variant numbers */
    variants?: number[];
    /** Main entry point for the project */
    entryPoint?: string;
    /** Framework-specific information */
    framework?: 'nextjs' | 'react' | 'vue' | 'vanilla';
  };
}

/**
 * Interface that all project managers must implement
 */
export interface ProjectManager {
  /** Get the project type this manager handles */
  getProjectType: () => ProjectType;

  /** Setup preview URLs for this project type */
  setupPreviews: () => Promise<PreviewInfo[]>;

  /** Create preview shapes in the Tldraw editor */
  createPreviewShapes: (editor: Editor, initialDimensions?: { width: number; height: number }) => void;

  /** Handle file changes specific to this project type */
  handleFileChanges: (files: FileMap) => void;

  /** Get project-specific configuration */
  getConfig: () => ProjectTypeConfig;

  /** Initialize the project manager */
  initialize: () => Promise<void>;

  /** Clean up resources */
  dispose: () => void;
}

/**
 * Factory function type for creating project managers
 */
export type ProjectManagerFactory = (config: ProjectTypeConfig) => ProjectManager;
