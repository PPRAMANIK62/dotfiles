# Hot Reload Testing Guide

## How to Test the Hot Reload Implementation

### Prerequisites

1. Start the development server: `pnpm run dev`
2. Open the application in your browser
3. Create or open a project with preview iframes

### Test Scenarios

#### 1. CSS Hot Reload Test

1. Create a CSS file or modify an existing one
2. Make changes to styles (e.g., change colors, fonts, spacing)
3. Save the file
4. **Expected Result**: Styles should update immediately without iframe refresh
5. **Visual Indicator**: Blue status indicator should appear briefly in the iframe

#### 2. HTML Hot Reload Test

1. Create or modify an HTML file
2. Change content, add/remove elements
3. Save the file
4. **Expected Result**: HTML content should update in-place, preserving scroll position
5. **Visual Indicator**: Purple status indicator should appear briefly in the iframe

#### 3. JavaScript Hot Reload Test

1. Create or modify a JavaScript file
2. Change functionality, add console logs, modify behavior
3. Save the file
4. **Expected Result**: JavaScript should reload and execute new code
5. **Visual Indicator**: Orange status indicator should appear briefly in the iframe

#### 4. Fallback Test

1. Make changes to unsupported file types
2. Save the file
3. **Expected Result**: Should fall back to full iframe reload (traditional behavior)

#### 5. Error Handling Test

1. Introduce syntax errors in files
2. Save the file
3. **Expected Result**: Should gracefully handle errors and potentially fall back to full reload

### Visual Indicators

The hot reload system provides visual feedback:

- **Green**: Hot reload ready
- **Blue**: CSS updated
- **Purple**: HTML updated
- **Orange**: JavaScript updated
- **Red**: Update failed

### Console Logging

Check browser console for hot reload activity:

- Hot reload registration messages
- Update success/failure messages
- Fallback notifications

### Manual Testing Steps

1. **State Preservation Test**:
   - Fill out a form in the iframe
   - Scroll to a specific position
   - Make file changes
   - Verify form data and scroll position are preserved

2. **Multiple Iframe Test**:
   - Open multiple preview iframes
   - Make file changes
   - Verify all iframes update simultaneously

3. **Toolbar Reload Test**:
   - Use the reload button in the preview toolbar
   - Should attempt hot reload first, fall back to full reload if needed

### Troubleshooting

If hot reload isn't working:

1. Check browser console for errors
2. Verify iframe is registered with hot reload manager
3. Check if hot reload script was injected successfully
4. Ensure file changes are being detected by FilesStore

### Performance Testing

Monitor performance during hot reload:

- Updates should be near-instantaneous
- No visible flashing or disruption
- Smooth transitions between updates
- Minimal CPU/memory usage

### Comparison with Previous Behavior

**Before Hot Reload**:

- Complete iframe refresh with white flash
- Loss of all state (scroll, form data, etc.)
- Visible disruption and delay
- Jarring user experience

**After Hot Reload**:

- Smooth, in-place updates
- State preservation
- Visual continuity
- Immediate feedback
- Professional development experience
