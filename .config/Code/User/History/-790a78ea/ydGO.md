/** eslint-disable no-console */
This documentation provides a comprehensive overview of the E2B (e2b.dev) integration within the `fiddle.is` application. This integration is responsible for creating, managing, and interacting with secure, sandboxed cloud environments where user code can be executed.

## 1. Overview

The E2B integration provides a sandboxed environment for each user project. This allows users to write and execute code, install dependencies, and run development servers in a secure and isolated cloud container. The core functionalities of this module include:

- **Sandbox Management:** Creating, connecting to, and managing the lifecycle of E2B sandboxes.
- **Session Persistence:** Using browser `localStorage` to reconnect to existing sandboxes, providing a seamless user experience across page reloads.
- **File System Operations:** Writing, reading, and listing files within the sandbox.
- **Command Execution:** Running shell commands inside the sandbox.
- **Live Preview:** Generating preview URLs for web applications running within the sandbox.
- **HTML Injection:** A mechanism to inject scripts into HTML files for communication between the main application and the sandboxed preview.

## 2. Core Concepts

### Sandboxes

An E2B sandbox is a secure, isolated environment running in the cloud. In this application, each project is associated with its own sandbox instance. This ensures that the code and dependencies of one project do not interfere with another. The sandboxes are created from predefined templates (e.g., `fiddle-template-react`), which come pre-configured with a specific environment.

### Projects

The application is designed to work with multiple projects. Each project is identified by a unique `projectId`. The E2B integration uses the `projectId` to manage sandboxes and sessions on a per-project basis.

### Sessions

To avoid the overhead of creating a new sandbox every time a user visits their project, the application uses a session management system. When a sandbox is created, its ID and other metadata are stored in the browser's `localStorage`. When the user revisits the project, the application attempts to reconnect to the existing sandbox, providing a much faster startup time. Sessions have an expiration time to prevent resource leakage.

### Actions

Actions are the basic units of work that can be performed within a sandbox. There are two types of actions:

- **`FileAction`**: Represents writing a file to the sandbox's filesystem. It includes the file path and its content.
- **`ShellAction`**: Represents executing a shell command within the sandbox. It includes the command to be executed.

The `E2BRunner` class is used to execute these actions.

## 3. Setup and Initialization

### Environment Variables

To use the E2B integration, you need an E2B API key. This key must be provided as an environment variable:

```
VITE_E2B_API_KEY=<your_e2b_api_key>
```

This variable is accessed via `env.VITE_E2B_API_KEY` in the code.

### Initialization

The session management system is initialized when the application starts. This is done by calling the `initializeE2BSessionManagement()` function from `app/lib/e2b/index.ts` (which in turn calls `initializeSessionManagement` from `app/lib/e2b/sessions.ts`). This function is called in the root of the application (`app/root.tsx`) to ensure that it runs on every startup.

The initialization process cleans up any expired sessions from `localStorage`.

## 4. How it Works (Workflow)

### Getting a Sandbox

1.  When a sandbox is needed, the application calls `getE2BSandbox()`.
2.  This function first determines the current `projectId`.
3.  It then checks if a sandbox instance for this project already exists in memory (`projectSandboxes` map). If so, it returns the existing instance.
4.  If not, it checks if a sandbox is currently being created (`projectSandboxPromises` map) to avoid race conditions.
5.  If no sandbox is being created, it attempts to load a session from `localStorage` using `loadSandboxSession()`.
6.  If a valid, non-expired session is found, it validates that the sandbox is still running by calling `validateSandboxSession()`. If the sandbox is still running, it reconnects to it using `Sandbox.connect()`.
7.  If no valid session is found, or if the existing sandbox is no longer running, a new sandbox is created using `Sandbox.create()`.
8.  Once the new sandbox is created, its session information is saved to `localStorage` using `saveSandboxSession()`.

### Running Actions with `E2BRunner`

The `E2BRunner` class provides a simple interface for executing actions in the sandbox.

1.  An instance of `E2BRunner` is created, optionally with `onOutput` and `onError` callbacks to handle streaming output from shell commands.
2.  To run an action, the `runAction()` method is called with either a `FileAction` or a `ShellAction` object.
3.  If it's a `FileAction`, the `writeFile()` function is called to write the file to the sandbox.
4.  If it's a `ShellAction`, the command is executed using `sandbox.commands.run()`. The `onStdout` and `onStderr` options are used to stream the output to the callbacks provided to the `E2BRunner`.

