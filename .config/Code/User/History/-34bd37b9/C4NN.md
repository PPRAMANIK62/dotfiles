# Hot Reload Solution - Proper Implementation

## Problem Analysis

The user wanted true hot reloading (like React Fast Refresh) where file changes appear instantly without iframe reloads. The challenge was:

1. **Initial Setup**: Preview iframes need to be created when projects load
2. **File Changes**: Should use development server HMR, not iframe reloads

## Solution Architecture

### Two Separate Functions

#### 1. `createPreviewShapes()` - Initial Setup Only

- **Purpose**: Creates preview shapes when needed (first load, new projects, etc.)
- **Triggers**:
  - `workbenchStore.previews.subscribe()` - when new preview URLs are available
  - `workbenchStore.nodes.subscribe()` - when new Storybook stories are detected
  - Initial timeout calls for setup

#### 2. `handleFileChanges()` - File Change Handler

- **Purpose**: Handles file changes without recreating preview shapes
- **Behavior**: Does nothing - lets development server handle HMR naturally
- **Triggers**: `workbenchStore.files.subscribe()` - when files change

## Implementation Details

### File: `app/components/canvas/TldrawCanvas.tsx`

```typescript
// Initial setup function - creates preview shapes when needed
function createPreviewShapes() {
  // Creates preview shapes for new projects, Storybook stories, etc.
  // Only runs when previews/nodes change, not on file changes
}

// File change handler - lets dev server handle HMR
function handleFileChanges() {
  // File changes are handled by development server HMR
  // No need to recreate preview shapes or reload iframes
  // This allows React Fast Refresh and Storybook HMR to work naturally
}

// Subscriptions
const unsubscribeFiles = workbenchStore.files.subscribe(handleFileChanges);
const unsubscribePreviews = workbenchStore.previews.subscribe(createPreviewShapes);
const unsubscribeNodes = workbenchStore.nodes.subscribe(createPreviewShapes);
```

### File: `app/components/canvas/ui/Preview.tsx`

The `reloadPreview()` function is now only used for manual reloads (toolbar button):

```typescript
// Manual reload function - only used for user-initiated reloads
// Hot reloading for AI file edits happens automatically via dev server
function reloadPreview() {
  // Simple reload without the jarring blank step
  iframeRef.current.src = urlToReload;
}
```

## How It Works

### Initial Project Load

1. `createPreviewShapes()` runs to set up preview iframes
2. Iframes load and connect to development servers (Storybook on port 6006)
3. Development servers start their HMR systems

### File Changes (The Magic)

1. User makes file changes
2. `handleFileChanges()` is called but does nothing
3. Development server (Storybook/Vite) detects file changes
4. **HMR kicks in naturally** - content updates instantly without iframe reload
5. User sees React Fast Refresh behavior

### Manual Reloads

1. User clicks reload button in toolbar
2. `reloadPreview()` is called
3. Iframe reloads cleanly (no white flash)

## Benefits

✅ **True Hot Reloading**: Like React Fast Refresh - instant updates without page refresh
✅ **Initial Setup Works**: Preview iframes are created properly on project load  
✅ **State Preservation**: Form data, scroll position, component state maintained
✅ **No Visual Disruption**: No flashes, no reloads, just smooth content updates
✅ **Natural Development**: Works exactly like modern React development
✅ **Manual Override**: Reload button available when needed
✅ **Separation of Concerns**: Setup vs file changes handled separately

## Testing

1. **Initial Setup Test**:
   - Open a new project
   - Verify preview iframes are created
   - Verify they connect to development servers

2. **Hot Reload Test**:
   - Make changes to React components, CSS, or other files
   - Verify content updates instantly without iframe refresh
   - Verify state is preserved (scroll position, form data, etc.)

3. **Manual Reload Test**:
   - Use toolbar reload button
   - Verify smooth reload without white flash

## Key Insight

The solution separates **initial setup** (which needs to create iframes) from **file changes** (which should use natural HMR). This gives you the best of both worlds:

- Proper iframe creation when needed
- True hot reloading for development

This is the correct architectural approach for modern development workflows.
