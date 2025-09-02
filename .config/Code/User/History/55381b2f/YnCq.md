When AI operations complete, the URL doesn't actually change. What happens is:

AI completes file modifications (like updating a React component)
setupPreviewsForDetectedVariants() is called in action-runner.ts
This function clears and recreates the preview objects (lines 88-89 in previews.ts)
The Preview component's useEffect detects the activePreview object changed
Even though the URL is the same, the useEffect triggers a full iframe reload
