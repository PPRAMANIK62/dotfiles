# Hot Reload Implementation Documentation

## Overview

This document describes the implementation of the hot reload system that eliminates jarring iframe refresh behavior and provides smooth, seamless content updates during development.

## Problem Statement

### Previous Issue

The system had a harsh reloading behavior where any file changes would trigger complete iframe refreshes. This created a jarring user experience because:

1. **Complete iframe reload**: The `reloadPreview` function in `Preview.tsx` would set iframe `src` to `'about:blank'` first, then to the target URL after 100ms
2. **Loss of state**: All iframe state (scroll position, form data, component state) was lost during reloads
3. **Visual disruption**: Users experienced a white flash and complete content replacement
4. **Development friction**: Made iterative development difficult due to constant state loss

### Previous Workflow

```
File Change → FilesStore.saveFile() → TldrawCanvas subscription → createPreviewShapes → Preview.reloadPreview() → Complete iframe reload
```

## Solution Implementation

### Architecture Overview

The hot reload system consists of three main components:

1. **Hot Reload Script** (`app/api/hot-reload-script.ts`)
2. **Hot Reload Manager** (`app/lib/hot-reload-manager.ts`)
3. **Modified Preview Component** (`app/components/canvas/ui/Preview.tsx`)

### 1. Hot Reload Script

**File**: `app/api/hot-reload-script.ts`

**Purpose**: Injected into iframes to handle hot reload updates without page refresh

**Key Features**:

- **CSS Hot Reload**: Updates stylesheets in-place by replacing `<style>` tags
- **HTML Hot Reload**: Updates DOM content while preserving scroll position and state
- **JavaScript Hot Reload**: Replaces script tags for updated JavaScript
- **Visual Feedback**: Shows status indicator for reload operations
- **Update Queue**: Processes multiple updates smoothly with debouncing
- **Fallback Support**: Falls back to full reload if hot reload fails

**Core Functions**:

```javascript
hotReloadCSS(cssContent, filePath); // Updates CSS without refresh
hotReloadHTML(htmlContent, selector); // Updates HTML content in-place
hotReloadJS(jsContent, filePath); // Updates JavaScript modules
```

## Problem Statement

### Previous Issue

The system had a harsh reloading behavior where any file changes would trigger a complete iframe reload, causing:

- Jarring user experience with visible page flashes
- Loss of current state within iframes (scroll position, form data, etc.)
- Disruptive development workflow
- Complete iframe refreshing that interrupted the development flow

### Root Cause

The `reloadPreview` function in `app/components/canvas/ui/Preview.tsx` was forcing complete iframe reloads by:

1. Setting iframe `src` to `'about:blank'`
2. Waiting 100ms
3. Setting iframe `src` to the target URL
4. This caused a complete page refresh and loss of state

## Solution Architecture

### Hot Reload System Components

#### 1. Hot Reload Script (`app/api/hot-reload-script.ts`)

- **Purpose**: Injected into iframes to handle hot reload updates
- **Features**:
  - CSS hot reloading without page refresh
  - HTML content updates with DOM diffing
  - JavaScript hot reloading
  - Visual status indicator for reload operations
  - Graceful fallback to full reload when needed
  - Preserves scroll position and user state

#### 2. Hot Reload Manager (`app/lib/hot-reload-manager.ts`)

- **Purpose**: Coordinates hot reload operations across all iframes
- **Features**:
  - Target registration/unregistration for iframes
  - File change detection and update distribution
  - Debounced updates to prevent overwhelming the browser
  - Update type determination (CSS, HTML, JS, or full reload)
  - Message passing coordination between parent and iframes

#### 3. Modified Preview Component (`app/components/canvas/ui/Preview.tsx`)

- **Changes**:
  - Added hot reload manager integration
  - Modified `reloadPreview` function to prefer hot reload over full reload
  - Added hot reload script injection on iframe load
  - Added target registration/cleanup
  - Maintained backward compatibility for forced full reloads

#### 4. Enhanced FilesStore (`app/lib/stores/files.ts`)

- **Changes**:
  - Added hot reload triggering in `saveFile` method
  - Integrated with hot reload manager to send updates
  - Only triggers hot reload when content actually changes

## Implementation Details

### Hot Reload Flow

