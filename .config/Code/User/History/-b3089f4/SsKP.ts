// Export detection functionality
export { detectProjectType } from "./detector";
// Export factory
export { ProjectManagerFactory } from "./factory";

// Export base manager for extending
export { BaseProjectManager } from "./managers/base";

// Export specific managers
export { NextJSProjectManager } from "./managers/nextjs";

export { StorybookProjectManager } from "./managers/storybook";

export { VariantsProjectManager } from "./managers/variants";
// Export all types and interfaces
export type { ProjectManager, ProjectManagerFactory as ProjectManagerFactoryType, ProjectTypeConfig } from "./types";
export { ProjectType } from "./types";
