import { createScopedLogger } from "~/utils/logger";

import { ProjectType } from "./types";
import type { ProjectManager, ProjectTypeConfig } from "./types";
import { NextJSProjectManager } from "./managers/nextjs";
import { ReactProjectManager, ReactProjectManager } from "./managers/react";
import { VariantsProjectManager } from "./managers/variants";

const logger = createScopedLogger("ProjectManagerFactory");

/**
 * Factory for creating project managers based on project type
 */
export class ProjectManagerFactory {
  /**
   * Create a project manager for the given project type configuration
   */
  static create(config: ProjectTypeConfig): ProjectManager {
    logger.debug("Creating project manager", { type: config.type });

    switch (config.type) {
      case ProjectType.NEXTJS:
        return new NextJSProjectManager(config);

      case ProjectType.REACT:
        return new ReactProjectManager(config);

      case ProjectType.LEGACY_VARIANTS:
        return new VariantsProjectManager(config);

      default:
        logger.warn("Unknown project type, defaulting to Next.js", { type: config.type });
        return new NextJSProjectManager({
          type: ProjectType.NEXTJS,
          metadata: {}
        });
    }
  }

  /**
   * Get all supported project types
   */
  static getSupportedTypes(): ProjectType[] {
    return Object.values(ProjectType);
  }

  /**
   * Check if a project type is supported
   */
  static isSupported(type: string): type is ProjectType {
    return Object.values(ProjectType).includes(type as ProjectType);
  }
}
