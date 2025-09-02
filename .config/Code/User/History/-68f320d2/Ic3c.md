# Hot Reload Implementation

This document describes the hot reload system implemented to eliminate harsh iframe refreshing during development.

## Problem

The previous system caused jarring user experience by:

- Forcing complete iframe reloads (`about:blank` → target URL)
- Losing all JavaScript state within iframes
- Causing visual flashing during development
- Making development difficult, especially during AI content generation

## Solution

Implemented a smart hot reload system that:

- Updates iframe content in-place without complete refreshes
- Preserves iframe state and user interactions
- Uses smooth reloading when full reload is necessary
- Leverages existing postMessage communication system

## Architecture

### 1. Hot Reload Handler (`app/lib/hot-reload-handler.ts`)

- Injected into all HTML files via enhanced injection system
- Handles `HOT_RELOAD_CONTENT` messages from parent window
- Supports HTML, CSS, and JavaScript hot reloading
- Preserves page state (scroll position, form data, etc.)

### 2. Hot Reload Service (`app/lib/services/hot-reload-service.ts`)

- Manages hot reload functionality across all preview iframes
- Determines when to use hot reload vs full reload
- Provides intelligent content type detection
- Handles both targeted and global updates

### 3. Enhanced Preview Component (`app/components/canvas/ui/Preview.tsx`)

- Modified `reloadPreview()` to use smart reloading
- Added `hotReloadPreview()` for in-place content updates
- Eliminates harsh `about:blank` pattern except for forced reloads
- Only reloads when URL actually changes

### 4. Preview Registry (`app/lib/stores/previewRegistry.ts`)

- Extended to support hot reload methods
- Manages communication between parent and iframe components
- Provides centralized preview control

### 5. Enhanced HTML Injection (`app/lib/e2b/html-injection.ts`)

- Automatically injects hot reload handler into HTML files
- Maintains backward compatibility with existing injection system
- Ensures all iframes have hot reload capabilities

## Usage

### Automatic Hot Reload

File saves automatically trigger appropriate reload strategy:

```typescript
// In files.ts - automatically called on file save
const reloadStrategy = await hotReloadService.handleFileSave(filePath, content);
// Returns: 'hot-reload' | 'full-reload' | 'no-reload'
```

### Manual Control

```typescript
// Hot reload specific content
previewRegistry.hotReload(nodeId, {
  contentType: "html",
  content: newHtmlContent,
  filePath: "path/to/file.html",
});

// Force full reload (for manual refresh button)
previewRegistry.reload(nodeId, true);

// Smooth reload (when URL changes)
previewRegistry.reload(nodeId, false);
```

## Content Type Support

### HTML Hot Reload

- Replaces document body content while preserving head
- Maintains scroll position and form state
- Re-executes scripts in new content
- Preserves user interactions where possible

### CSS Hot Reload

- Updates existing stylesheets in-place
- Adds new stylesheets if needed
- Removes unused styles
- No visual interruption

### JavaScript Hot Reload

- Replaces existing scripts with new versions
- Re-executes updated code
- May fallback to full reload for complex changes

## Fallback Strategy

The system gracefully falls back to full reload when:

- Hot reload fails or encounters errors
- Content changes are too complex for in-place updates
- User explicitly requests manual refresh
- File type is not supported for hot reload

## Benefits

1. **Smooth Development Experience**: No more jarring iframe flashes
2. **State Preservation**: User interactions and form data maintained
3. **Faster Iteration**: Instant content updates without full page loads
4. **Better AI Integration**: Seamless updates during AI content generation
5. **Backward Compatibility**: Existing functionality preserved

## Debugging

Hot reload activity is logged to browser console:

- `[Preview nodeId] Hot reloading: contentType filePath`
- `[Preview nodeId] Hot reload handler ready`
- `[Preview nodeId] Hot reload response: {success, contentType, filePath}`

## Configuration

Hot reload can be controlled via the service:

```typescript
import { hotReloadService } from "~/lib/services/hot-reload-service";

// Disable hot reload globally
hotReloadService.setEnabled(false);

// Force reload all previews
hotReloadService.forceReloadAll();
```

## Implementation Notes

- The system respects development server hot reload (Vite, Storybook)
- Only triggers reloads when necessary (URL changes, content updates)
- Uses postMessage for secure cross-frame communication
- Maintains existing preview registry and toolbar functionality
- Compatible with existing injection and animation systems
