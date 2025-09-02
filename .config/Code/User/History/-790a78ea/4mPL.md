# E2B Sandbox Integration Library

This directory contains the core E2B (Execute to Build) sandbox integration for the Fiddle application. E2B provides secure, isolated cloud environments for executing AI-generated code safely.

## Overview

The E2B integration enables the Fiddle application to:

- Execute AI-generated code in secure, isolated sandboxes
- Provide live previews of React/Next.js applications
- Manage multiple project-specific sandbox instances
- Handle HTML injection for dynamic script execution
- Maintain persistent sessions across browser refreshes

## Architecture

```
app/lib/e2b/
├── index.ts           # Main E2B sandbox management
├── sessions.ts        # Session persistence and management
├── html-injection.ts  # HTML script injection system
└── e2b-runner.ts     # Action execution runner
```

## Core Components

### 1. Main Sandbox Manager (`index.ts`)

The primary interface for E2B sandbox operations.

#### Key Functions:

**`getE2BSandbox(): Promise<Sandbox>`**

- Returns the sandbox instance for the current project
- Automatically handles session restoration and creation
- Manages project-specific sandbox instances

**`getTemplateForProject(projectId: string): string`**

- Determines which E2B template to use based on project ID
- Projects 546, 516, and "demo-storybook" use `fiddle-template`
- All other projects use `fiddle-template-react`

**`writeFile(path: string, content: string): Promise<void>`**

- Writes files to the sandbox filesystem
- Automatically processes HTML files to add injection listeners
- Normalizes file paths to `/home/user/` directory
- Creates directory structure as needed

**`getPreviewUrl(port: number = 6006): Promise<string>`**

- Returns the public URL for accessing the sandbox application
- Default port 6006 is used for Storybook

**`restartE2BSandbox(): Promise<Sandbox>`**

- Completely restarts the sandbox for the current project
- Clears all session data and creates a fresh instance

#### Template Configuration:

- **Production**: `fiddle-template` (ID: xw9stuqjvw5mry0sedit)
- **Demo Mode**: `fiddle-template-test-2` (ID: e6aindvn8hxtc8rlrs9t)
- **React Projects**: `fiddle-template-react` (ID: epmpxlf5rw0sk5aip46f)

### 2. Session Management (`sessions.ts`)

Handles persistent sandbox sessions using browser localStorage.

#### Key Features:

**Session Persistence**

- Sessions are stored in localStorage with project-specific keys
- Sessions expire after 30 minutes (`SESSION_EXPIRY_HOURS = 0.5`)
- Automatic cleanup of expired sessions

**Session Validation**

- Validates that stored sandbox instances are still running
- Handles template mismatches and project ID changes
- Graceful fallback to new sandbox creation

#### Key Functions:

**`saveSandboxSession(sandboxId: string, projectId: string): void`**

- Stores sandbox session data in localStorage
- Includes creation time, expiry, and template information

**`loadSandboxSession(projectId: string): SandboxSession | null`**

- Retrieves and validates stored session data
- Returns null for expired or invalid sessions

**`validateSandboxSession(sandboxId: string): Promise<boolean>`**

- Checks if a sandbox is still running and accessible
- Used before attempting to reconnect to existing sessions

### 3. HTML Injection System (`html-injection.ts`)

Enables dynamic script injection into HTML files for live updates.

#### Injection Mechanism:

The system automatically adds a message listener to HTML files:

```javascript
window.addEventListener('message', (event) => {
  if (event.data?.type === 'FIDDLE_INJECT_SCRIPT') {
    try {
      const script = document.createElement('script');
      script.textContent = event.data.script;
      document.head.appendChild(script);
      console.log('Injected script executed');
    } catch (err) {
      console.error('Failed to execute injected script:', err);
    }
  }
});
```

#### Key Functions:

**`processHTMLFile(filePath: string, content: string): string`**

- Automatically called when writing HTML files
- Adds injection listener if not already present

**`ensureInjectionListener(htmlContent: string): string`**

- Intelligently injects the listener script into HTML
- Handles various HTML structures (with/without head tags)
- Preserves existing content structure

### 4. Action Runner (`e2b-runner.ts`)

Provides a high-level interface for executing actions in the sandbox.

#### Action Types:

```typescript
type FileAction = {
  type: "file";
  filePath: string;
  content: string;
};

type ShellAction = {
  type: "shell";
  content: string;
};
```

#### Key Features:

**`E2BRunner` Class**

- Handles both file operations and shell commands
- Provides callbacks for output and error handling
- Includes convenience methods for common operations

**`startDevServer(command?: string): Promise<string>`**

- Installs dependencies and starts development server
- Returns the preview URL once server is ready
- Default command: `npm run dev`

