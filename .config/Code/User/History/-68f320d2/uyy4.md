# Hot Reload Implementation

This document describes the hot reload system implemented to replace the harsh iframe reloading behavior with smooth, seamless updates.

## Problem Solved

The original system used a harsh reload approach that:

- Set iframe src to `'about:blank'` first
- Then changed it to the target URL after a timeout
- Caused complete iframe refreshes and state loss
- Created jarring visual disruption for users

## Solution Overview

Implemented a progressive hot reload system with three fallback strategies:

1. **Hot Reload** - Leverages dev server HMR capabilities via postMessage
2. **Soft Reload** - Direct src change with cache busting (no about:blank)
3. **Harsh Reload** - Original behavior as last resort

## Components Implemented

### 1. Hot Reload Manager (`app/lib/stores/hotReloadManager.ts`)

- Centralized coordinator for all iframe hot reloads
- Manages preview instances and their reload capabilities
- Implements progressive reload strategies with timeouts and retries
- Detects HMR support based on URL patterns (localhost, Vite, Storybook, etc.)

### 2. Enhanced Preview Component (`app/components/canvas/ui/Preview.tsx`)

- Replaced harsh `reloadPreview()` with smooth hot reload
- Registers iframes with hot reload manager
- Handles hot reload success/failure messages
- Maintains backward compatibility

### 3. File Change Detection (`app/lib/stores/files.ts`)

- Automatically triggers hot reloads when files are saved
- Only triggers for actual content changes
- Uses small delay to ensure file is fully written
- Eliminates need for manual refreshes

### 4. PostMessage Communication

- Added `HOT_RELOAD_REQUEST` message type
- Added `HOT_RELOAD_SUCCESS` and `HOT_RELOAD_FAILED` response types
- Enhanced message handlers in Preview component

### 5. Injection Script Enhancement (`app/api/injection-script.ts`)

- Added `handleHotReloadRequest()` function
- Detects and works with multiple HMR systems:
  - Vite HMR (`window.__vite__.hot`)
  - Webpack HMR (`module.hot`)
  - Storybook HMR (`window.__STORYBOOK_ADDONS_CHANNEL__`)
- Graceful fallback when no HMR is available

### 6. Preview Registry Enhancement (`app/lib/stores/previewRegistry.ts`)

- Added `hotReload()` method alongside existing `reload()`
- Integrates with hot reload manager for consistent behavior

## How It Works

### Automatic Hot Reload Flow

1. User saves a file in the editor
2. `FilesStore.saveFile()` detects content change
3. Hot reload manager triggers `hotReloadAll()` after 100ms delay
4. For each registered iframe:
   - Sends `HOT_RELOAD_REQUEST` postMessage
   - Injection script attempts HMR with dev server
   - If HMR succeeds, sends `HOT_RELOAD_SUCCESS`
   - If HMR fails, sends `HOT_RELOAD_FAILED`
   - Manager falls back to soft reload if needed

### Manual Reload Flow

1. User clicks reload button in preview toolbar
2. `reloadPreview()` calls `hotReloadManager.hotReload()`
3. Same progressive strategy: hot → soft → harsh

### Progressive Fallback Strategy

```
Hot Reload (postMessage + HMR)
    ↓ (if fails or times out)
Soft Reload (direct src change)
    ↓ (if fails)
Harsh Reload (about:blank → target URL)
```

## Benefits

1. **Smooth Updates**: Content updates in-place without losing iframe state
2. **Automatic**: No manual refresh needed when files change
3. **Fast**: Leverages dev server HMR for instant updates
4. **Reliable**: Multiple fallback strategies ensure updates always work
5. **Backward Compatible**: Harsh reload still available as last resort
6. **State Preservation**: Iframe state maintained during hot reloads

## Testing

Comprehensive test suite covers:

- Preview registration/unregistration
- HMR support detection
- Progressive fallback strategies
- Timeout handling
- Error scenarios

All tests pass, confirming the system works reliably.

## Usage

The hot reload system is automatically active. When you:

- Save files in the editor → Automatic hot reload
- Click reload button → Progressive hot reload
- Use preview toolbar → Smooth updates

No configuration needed - the system automatically detects the best reload strategy for each iframe.
