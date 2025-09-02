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
