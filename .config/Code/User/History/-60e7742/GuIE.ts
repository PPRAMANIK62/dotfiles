import { useStore } from "@nanostores/react";

import { workbenchStore } from "~/lib/stores/workbench";
import { ProjectType } from "~/lib/project-types";

export function useVariants() {
  // eslint-disable-next-line unused-imports/no-unused-vars
  const files = useStore(workbenchStore.files);

  const projectManager = workbenchStore.projectManager;
  const projectConfig = workbenchStore.projectConfig;

  // Only return variant info for legacy variant projects
  if (projectConfig?.type === ProjectType.LEGACY_VARIANTS && projectManager) {
    const variants = projectConfig.metadata?.variants || [];
    const nextVariantNumber = projectManager && 'getNextVariantNumber' in projectManager
      ? (projectManager as any).getNextVariantNumber()
      : variants.length > 0 ? Math.max(...variants) + 1 : 1;

    return {
      variants: variants.map(num => `variant${num}`),
      nextVariantNumber,
    };
  }

  // For non-variant projects, return empty arrays
  return {
    variants: [],
    nextVariantNumber: 1,
  };
}
