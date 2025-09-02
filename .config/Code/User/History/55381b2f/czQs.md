# Iframe Refresh Problem & Solution

## Problem Description

When AI operations (spot edit, animate) completed, iframes were performing full refreshes instead of smooth hot reloads, causing:

- **Loss of user state**: Scroll position, form data, and user interactions were lost
- **Jarring visual experience**: Blank page flashes during reload
- **Poor developer experience**: Disrupted workflow during AI-assisted development

## Root Cause Analysis

### The Issue Flow

When AI operations complete, the URL doesn't actually change. What happens is:

1. **AI completes file modifications** (like updating a React component)
2. **`setupPreviewsForDetectedVariants()` is called** in `action-runner.ts`
3. **This function clears and recreates the preview objects** (lines 88-89 in `previews.ts`):
   ```
   // This was causing the problem:
   this.#availablePreviews.clear();
   this.previews.set([]);
   ```
4. **The Preview component's useEffect detects the `activePreview` object changed**
5. **Even though the URL is the same, the useEffect triggers a full iframe reload**

### Two-Layer Problem

1. **Immediate Cause**: Preview component's useEffect triggering full iframe reloads via `iframe.src` changes
2. **Root Cause**: Unnecessary clearing and recreation of preview objects after AI operations

## Technical Implementation Details

### Hot Reload Flow

**Before**:

```
AI completes → setupPreviewsForDetectedVariants() → clears previews →
recreates previews → Preview useEffect triggers → iframe.src = newUrl →
FULL RELOAD
```

**After**:

```
AI completes → setupPreviewsForDetectedVariants() → skips if previews exist →
no useEffect trigger → NO RELOAD
```

**Or if useEffect does trigger**:

```
Preview useEffect → detects existing iframe → attemptHotReload() →
SMOOTH UPDATE → fallback to full reload only if needed
```

### Hot Reload Strategies

1. **Storybook Content**: Uses Storybook's built-in HMR mechanisms
2. **HTML Content**: Fetches new content and updates DOM in-place
3. **State Preservation**: Maintains scroll position, form data, and JavaScript state

## Results

✅ **No more iframe reloads after AI operations** - Main issue resolved
✅ **Preserves user state** - Scroll position, form data, interactions maintained
✅ **Simplified for modern projects** - No unnecessary variant detection overhead
✅ **Backward compatible** - Legacy projects can still use variants if needed
✅ **Graceful fallback** - If hot reload fails, falls back to full reload
✅ **Performance improvement** - Avoids unnecessary preview object recreation

## Key Files Modified

- `app/components/canvas/ui/Preview.tsx` - Hot reload logic and smart detection
- `app/lib/stores/previews.ts` - Simplified preview setup, prevent unnecessary recreation
- `app/lib/hot-reload-handler.ts` - Hot reload handler script (new file)

## Legacy vs Modern Projects

- **Modern React/Next.js projects**: Use simplified single preview setup without variants
- **Legacy projects**: Continue to use variant system if needed
- **Automatic detection**: System automatically chooses appropriate approach