## Usage Examples

### Basic Sandbox Operations

```typescript
import { getE2BSandbox, getPreviewUrl, writeFile } from '~/lib/e2b';

// Get sandbox instance
const sandbox = await getE2BSandbox();

// Write a React component
await writeFile('src/components/Button.tsx', `
export default function Button() {
  return <button>Click me!</button>;
}
`);

// Get preview URL
const previewUrl = await getPreviewUrl();
console.log('Preview at:', previewUrl);
```

### Using the Action Runner

```typescript
import { createE2BRunner } from '~/lib/e2b/e2b-runner';

const runner = createE2BRunner({
  onOutput: (data) => console.log('Output:', data),
  onError: (error) => console.error('Error:', error)
});

// Write files and start server
await runner.runAction({
  type: 'file',
  filePath: 'package.json',
  content: JSON.stringify({ name: 'my-app' })
});

await runner.runAction({
  type: 'shell',
  content: 'npm install'
});

const previewUrl = await runner.startDevServer();
```

### Session Management

```typescript
import {
  clearSandboxSession,
  getAllSandboxSessions,
  getCurrentProjectId
} from '~/lib/e2b/sessions';

// Get current project
const projectId = getCurrentProjectId();

// Clear session for restart
clearSandboxSession(projectId);

// Debug: View all sessions
const allSessions = getAllSandboxSessions();
console.log('Active sessions:', allSessions);
```

## Environment Configuration

### Required Environment Variables:

