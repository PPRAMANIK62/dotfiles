# AI-Powered Component Story System

## Overview

Replace Storybook with a custom AI-powered system that automatically generates component stories and documentation. This system will be lightweight, intelligent, and perfectly integrated with the existing injection script infrastructure.

## Current State Analysis

### Existing Storybook Usage

- **E2B Templates**: React and Next.js templates use Storybook for component isolation
- **Injection Scripts**: Fetch stories from `./index.json` endpoint
- **Component Selection**: Integration with element selection and animation tools
- **Dependencies**: Heavy Storybook packages in multiple templates

### Key Requirements to Maintain

- Component isolation via iframe
- Story metadata in index.json format
- Integration with injection scripts
- Hot reloading during development
- Element selection and animation capabilities

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    AI Story System                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────┐    ┌──────────────────┐               │
│  │  Component      │───▶│  AI Story        │               │
│  │  Scanner        │    │  Generator       │               │
│  │                 │    │                  │               │
│  │ • AST Parsing   │    │ • Claude/GPT     │               │
│  │ • Prop Extract  │    │ • Smart Prompts  │               │
│  │ • Type Analysis │    │ • Realistic Data │               │
│  └─────────────────┘    └──────────────────┘               │
│           │                       │                        │
│           ▼                       ▼                        │
│  ┌─────────────────┐    ┌──────────────────┐               │
│  │  Cache Manager  │    │  Story Config    │               │
│  │                 │    │  Database        │               │
│  │ • File Hashing  │    │                  │               │
│  │ • Time-based    │    │ • JSON Storage   │               │
│  │ • Git-aware     │    │ • Version Track  │               │
│  └─────────────────┘    └──────────────────┘               │
│           │                       │                        │
│           └───────────┬───────────┘                        │
│                       ▼                                    │
│  ┌─────────────────────────────────────────────────────────┤
│  │              Vite Dev Server                            │
│  │                                                         │
│  │  • /index.json     - Story metadata (Storybook format)  │
│  │  • /iframe.html    - Component isolation                │
│  │  • /stories/*      - Individual story routes            │
│  │  • Hot Reload      - File watching & regeneration       │
│  └─────────────────────────────────────────────────────────┤
│                                                            │
│  ┌─────────────────────────────────────────────────────────┤
│  │           Existing Injection Scripts                    │
│  │                                                         │
│  │  • Element Selection  • Animation Controls              │
│  │  • PostMessage API    • Component Isolation             │
│  │  • Same Interface     • Zero Changes Needed             │
│  └─────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Enhanced Component Scanner

**Purpose**: Discover and analyze React components for story generation

**Key Features**:

- Extends existing `component-detection` system
- AST-based parsing for accurate prop extraction
- TypeScript interface analysis
- Component dependency mapping
- File modification tracking

**Implementation**:

```typescript
// lib/story-system/enhanced-component-scanner.ts
interface ComponentMetadata {
  name: string;
  filePath: string;
  props: PropDefinition[];
  exports: string[];
  dependencies: string[];
  jsxPatterns: string[];
  documentation?: string;
  lastModified: number;
  storyMetadata: {
    propTypes: Record<string, string>;
    defaultProps: Record<string, any>;
    stateVariables: string[];
    eventHandlers: string[];
    conditionalRendering: string[];
  };
}
```

### 2. AI Story Generator

**Purpose**: Use AI models to generate intelligent story configurations

**Key Features**:

- Leverages existing AI infrastructure (`@ai-sdk/anthropic`, `@ai-sdk/openai`)
- Context-aware story generation
- Realistic mock data creation
- Multiple story categories (default, interactive, edge-case, visual)
- Validation and error handling

**Story Categories**:

- **Default**: Basic usage with minimal props
- **Interactive**: Different prop combinations and states
- **Edge Cases**: Loading, error, empty states
- **Visual**: Different sizes, themes, responsive layouts

### 3. Lightweight Dev Server

**Purpose**: Serve generated stories with minimal dependencies

**Key Features**:

- Vite-based for fast HMR
- Storybook-compatible API endpoints
- Component isolation via iframe
- Dynamic story serving
- File watching for auto-regeneration

**Endpoints**:

- `/index.json` - Story metadata (Storybook format)
- `/iframe.html` - Component isolation frame
- `/stories/:component/:variation` - Individual story routes
- `/api/regenerate` - Force story regeneration

### 4. Intelligent Caching System

**Purpose**: Avoid unnecessary AI generation calls

**Cache Strategy**:

- **File-based storage** in `.fiddle-stories/` directory
- **Component fingerprinting** using content hash
- **Time-based expiration** (24 hours default)
- **Selective invalidation** when components change
- **Git-aware** cache invalidation

**Cache Structure**:

```
.fiddle-stories/
├── Button.json          # Cached stories for Button component
├── Modal.json           # Cached stories for Modal component
├── cache-manifest.json  # Cache metadata and timestamps
└── .gitignore          # Exclude from version control
```

## Implementation Steps

### Phase 1: Foundation Setup

1. Create `lib/story-system/` directory structure
2. Extend existing component detection system
3. Set up AI story generator with prompt engineering
4. Create basic caching infrastructure

### Phase 2: Core Development

1. Build enhanced component scanner
2. Implement AI story generation with validation
3. Create lightweight Vite dev server
4. Develop caching and persistence layer

### Phase 3: Integration

1. Update injection scripts (minimal changes)
2. Create CLI interface for story management
3. Add file watching and auto-regeneration
4. Test with existing components

### Phase 4: E2B Template Migration

1. Update Dockerfiles to remove Storybook
2. Modify start-server.sh scripts
3. Update package.json dependencies
4. Test full workflow in E2B environment

### Phase 5: Optimization & Polish

1. Performance optimization
2. Error handling improvements
3. Documentation and examples
4. User feedback integration

## File Structure

```
lib/story-system/
├── index.ts                      # Main entry point
├── enhanced-component-scanner.ts # Component discovery
├── ai-story-generator.ts         # AI-powered story generation
├── story-server.ts              # Vite dev server
├── cache-manager.ts             # Caching system
├── cli.ts                       # Command line interface
├── types.ts                     # TypeScript definitions
└── utils/
    ├── ast-parser.ts            # AST parsing utilities
    ├── prop-extractor.ts        # Prop type extraction
    └── story-validator.ts       # Story validation

.fiddle-stories/                 # Cache directory
├── .gitignore                   # Exclude from git
├── cache-manifest.json          # Cache metadata
└── *.json                       # Individual component caches

docs/
└── AI_STORY_SYSTEM_PLAN.md     # This document
```

## Dependencies

### Minimal Required Dependencies

```json
{
  "devDependencies": {
    "vite": "^5.3.1",
    "@vitejs/plugin-react": "^4.3.1",
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0"
  }
}
```

### Leverage Existing Dependencies

- AI Models: `@ai-sdk/anthropic`, `@ai-sdk/openai`
- File System: Node.js built-in `fs` module
- AST Parsing: Extend existing component detection logic
- TypeScript: Already configured in project

## Integration with Existing System

### Injection Script Compatibility

**Current Code (No Changes Needed)**:

```typescript
// app/api/injection-script.ts - Lines 71-81
const response = await fetch(`./index.json?t=${timestamp}`, {
  cache: "no-cache",
});
const data = await response.json();

(window.top || window.parent).postMessage(
  {
    type: "STORYBOOK_STORIES_LOADED",
    stories: Object.values(data.entries),
  },
  "*"
);
```

**Only Update Message Types**:

```typescript
// Change message types to be more generic
type: "AI_STORIES_LOADED"; // instead of 'STORYBOOK_STORIES_LOADED'
type: "FETCH_AI_STORIES"; // instead of 'FETCH_STORYBOOK_STORIES'
```

### E2B Template Updates

**Before (Storybook)**:

```dockerfile
# Install Storybook
RUN npx storybook@latest init --yes
```

**After (AI Stories)**:

```dockerfile
# No additional dependencies needed
# AI story system uses existing Node.js and AI infrastructure
```

**Script Updates**:

```bash
# start-server.sh
# Before: npm run storybook -- --port 6006
# After:  npm run stories
```

## Benefits

### 🚀 **Zero Configuration**

- No manual story writing required
- Auto-discovers all components
- Generates stories automatically

### 🧠 **AI-Powered Intelligence**

- Understands component purpose and context
- Creates realistic scenarios and mock data
- Generates edge cases automatically
- Learns from component patterns

### 📦 **Minimal Dependencies**

- Only Vite + existing AI infrastructure
- No heavy Storybook packages
- Faster builds and smaller bundle size

### ⚡ **Performance**

- Intelligent caching system
- Incremental updates only
- Fast Vite-based development server
- Background story generation

### 🔄 **Seamless Integration**

- Drop-in replacement for Storybook
- Same injection script interface
- Same iframe isolation approach
- Compatible with existing workflows

### 🛠 **Customizable**

- Tailored to specific component patterns
- Extensible prompt system
- Custom story categories
- Manual override capabilities

## Potential Challenges & Solutions

### Challenge 1: AI Generation Quality

**Issue**: AI might generate unrealistic or poor-quality stories
**Solutions**:

- Iterative prompt engineering and testing
- Validation layer for generated props
- Fallback to simple default stories
- User feedback integration for continuous improvement

### Challenge 2: Complex Component Analysis

**Issue**: Complex components with intricate prop types
**Solutions**:

- Progressive complexity handling
- Manual annotation system for complex components
- TypeScript compiler API integration
- Component-specific generation strategies

### Challenge 3: Performance at Scale

**Issue**: Large codebases with many components
**Solutions**:

- Parallel component processing
- Incremental analysis (only changed files)
- Background regeneration
- Lazy loading of story configurations

### Challenge 4: Cache Management

**Issue**: Keeping cache synchronized with code changes
**Solutions**:

- Git hook integration for cache invalidation
- File watcher for real-time updates
- Component dependency tracking
- Smart cache warming strategies

## Success Metrics

- **Dependency Reduction**: Remove all Storybook packages
- **Build Performance**: Faster development server startup
- **Story Quality**: AI-generated stories match or exceed manual ones
- **Developer Experience**: Zero-config story generation
- **Integration**: Seamless compatibility with existing injection scripts

## Next Steps

1. **Research Phase**: Validate AI prompt strategies with sample components
2. **Prototype**: Build minimal working version with 2-3 components
3. **Testing**: Verify integration with injection scripts
4. **Iteration**: Refine based on initial results
5. **Full Implementation**: Complete system development
6. **Migration**: Replace Storybook in E2B templates
7. **Documentation**: Create usage guides and examples

## Technical Implementation Details

### Component Discovery Algorithm

```typescript
// Enhanced component scanning process
class ComponentDiscoveryEngine {
  async discoverComponents(): Promise<ComponentMetadata[]> {
    // 1. File System Scan
    const componentFiles = await this.scanComponentFiles([
      "app/components/**/*.{tsx,jsx}",
      "src/components/**/*.{tsx,jsx}",
      "components/**/*.{tsx,jsx}",
    ]);

    // 2. AST Analysis
    const components = [];
    for (const file of componentFiles) {
      const ast = await this.parseToAST(file.content);
      const componentData = this.extractComponentMetadata(ast, file.path);
      components.push(...componentData);
    }

    // 3. Dependency Analysis
    const enrichedComponents = await this.analyzeDependencies(components);

    // 4. Story Relevance Scoring
    return this.scoreForStoryGeneration(enrichedComponents);
  }
}
```

### AI Story Generation Pipeline

```typescript
// AI-powered story generation workflow
class AIStoryPipeline {
  async generateStories(component: ComponentMetadata): Promise<GeneratedStoryConfig> {
    // 1. Component Analysis
    const analysis = await this.analyzeComponent(component);

    // 2. Context Building
    const context = this.buildGenerationContext(analysis);

    // 3. AI Generation
    const rawStories = await this.callAI(context);

    // 4. Validation & Enhancement
    const validatedStories = await this.validateAndEnhance(rawStories, component);

    // 5. Format for Compatibility
    return this.formatForStorybook(validatedStories);
  }