### HTML Injection

To enable communication between the main `fiddle.is` application and the sandboxed preview (e.g., for live updates), a script is injected into HTML files.

1.  When a file is written to the sandbox using the `writeFile()` function, it first checks if the file is an HTML file.
2.  If it is, the `processHTMLFile()` function is called, which in turn calls `ensureInjectionListener()`.
3.  `ensureInjectionListener()` checks if the HTML content already contains the injection listener script.
4.  If not, it injects the script, which adds a `message` event listener to the `window`. This listener waits for messages with the type `FIDDLE_INJECT_SCRIPT` and executes the script content of the message.

### Previewing the Application

To get a live preview of the application running inside the sandbox, the `getPreviewUrl()` function is used. This function takes a port number as an argument and returns a URL in the format `https://<sandbox-host-id>.e2b.dev`.

## 5. Key Files and Functions

### `app/lib/e2b/index.ts`

- **`getE2BSandbox()`**: The main function for getting a sandbox instance.
- **`restartE2BSandbox()`**: Closes the current sandbox and starts a new one.
- **`writeFile(path, content)`**: Writes a file to the sandbox, with special handling for HTML files.
- **`readFile(path)`**: Reads a file from the sandbox.
- **`listFilesRecursive(basePath)`**: Lists all files and directories recursively.
- **`getPreviewUrl(port)`**: Gets the public URL for a given port in the sandbox.
- **`initializeE2BSessionManagement()`**: Initializes the session management system.

### `app/lib/e2b/e2b-runner.ts`

- **`E2BRunner` class**: A high-level runner for executing actions in the sandbox.
  - `runAction(action)`: Runs a single `FileAction` or `ShellAction`.
  - `startDevServer(command)`: A convenience method to install dependencies and start a dev server.
- **`createE2BRunner(options)`**: A factory function to create an `E2BRunner` instance.

### `app/lib/e2b/sessions.ts`

- **`saveSandboxSession(sandboxId, projectId)`**: Saves a sandbox session to `localStorage`.
- **`loadSandboxSession(projectId)`**: Loads a sandbox session from `localStorage`.
- **`clearSandboxSession(projectId)`**: Clears a sandbox session from `localStorage`.
- **`validateSandboxSession(sandboxId)`**: Checks if a sandbox is still running and accessible.
- **`initializeSessionManagement()`**: Cleans up expired sessions on startup.

### `app/lib/e2b/html-injection.ts`

- **`INJECTION_LISTENER_SCRIPT`**: The JavaScript code that is injected into HTML files.
- **`ensureInjectionListener(htmlContent)`**: Ensures that the provided HTML content has the injection listener script.
- **`processHTMLFile(filePath, content)`**: Processes an HTML file to add the injection listener if necessary.

## 6. Usage Example

Here is a hypothetical example of how the `E2BRunner` could be used to create a new file, install dependencies, and start a development server:

```typescript
import { createE2BRunner, FileAction, ShellAction } from "./e2b-runner";

const runner = createE2BRunner({
  onOutput: (output) => console.log("STDOUT:", output),
  onError: (error) => console.error("STDERR:", error),
});

async function setupAndRunDevServer() {
  try {
    // 1. Write a new file
    const writeFileAction: FileAction = {
      type: "file",
      filePath: "/home/user/src/index.js",
      content: "console.log('Hello, Fiddle!');",
    };
    await runner.runAction(writeFileAction);

    // 2. Install dependencies
    const installAction: ShellAction = {
      type: "shell",
      content: "npm install",
    };
    await runner.runAction(installAction);

    // 3. Start the dev server
    const devServerAction: ShellAction = {
      type: "shell",
      content: "npm run dev",
    };
    await runner.runAction(devServerAction);

    // 4. Get the preview URL
    const previewUrl = await runner.getPreviewUrl(3000); // Assuming dev server runs on port 3000
    console.log("Preview URL:", previewUrl);
  } catch (error) {
    console.error("An error occurred:", error);
  }
}

setupAndRunDevServer();
```
