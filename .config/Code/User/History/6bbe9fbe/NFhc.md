# Environment Separation Plan

## Current Problem Analysis

The system currently has confusing mixed logic between different project environments:

### Issues Identified:

1. **Mixed Environment Logic**: Next.js+Storybook, React+Storybook, and legacy JavaScript projects with variants all share the same codebase with complex conditionals
2. **Hardcoded Project Dependencies**: Template selection uses hardcoded project IDs instead of detecting project type
3. **Variant System Misuse**: Variants are designed for legacy projects but referenced in Storybook projects
4. **Preview Setup Chaos**: Complex conditional logic trying to handle both Storybook and variant-based previews
5. **Port Management Issues**: Inconsistent port strategies causing conflicts
6. **Action Runner Confusion**: No clear distinction between different project types in action handling

## Proposed Clean Architecture

### Project Types & Port Configuration

| Project Type            | Template                  | Port                    | Preview Strategy  | File Structure                   |
| ----------------------- | ------------------------- | ----------------------- | ----------------- | -------------------------------- |
| **Next.js + Storybook** | `fiddle-template`         | **3000**                | Storybook Stories | Standard Next.js + `.storybook/` |
| **React + Storybook**   | `fiddle-template-react`   | **5173**                | Storybook Stories | Vite React + `.storybook/`       |
| **Legacy Variants**     | `fiddle-template-vanilla` | Check from the codebase | Multiple Variants | `variant1/`, `variant2/`, etc.   |

### Key Decisions:

- **Demo projects**: Keep hardcoded project IDs unchanged
- **New projects**: All use React template by default
- **No variants** in Storybook projects - only stories
- **Isolated variant system** for legacy projects only

## Implementation Architecture

### 1. Project Type Detection System

```typescript
enum ProjectType {
  NEXTJS_STORYBOOK = 'nextjs-storybook', // Next.js + Storybook (port 3000)
  REACT_STORYBOOK = 'react-storybook', // React + Storybook (port 5173)
  LEGACY_VARIANTS = 'legacy-variants' // Legacy JS with variants (ports 6007+)
}

interface ProjectConfig {
  type: ProjectType;
  templateName: string;
  defaultPort: number;
  previewStrategy: 'storybook' | 'variants';
  fileStructure: 'storybook' | 'variants';
  hasVariants: boolean;
  hasStories: boolean;
}
```

### 2. Environment Managers

#### **StorybookEnvironment** (Next.js & React)

- Handles Storybook integration
- Single port preview (3000 for Next.js, 5173 for React)
- Story-based component development
- No variant logic

#### **VariantEnvironment** (Legacy Projects)

- Handles variant creation and management
- Multiple port previews (6007, 6008, 6009...)
- Variant-based development
- No Storybook integration

### 3. File Structure Organization

```
app/lib/
├── project-types/
│   ├── index.ts                 # ProjectTypeManager & detection
│   ├── detector.ts              # Project type detection logic
│   ├── config.ts                # Project configurations
│   └── types.ts                 # TypeScript interfaces
├── environments/
│   ├── index.ts                 # Environment factory
│   ├── base.ts                  # Base environment interface
│   ├── storybook.ts             # Storybook environment (Next.js + React)
│   └── variants.ts              # Variants environment (legacy only)
├── preview-strategies/
│   ├── index.ts                 # Preview strategy factory
│   ├── storybook.ts             # Single port Storybook previews
│   └── variants.ts              # Multi-port variant previews
└── runtime/action-runners/
    ├── index.ts                 # Action runner factory
    ├── storybook.ts             # Storybook-specific actions
    └── variants.ts              # Variant-specific actions
```

## Detection Rules

### Project Type Detection Logic:

```typescript
const detectionRules = {
  NEXTJS_STORYBOOK: (files) =>
    hasFile(files, '.storybook/main.ts')
    && hasFile(files, 'next.config.js'),

  REACT_STORYBOOK: (files) =>
    hasFile(files, '.storybook/main.ts')
    && hasFile(files, 'vite.config.js')
    && !hasFile(files, 'next.config.js'),

  LEGACY_VARIANTS: (files) =>
    hasVariantDirectories(files)
    && !hasFile(files, '.storybook/main.ts')
};
```

### Template Selection Logic:

```typescript
function getTemplateForProject(projectType: ProjectType): string {
  // Keep demo projects unchanged
  if (isDemoProject(projectId)) {
    return getDemoTemplate(projectId);
  }

  // Use project type for template selection
  switch (projectType) {
    case ProjectType.NEXTJS_STORYBOOK:
      return 'fiddle-template';
    case ProjectType.REACT_STORYBOOK:
      return 'fiddle-template-react';
    case ProjectType.LEGACY_VARIANTS:
      return 'fiddle-template-vanilla';
  }
}
```

## Migration Strategy

### Phase 1: Core Architecture (Week 1)

1. Create project type detection system
2. Implement environment managers
3. Design preview strategies

### Phase 2: Integration (Week 2)

4. Refactor E2B template selection
5. Update preview system
6. Create environment-specific action runners

### Phase 3: Workbench Integration (Week 3)

7. Update workbench store to use new architecture
8. Implement backward compatibility layer
9. Create vanilla/legacy E2B template

### Phase 4: Testing & Validation (Week 4)

10. Test all environment types
11. Validate demo projects still work
12. Performance testing and optimization

## Benefits

### 1. **Clear Separation of Concerns**

- Each environment handles only its specific logic
- No more mixed conditionals based on project IDs
- Easier to understand and maintain

### 2. **Scalability**

- Easy to add new project types (Vue, Svelte, Angular)
- Environment-specific optimizations
- Modular architecture allows independent updates

### 3. **Better Developer Experience**

- Clear error messages specific to environment
- Environment-appropriate tooling and features
- Consistent behavior within each project type

### 4. **Maintainability**

- Single responsibility principle
- Testable components
- Clear interfaces and contracts

## Backward Compatibility

### Demo Projects Protection:

- Keep hardcoded project IDs (`"516"`, `"545"`, `"546"`) unchanged
- Maintain existing demo content and behavior
- No changes to demo-specific logic

### Migration Safety:

- Implement detection fallbacks
- Gradual migration with compatibility layer
- Extensive testing before removing old logic

## Next Steps

1. **Start with Project Type Detection**: Create the foundation for detecting project types
2. **Implement Environment Managers**: Build the core environment separation
3. **Refactor Preview System**: Clean up the preview logic
4. **Update Integration Points**: Modify workbench and action runners
5. **Test Thoroughly**: Ensure all environments work correctly

This architecture will eliminate the current confusion and provide a solid foundation for future development while maintaining backward compatibility for existing projects.
