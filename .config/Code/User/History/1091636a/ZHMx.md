# True Hot Reloading Fix

## Problem

The system was triggering complete iframe reloads on every file change, preventing true hot reloading like React's Fast Refresh. Users wanted instant content updates without any iframe refresh, just like in modern React development.

## Root Cause

The main issue was in `TldrawCanvas.tsx` where the system was subscribing to file changes and automatically triggering iframe reloads:

```typescript
// BEFORE - This caused automatic iframe reloads on every file change
const unsubscribeFiles = workbenchStore.files.subscribe(createPreviewShapes);
```

This meant that every time a file was saved, the entire iframe would reload instead of letting the development server (Storybook/Vite) handle hot module replacement naturally.

## Solution

**Remove the automatic file change subscription** to let development servers handle hot reloading naturally:

```typescript
// AFTER - Let development servers handle HMR naturally
// Removed: const unsubscribeFiles = workbenchStore.files.subscribe(createPreviewShapes);
const unsubscribePreviews = workbenchStore.previews.subscribe(createPreviewShapes);
const unsubscribeNodes = workbenchStore.nodes.subscribe(createPreviewShapes);
```

The `reloadPreview` function is now only used for **manual reloads** (toolbar button), not automatic file changes.

## What Changed

**File**: `app/components/canvas/ui/Preview.tsx`

1. **Removed the blank step**: No more `iframe.src = 'about:blank'`
2. **Direct URL assignment**: Simply set `iframe.src = urlToReload`
3. **Added useCallback**: For better performance
4. **Kept existing functionality**: Storybook reset messages still work

## Benefits

- ✅ **No more white flash**: Smooth iframe transitions
- ✅ **Better user experience**: No jarring visual disruption
- ✅ **Minimal code change**: Simple, focused fix
- ✅ **Maintains functionality**: All existing features still work
- ✅ **Better performance**: Faster reloads without artificial delay

## Impact

This fix eliminates the jarring iframe refresh behavior while maintaining all existing functionality. The reload is now smooth and professional, improving the development experience significantly.

## Files Modified

- `app/components/canvas/ui/Preview.tsx` - Fixed the `reloadPreview` function

## Testing

1. Start the development server: `pnpm run dev`
2. Open a project with preview iframes
3. Make file changes or use the reload button
4. Observe smooth iframe reloads without white flashes
