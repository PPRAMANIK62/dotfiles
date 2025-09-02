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

**File**: `app/lib/stores/previews.ts` (lines 81-84)

Added check to prevent clearing existing previews:

```typescript
// Check if previews are already set up to avoid unnecessary recreation
// This prevents jarring iframe reloads after AI operations
if (this.#availablePreviews.size > 0) {
  logger.debug("Previews already set up, skipping recreation to avoid iframe reloads");
  return this.previews.get();
}
```

### 2. Hot Reload Layer - Smart Iframe Updates

**File**: `app/components/canvas/ui/Preview.tsx` (lines 53-78, 179-186)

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

- Detects loaded iframe: `contentWindow && src && src !== "about:blank" && src !== targetUrl`
- Sends `HOT_RELOAD_REQUEST` postMessage to iframe
- Waits 500ms for response before fallback
- Falls back to full reload only if hot reload fails

## Legacy vs Modern Projects

- **Modern React/Next.js projects**: Use simplified single preview setup without variants
- **Legacy projects**: Continue to use variant system if needed
- **Automatic detection**: System automatically chooses appropriate approach