1. **Initialization**:

   - When an iframe loads, the Preview component registers it with the hot reload manager
   - Hot reload script is injected into the iframe
   - Iframe sends `HOT_RELOAD_READY` message to parent

2. **File Change Detection**:

   - When a file is saved via `FilesStore.saveFile()`
   - Content change is detected by comparing old vs new content
   - Hot reload manager is notified with file path and new content

3. **Update Distribution**:

   - Hot reload manager determines update type based on file extension
   - Update is sent to all registered iframe targets (or specific target if specified)
   - Updates are debounced (100ms) to prevent rapid-fire updates

4. **In-Iframe Processing**:
   - Hot reload script receives update message
   - Processes update based on type (CSS/HTML/JS)
   - Updates content in-place without page refresh
   - Shows visual status indicator
   - Sends result back to parent

### Update Types

#### CSS Updates

- Removes existing style tags for the file
- Creates new style tag with updated content
- Appends to document head
- No page refresh required

#### HTML Updates

- Uses DOM diffing to update only changed elements
- Preserves scroll position and user state
- Replaces/adds/removes elements as needed
- Maintains event listeners where possible

#### JavaScript Updates

- Removes existing script tags for the file
- Creates new script tag with updated content
- Appends to document head
- May require full reload for complex changes

#### Full Reload Fallback

- Used when hot reload fails or for unsupported file types
- Maintains the original iframe refresh behavior as backup

## Previous vs Current Workflow

### Previous Workflow

1. File change detected
2. `reloadPreview()` called
3. Iframe `src` set to `'about:blank'`
4. 100ms delay
5. Iframe `src` set to target URL
6. Complete page reload with visible flash
7. Loss of all user state and scroll position

### Current Workflow

1. File change detected in `FilesStore.saveFile()`
2. Hot reload manager notified
3. Update type determined (CSS/HTML/JS)
4. Message sent to iframe(s)
5. Hot reload script processes update in-place
6. Content updated smoothly without refresh
7. User state and scroll position preserved
8. Visual indicator shows update status

## Benefits

### User Experience

- **Smooth Updates**: No visible page flashes or jarring transitions
- **State Preservation**: Scroll position, form data, and user interactions maintained
- **Visual Feedback**: Status indicator shows when updates occur
- **Faster Development**: Immediate feedback without waiting for full page loads

### Technical Benefits

- **Efficient**: Only updates changed content, not entire page
- **Reliable**: Fallback to full reload when hot reload fails
- **Scalable**: Works across multiple iframes simultaneously
- **Maintainable**: Clean separation of concerns with modular architecture

## Configuration and Usage

### Enabling/Disabling Hot Reload

```javascript
// Enable hot reload for all targets
hotReloadManager.enable();

// Disable hot reload (falls back to full reload)
hotReloadManager.disable();
```

### Manual Hot Reload

```javascript
// Trigger hot reload for specific file
hotReloadManager.updateFile("/path/to/file.css", newContent);

// Force full reload for specific target
hotReloadManager.forceReload("preview-0");
```

### Target Management

```javascript
// Register iframe for hot reload
hotReloadManager.registerTarget(nodeId, iframeElement);

// Unregister iframe
hotReloadManager.unregisterTarget(nodeId);
```

## Error Handling

### Graceful Degradation

- If hot reload script injection fails, falls back to full reload
- If hot reload update fails, automatically triggers full reload
- Network errors or CORS issues handled gracefully

### Debugging

- Console logging for all hot reload operations
- Visual status indicators in iframes
- Error messages sent back to parent for monitoring

## Future Enhancements

### Potential Improvements

1. **Smart Diffing**: More sophisticated DOM diffing for HTML updates
2. **Module Hot Reload**: Support for ES6 module hot replacement
3. **State Persistence**: Save and restore component state across updates
4. **Selective Updates**: Update only specific components rather than entire files
5. **Performance Monitoring**: Track hot reload performance and optimization

### Extensibility

The system is designed to be extensible with:

- Custom update handlers for specific file types
- Plugin system for framework-specific hot reload logic
- Configuration options for different development environments

## Conclusion

The hot reload implementation successfully eliminates the jarring iframe refresh behavior while maintaining reliability and providing a smooth development experience. The system preserves user state, provides immediate feedback, and gracefully handles edge cases with fallback mechanisms.
