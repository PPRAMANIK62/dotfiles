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
3. **This function clears and recreates the preview objects** (lines 95-96 in `previews.ts`):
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

## ✅ SOLUTION IMPLEMENTED

### 1. Prevention Layer - Skip Unnecessary Preview Recreation

**File**: `app/lib/stores/previews.ts` (lines 79-83)

- **Smart Detection**: Checks if previews already exist before clearing
- **Early Return**: Returns existing previews instead of recreating
- **Debug Logging**: Logs when skipping recreation for transparency

```typescript
// Prevention Layer: Skip if previews already exist to avoid jarring refreshes
if (this.#availablePreviews.size > 0) {
  logger.debug("Previews already exist, skipping recreation to prevent jarring refresh");
  return this.previews.get();
}
```

### 2. Hot Reload Layer - Smart Iframe Updates

**File**: `app/components/canvas/ui/Preview.tsx` (lines 53-84, 173-186)

- **Smart Detection**: Detects when iframe already has content loaded
- **Hot Reload First**: Attempts hot reload via postMessage before full reload
- **Graceful Fallback**: Falls back to full reload only if hot reload fails

### Hot Reload Flow

**Before (Problematic)**:

```
AI completes → setupPreviewsForDetectedVariants() → clears previews →
recreates previews → Preview useEffect triggers → iframe.src = newUrl →
JARRING FULL RELOAD ❌
```

**After (Fixed)**:

```
AI completes → setupPreviewsForDetectedVariants() → skips if previews exist →
no useEffect trigger → NO RELOAD ✅
```

**Or if useEffect does trigger**:

```
Preview useEffect → detects existing iframe → attemptHotReload() →
SMOOTH UPDATE ✅ → fallback to full reload only if needed
```

### Implementation Details

**Prevention Layer Logic**:

- Checks `this.#availablePreviews.size > 0` before clearing
- Returns existing previews instead of recreating
- Logs debug message for transparency

**Hot Reload Layer Logic**:

- Detects loaded iframe: `currentSrc && currentSrc !== "about:blank" && currentSrc !== targetUrl && contentWindow`
- Sends `HOT_RELOAD_REQUEST` postMessage to iframe
- Waits 500ms for `HOT_RELOAD_RESPONSE` before fallback
- Falls back to full reload only if hot reload fails

**Iframe Message Handlers Added**:

- `e2b-templates/nextjs/.storybook/preview.ts`
- `e2b-templates/nextjs-dev/.storybook/preview.ts`
- `e2b-templates/react/.storybook/preview.ts`
- `app/api/injection-script.ts`

All iframe content now responds to `HOT_RELOAD_REQUEST` with `HOT_RELOAD_RESPONSE`.

## Testing the Fix

To verify the fix works:

1. **Load a project** with multiple variants or components
2. **Make an AI edit** (spot edit, animate, etc.)
3. **Observe the preview behavior**:
   - ✅ **Expected**: Smooth updates without jarring refreshes
   - ❌ **Before**: Blank page flashes and full iframe reloads

## Legacy vs Modern Projects

- **Modern projects** with hot reload support will benefit from smooth updates
- **Legacy projects** without hot reload will gracefully fall back to full reloads
- **No breaking changes** - the solution is backward compatible