  private buildGenerationContext(analysis: ComponentAnalysis): string {
    return `
Component: ${analysis.name}
Props: ${JSON.stringify(analysis.props, null, 2)}
Usage Patterns: ${analysis.usagePatterns.join(", ")}
Dependencies: ${analysis.dependencies.join(", ")}

Generate 6-8 realistic story variations including:
1. Default state with minimal required props
2. Fully populated with realistic business data
3. Loading state (if applicable)
4. Error state (if applicable)
5. Empty/no-data state (if applicable)
6. Interactive variations with different prop combinations
7. Responsive/mobile variations
8. Accessibility-focused variations

Requirements:
- Use realistic data, not placeholder text
- Include proper TypeScript prop types
- Consider component's actual business context
- Generate edge cases that developers would actually test
    `;
  }
}
```

### Caching Strategy Details

```typescript
// Intelligent caching with multiple invalidation triggers
class AdvancedCacheManager {
  private cacheStrategies = {
    // Component-level caching
    component: {
      ttl: 24 * 60 * 60 * 1000, // 24 hours
      invalidateOn: ["file-change", "dependency-change"],
    },

    // Story-level caching
    story: {
      ttl: 7 * 24 * 60 * 60 * 1000, // 7 days
      invalidateOn: ["component-change", "ai-model-update"],
    },

    // Global cache
    global: {
      invalidateOn: ["git-branch-change", "package-json-change"],
    },
  };