- `VITE_E2B_API_KEY`: Your E2B API key from [e2b.dev/dashboard](https://e2b.dev/dashboard)

### Template Selection Logic:

The system automatically selects the appropriate template based on:

1. **Demo Mode**: Uses test template for development
2. **Project ID**: Specific projects use the main fiddle template
3. **Default**: New projects use the React template

## Error Handling

The system includes comprehensive error handling:

- **Connection Failures**: Automatic fallback to new sandbox creation
- **Session Expiry**: Graceful cleanup and new session creation
- **Template Mismatches**: Automatic session invalidation
- **File Operations**: Detailed error logging and path normalization

## Performance Considerations

- **Session Reuse**: Existing sandboxes are reused when possible
- **Lazy Loading**: Sandboxes are created only when needed
- **Project Isolation**: Each project maintains its own sandbox instance
- **Memory Management**: Expired sessions are automatically cleaned up

## Security Features

- **Isolated Execution**: All code runs in secure E2B sandboxes
- **Path Normalization**: File paths are sanitized and normalized
- **Session Validation**: Regular checks ensure sandbox integrity
- **Template Verification**: Sessions are invalidated on template changes

## Related Documentation

- [E2B Templates Documentation](../../../e2b-templates/README.md)
- [E2B Official Documentation](https://e2b.dev/docs)
- [Storybook Integration Guide](https://storybook.js.org/docs)

## Troubleshooting

### Common Issues:

1. **Sandbox Creation Fails**
   - Check E2B API key configuration
   - Verify template availability
   - Check network connectivity

2. **Session Not Persisting**
   - Ensure localStorage is available
   - Check for browser privacy settings
   - Verify session expiry settings

3. **File Write Failures**
   - Check file path format
   - Verify sandbox is running
   - Review error logs for details

4. **Preview URL Not Working**
   - Ensure development server is started
   - Check port configuration (default: 6006)
   - Verify template includes server startup script

## Advanced Features

### File System Operations

**`listFilesRecursive(basePath?: string): Promise<{files: Array<{path: string; type: "file" | "directory"}}>}`**

- Recursively lists all files and directories in the sandbox
- Excludes node_modules, vite-app, and hidden files
- Returns structured file information

**`fileExists(path: string): Promise<boolean>`**

- Checks if a file or directory exists in the sandbox
- Handles path normalization automatically

**`readFile(path: string): Promise<string>`**

- Reads file content from the sandbox
- Throws error if file doesn't exist or can't be read

### Variant Detection

**`detectVariants(): Promise<number[]>`**

- Automatically detects variant directories (variant1, variant2, etc.)
- Returns sorted array of variant numbers
- Used for multi-variant project management

**`listDirectories(): Promise<string[]>`**

- Lists all directories in the sandbox root
- Filters for variant directories specifically

### HTML Processing

**`fixExistingHTMLFiles(): Promise<void>`**

- Scans all HTML files in the sandbox
- Adds injection listeners to files that don't have them
- Useful for updating existing projects

### Session Debugging

**`getAllSandboxSessions(): Record<string, SandboxSession | null>`**

- Returns all stored sandbox sessions
- Useful for debugging session issues
- Shows expired and active sessions

**`clearAllSandboxSessions(): void`**

- Clears all stored sandbox sessions
- Useful for debugging and cleanup
- Forces fresh sandbox creation

## Integration Points

### Application Integration

The E2B system is integrated throughout the Fiddle application:

1. **API Routes**: Used in `/api/make-real` and other endpoints
2. **Components**: Preview components use E2B for live updates
3. **File Management**: All file operations go through E2B
4. **Session Management**: Automatic session handling across page loads

### Message Communication

The system uses PostMessage API for communication:

```typescript
// From parent to iframe (script injection)
iframe.contentWindow.postMessage({
  type: 'FIDDLE_INJECT_SCRIPT',
  script: 'console.log("Hello from injected script");'
}, '*');

// From iframe to parent (story loading)
window.parent.postMessage({
  type: 'STORYBOOK_STORIES_LOADED',
  stories: storiesArray
}, '*');
```

### Error Handling Patterns

```typescript
try {
  const sandbox = await getE2BSandbox();
  await writeFile('test.js', 'console.log("test");');
} catch (error) {
  if (error.message.includes('sandbox')) {
    // Handle sandbox-specific errors
    await restartE2BSandbox();
  } else {
    // Handle other errors
    console.error('Unexpected error:', error);
  }
}
```

## Performance Optimization

### Sandbox Reuse Strategy

- **Project Isolation**: Each project gets its own sandbox
- **Session Persistence**: Sandboxes survive browser refreshes
- **Lazy Creation**: Sandboxes created only when needed
- **Automatic Cleanup**: Expired sessions are cleaned up

### Memory Management

- **Promise Caching**: Prevents duplicate sandbox creation
- **Session Expiry**: 30-minute timeout prevents resource leaks
- **Graceful Degradation**: Falls back to new sandbox on errors

### Network Optimization

- **Connection Reuse**: Existing sandboxes are preferred
- **Batch Operations**: Multiple file operations can be batched
- **Health Checks**: Regular validation prevents stale connections

## Development Workflow

### Local Development

1. **Setup Environment**:

   ```bash
   export VITE_E2B_API_KEY=your_api_key
   ```

2. **Test Sandbox Creation**:

   ```typescript
   import { getE2BSandbox } from '~/lib/e2b';

   const sandbox = await getE2BSandbox();
   console.log('Sandbox ID:', sandbox.sandboxId);
   ```

3. **Debug Sessions**:

   ```typescript
   import { getAllSandboxSessions } from '~/lib/e2b/sessions';

   console.log('Active sessions:', getAllSandboxSessions());
   ```

### Testing Strategies

1. **Unit Tests**: Test individual functions with mocked E2B SDK
2. **Integration Tests**: Test full workflow with test templates
3. **E2E Tests**: Test complete user scenarios with real sandboxes

### Monitoring and Logging

The system includes comprehensive logging:

```typescript
import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("E2BSandbox");

// Logs include:
logger.info("E2B sandbox created", { projectId, sandboxId });
logger.warn("Session expired", { projectId, expiresAt });
logger.error("Failed to create sandbox", { projectId, error });
```

## API Reference

### Core Functions

| Function                      | Parameters                      | Returns            | Description                      |
| ----------------------------- | ------------------------------- | ------------------ | -------------------------------- |
| `getE2BSandbox()`             | none                            | `Promise<Sandbox>` | Get sandbox for current project  |
| `getE2BSandboxForProject(id)` | `projectId: string`             | `Promise<Sandbox>` | Get sandbox for specific project |
| `writeFile(path, content)`    | `path: string, content: string` | `Promise<void>`    | Write file to sandbox            |
| `readFile(path)`              | `path: string`                  | `Promise<string>`  | Read file from sandbox           |
| `getPreviewUrl(port?)`        | `port?: number`                 | `Promise<string>`  | Get preview URL                  |
| `restartE2BSandbox()`         | none                            | `Promise<Sandbox>` | Restart current sandbox          |

### Session Functions

| Function                          | Parameters                             | Returns                  | Description            |
| --------------------------------- | -------------------------------------- | ------------------------ | ---------------------- |
| `getCurrentProjectId()`           | none                                   | `string`                 | Get current project ID |
| `saveSandboxSession(id, project)` | `sandboxId: string, projectId: string` | `void`                   | Save session           |
| `loadSandboxSession(project)`     | `projectId: string`                    | `SandboxSession \| null` | Load session           |
| `clearSandboxSession(project)`    | `projectId: string`                    | `void`                   | Clear session          |
| `validateSandboxSession(id)`      | `sandboxId: string`                    | `Promise<boolean>`       | Validate session       |

### Utility Functions

| Function                    | Parameters          | Returns                        | Description                |
| --------------------------- | ------------------- | ------------------------------ | -------------------------- |
| `fileExists(path)`          | `path: string`      | `Promise<boolean>`             | Check file existence       |
| `listFilesRecursive(base?)` | `basePath?: string` | `Promise<{files: FileInfo[]}>` | List all files             |
| `detectVariants()`          | none                | `Promise<number[]>`            | Detect variant directories |
| `fixExistingHTMLFiles()`    | none                | `Promise<void>`                | Update HTML files          |

## Type Definitions

### SandboxSession

```typescript
type SandboxSession = {
  sandboxId: string; // E2B sandbox identifier
  projectId: string; // Project identifier
  createdAt: string; // ISO timestamp of creation
  expiresAt: string; // ISO timestamp of expiration
  templateName: string; // Template used for this session
};
```

### FileAction & ShellAction

```typescript
type FileAction = {
  type: "file";
  filePath: string;
  content: string;
};

type ShellAction = {
  type: "shell";
  content: string;
};

type Action = FileAction | ShellAction;
```

### FileInfo

```typescript
type FileInfo = {
  path: string;
  type: "file" | "directory";
};
```

## Constants

```typescript
// Session configuration
export const SANDBOX_SESSION_KEY_PREFIX = "fiddle_e2b_session_";
export const SESSION_EXPIRY_HOURS = 0.5; // 30 minutes
export const DEFAULT_PROJECT_ID = "default";

// Template names
const E2B_TEMPLATE_NAME = isDemoMode() ? "fiddle-template-test-2" : "fiddle-template";
const E2B_REACT_TEMPLATE_NAME = "fiddle-template-react";
```

## Best Practices

### Error Handling

1. **Always handle sandbox creation failures**:

   ```typescript
   try {
     const sandbox = await getE2BSandbox();
   } catch (error) {
     // Handle gracefully - maybe show user message
     console.error('Failed to create sandbox:', error);
   }
   ```

2. **Use session validation for critical operations**:
   ```typescript
   const session = loadSandboxSession(projectId);
   if (session && await validateSandboxSession(session.sandboxId)) {
     // Session is valid, proceed
   } else {
     // Create new session
   }
   ```

### Performance

1. **Batch file operations when possible**:

   ```typescript
   // Good: Write multiple files in sequence
   await Promise.all([
     writeFile('file1.js', content1),
     writeFile('file2.js', content2),
     writeFile('file3.js', content3)
   ]);
   ```

2. **Reuse sandbox instances**:
   ```typescript
   // Good: Get sandbox once, use multiple times
   const sandbox = await getE2BSandbox();
   await writeFile('file1.js', content1);
   await writeFile('file2.js', content2);
   ```

### Security

1. **Validate file paths**:

   ```typescript
   // The system automatically normalizes paths, but be aware
   await writeFile('../../etc/passwd', 'malicious'); // Becomes /home/user/../../etc/passwd
   ```

2. **Sanitize user input**:
   ```typescript
   // Always validate content before writing
   if (isValidContent(userContent)) {
     await writeFile(filePath, userContent);
   }
   ```

## Migration Guide

### From Direct E2B SDK Usage

If you're currently using the E2B SDK directly:

```typescript
// Old way
import { Sandbox } from '@e2b/code-interpreter';

// New way
import { getE2BSandbox } from '~/lib/e2b';

const sandbox = await Sandbox.create('template-name');
const sandbox = await getE2BSandbox();
```

### Benefits of Migration

1. **Automatic session management**
2. **Project-specific sandbox isolation**
3. **Built-in error handling and retry logic**
4. **HTML injection capabilities**
5. **Consistent logging and monitoring**

## Changelog

### Recent Updates

- **v1.2.0**: Added variant detection functionality
- **v1.1.0**: Improved HTML injection system
- **v1.0.0**: Initial release with session management

### Breaking Changes

- **v1.1.0**: Changed `processHTMLFile` signature to include file path
- **v1.0.0**: Moved from direct E2B SDK usage to managed wrapper

## Contributing

When contributing to the E2B integration:

1. **Add comprehensive error handling**
2. **Include detailed logging**
3. **Update type definitions**
4. **Add unit tests**
5. **Update documentation**

### Testing

```bash
# Run E2B integration tests
npm test -- --grep "E2B"

# Test specific functionality
npm test -- --grep "sandbox creation"
```

| --------------------------- | ------------------- | ------------------------------ | -------------------------- |
| `fileExists(path)` | `path: string` | `Promise<boolean>` | Check file existence |
| `listFilesRecursive(base?)` | `basePath?: string` | `Promise<{files: FileInfo[]}>` | List all files |
| `detectVariants()` | none | `Promise<number[]>` | Detect variant directories |
| `fixExistingHTMLFiles()` | none | `Promise<void>` | Update HTML files |
