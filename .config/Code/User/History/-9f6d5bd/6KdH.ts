// Core types for the AI-powered story system

export interface PropDefinition {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: any;
  description?: string;
  tsType?: string; // Full TypeScript type
}

export interface ComponentMetadata {
  name: string;
  filePath: string;
  type: "function" | "class" | "arrow";
  content: string;
  lastModified: number;

  // Component analysis
  props: PropDefinition[];
  exports: string[];
  imports: string[];
  dependencies: string[];

  // JSX and styling patterns
  jsxElements: string[];
  classNames: string[];
  textContent: string[];

  // Documentation and context
  documentation?: string;
  jsDocComments: string[];

  // Story-specific metadata
  storyMetadata: {
    propTypes: Record<string, string>;
    defaultProps: Record<string, any>;
    stateVariables: string[];
    eventHandlers: string[];
    conditionalRendering: string[];
    hasLoadingState: boolean;
    hasErrorState: boolean;
    hasEmptyState: boolean;
  };

  // Hash for cache invalidation
  contentHash: string;
}

export interface StoryVariation {
  name: string;
  props: Record<string, any>;
  description: string;
  category: "default" | "interactive" | "edge-case" | "visual" | "accessibility";
}

export interface GeneratedStoryConfig {
  id: string;
  title: string;
  component: string;
  filePath: string;
  variations: StoryVariation[];
  metadata: {
    generated: number;
    componentHash: string;
    aiModel: string;
    version: string;
  };
}

export interface StoryIndexEntry {
  id: string;
  title: string;
  name: string;
  importPath: string;
  args: Record<string, any>;
  parameters?: {
    docs?: {
      description?: {
        story?: string;
      };
    };
  };
}

export interface StoryIndex {
  entries: Record<string, StoryIndexEntry>;
}

export interface CacheEntry {
  stories: GeneratedStoryConfig;
  componentHash: string;
  generated: number;
  aiModel: string;
  version: string;
}

export interface ComponentAnalysisContext {
  component: ComponentMetadata;
  relatedComponents: ComponentMetadata[];
  usageExamples: string[];
  projectContext: {
    framework: "react" | "nextjs" | "vue";
    hasTypeScript: boolean;
    hasTailwind: boolean;
    hasStyledComponents: boolean;
  };
}

export interface AIGenerationOptions {
  model: "claude-3.5-sonnet" | "gpt-4" | "gpt-3.5-turbo";
  temperature: number;
  maxTokens: number;
  includeEdgeCases: boolean;
  includeAccessibility: boolean;
  includeResponsive: boolean;
  customPromptAdditions?: string;
}

export interface StoryGenerationResult {
  success: boolean;
  stories?: GeneratedStoryConfig;
  error?: string;
  warnings?: string[];
  fromCache: boolean;
  generationTime?: number;
}

// Extend existing ComponentCandidate for story generation
export interface StoryComponentCandidate {
  name: string;
  filePath: string;
  type: "function" | "class" | "arrow";
  content: string;
  score: number;
  exports: string[];
  imports: string[];
  jsxElements: string[];
  classNames: string[];
  textContent: string[];

  // Additional story-specific fields
  isStoryWorthy: boolean;
  complexity: "simple" | "medium" | "complex";
  storyPriority: number;
  hasProps: boolean;
  hasState: boolean;
  hasEffects: boolean;
}

export interface ComponentScanResult {
  components: ComponentMetadata[];
  totalFiles: number;
  processedFiles: number;
  errors: string[];
  warnings: string[];
  scanTime: number;
}

export interface StoryServerConfig {
  port: number;
  host: string;
  open: boolean;
  cors: boolean;
  cacheDir: string;
  componentDirs: string[];
  excludePatterns: string[];
  aiOptions: AIGenerationOptions;
}