  async getCacheKey(component: ComponentMetadata): string {
    const contentHash = this.hashContent(component.content);
    const depsHash = this.hashDependencies(component.dependencies);
    const propsHash = this.hashProps(component.props);

    return `${component.name}-${contentHash}-${depsHash}-${propsHash}`;
  }
}
```

### Development Workflow

```bash
# Development commands
pnpm stories              # Start AI story server
pnpm stories:generate     # Force regenerate all stories
pnpm stories:cache:clear  # Clear story cache
pnpm stories:build        # Build static story site
pnpm stories:analyze      # Analyze components without generating
```

### Integration Points

**Existing Injection Script Compatibility**:

- Maintains same `/index.json` endpoint
- Same iframe isolation approach
- Compatible postMessage API
- Same element selection interface

**E2B Template Integration**:

- Replace Storybook commands in Dockerfiles
- Update start-server.sh scripts
- Maintain same port (6006) for compatibility
- Zero configuration required

## Risk Mitigation

### Technical Risks

1. **AI Generation Inconsistency**: Implement validation layers and fallback strategies
2. **Performance Issues**: Use intelligent caching and incremental processing
3. **Complex Component Analysis**: Progressive complexity handling with manual overrides
4. **Integration Breakage**: Maintain strict API compatibility with existing systems

### Operational Risks

1. **Migration Complexity**: Implement alongside Storybook initially, then gradual migration
2. **Developer Adoption**: Provide clear migration guides and examples
3. **Maintenance Overhead**: Design for minimal ongoing maintenance requirements

## Success Criteria

- [ ] Complete removal of Storybook dependencies
- [ ] 50%+ faster development server startup
- [ ] AI-generated stories match quality of manual stories
- [ ] Zero-configuration story generation
- [ ] Seamless integration with existing injection scripts
- [ ] Successful E2B template migration
- [ ] Positive developer experience feedback

---

_This comprehensive plan provides the roadmap for implementing an innovative AI-powered component story system that will replace Storybook while providing superior functionality with minimal dependencies._
