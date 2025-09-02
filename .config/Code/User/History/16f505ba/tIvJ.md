# E2B Setup and Configuration Guide

## Introduction

E2B templates are definitions of secure, isolated environments that can be spun up on demand. In fiddle.is, each template
corresponds to a specific development stack (e.g., React, Next.js) and comes pre-configured with all the necessary dependencies and
tools. This allows users to start coding immediately without any local setup.

The core of each template is a Dockerfile that defines the environment, along with configuration files and scripts for building,
starting, and managing the sandbox.

## Prerequisites

1. **E2B Account**: Sign up at [e2b.dev](https://e2b.dev)
2. **E2B CLI**: Install globally via npm
3. **GitHub Token**: For private repository access (if needed)
4. **Node.js**: Version 18.18.0 or higher

## Installation

### 1. Install E2B CLI

```bash
npm install -g @e2b/cli
```

### 2. Authentication

```bash
e2b auth login
```

Get your API key from the [E2B Dashboard](https://e2b.dev/dashboard).

## Environment Configuration

### Required Environment Variables

Add these to your `.env` file:

```bash
# E2B Configuration
VITE_E2B_API_KEY=your-e2b-api-key-here

# Optional: GitHub token for private repos
GITHUB_TOKEN=your-github-token-here
```

### Environment Schema

The project validates E2B configuration in `app/env.ts`:

```typescript
const envSchema = z.object({
  VITE_E2B_API_KEY: z.string(),
  // ... other config
});
```

## Available Templates

The project includes the following E2B templates:

### a. Next.js Template (fiddle-template)

- Directory: e2b-templates/nextjs/
- Template Name: fiddle-template
- Template ID: xw9stuqjvw5mry0sedit
- Purpose: This template provides a comprehensive Next.js development environment. It is configured to clone a specific GitHub
  repository (viba98/fiddle-website) and install its dependencies. It is used for existing projects that are based on this
  repository.

### b. Next.js Dev Template (fiddle-template-test-2)

- Directory: e2b-templates/nextjs-dev/
- Template Name: fiddle-template-test-2
- Template ID: e6aindvn8hxtc8rlrs9t
- Purpose: This is a development/testing version of the Next.js template. It includes a more advanced injection script in
  .storybook/preview.ts for enhanced interactivity.

### c. React Template (fiddle-template-react)

- Directory: e2b-templates/react/
- Template Name: fiddle-template-react
- Template ID: epmpxlf5rw0sk5aip46f
- Purpose: This template provides a generic React development environment. It uses npm create vite@latest to scaffold a new React
  project with TypeScript. It is used for new projects created within fiddle.is.

## Template Configuration Files

### e2b.toml

```toml
team_id = "c84c4f86-aca5-4a28-adab-369d909d0975"
ready_cmd = "curl -f http://localhost:6006 || exit 1"
start_cmd = "/start-server.sh"
dockerfile = "e2b.Dockerfile"
template_name = "fiddle-template"
template_id = "xw9stuqjvw5mry0sedit"
```

### Dockerfile Features

- **Base Image**: `node:20-slim`
- **Packages**: curl, git, xdg-utils
- **Environment**: Browser disabled, CI mode, Storybook telemetry disabled
- **Working Directory**: `/home/user`
- **Auto-start**: Development server via `/start-server.sh`

3. Template Structure

  Each template directory contains the following files:

   * `e2b.toml`: The main configuration file for the E2B template. It specifies:
       * team_id: The E2B team ID.
       * template_name and template_id: The name and unique ID of the template.
       * dockerfile: The path to the Dockerfile used to build the environment.
       * start_cmd: The command to execute when the sandbox starts (e.g., /start-server.sh).
       * ready_cmd: A command that E2B uses to determine when the sandbox is ready to accept connections (e.g., a curl command to check
         if the dev server is running).

   * `e2b.Dockerfile`: A standard Dockerfile that defines the sandbox environment. It typically includes:
       * A base image (e.g., node:20-slim).
       * Installation of necessary packages (e.g., curl, git).
       * Setting environment variables.
       * Copying necessary scripts and configuration files.
       * Cloning a repository or creating a new project.
       * Installing dependencies (e.g., npm install).

   * `build-and-push.sh`: A shell script that automates the process of building the template and pushing it to E2B. It handles:
       * Checking for E2B CLI installation and user authentication.
       * Validating the presence of necessary configuration files.
       * Checking for the GITHUB_TOKEN environment variable (for templates that clone private repositories).
       * Running the e2b template build command.

   * `start-server.sh`: A script that is executed when the sandbox starts. It is responsible for starting the development server (e.g.,
     Storybook) and waiting for it to become ready.

   * `.storybook/preview.ts`: This file configures Storybook and contains the crucial injection script. This script is injected into the
     preview iframe and facilitates communication between the fiddle.is application and the sandboxed code. It handles features like
     element selection, hover effects, and live updates via postMessage.

## Building and Deploying Templates

### Build Next.js Template

```bash
cd e2b-templates/nextjs
./build-and-push.sh
```

### Build React Template

```bash
cd e2b-templates/react
./build-and-push.sh
```

### Manual Template Commands

```bash
# Build template
e2b template build --name fiddle-template --cmd "/start-server.sh"

# List templates
e2b template list

# Delete template
e2b template delete <template-id>
```

## Usage in Code

### Basic Sandbox Creation

```typescript
import { Sandbox } from "@e2b/code-interpreter";

// Create sandbox with template
const sandbox = await Sandbox.create("fiddle-template", {
  apiKey: env.VITE_E2B_API_KEY,
  timeoutMs: 30 * 60 * 1000, // 30 minutes
});
```

### Project-Specific Sandbox

```typescript
import { getE2BSandboxForProject } from "~/lib/e2b";

// Get or create sandbox for specific project
const sandbox = await getE2BSandboxForProject(projectId);
```

### Session Management

The project includes automatic session management:

- **Session Storage**: localStorage with project-specific keys
- **Session Expiry**: 30 minutes
- **Auto-reconnect**: Attempts to reconnect to existing sandboxes
- **Validation**: Checks if sandbox is still running before reconnecting

## Development Server

### Server Configuration

Both templates automatically start development servers:

- **Port**: 6006 (Storybook)
- **Host**: 0.0.0.0 (accessible externally)
- **Auto-start**: Via `/start-server.sh` script
- **Health Check**: `curl -f http://localhost:6006`

### Preview URLs

```typescript
// Get preview URL for running application
const previewUrl = await sandbox.getURL(6006);
```

## HTML Injection System

The project includes an HTML injection system for interactive features:

### Features

- **Hover Borders**: Visual indicators on preview elements
- **Click-to-Edit**: Input boxes for spot edit/animation prompts
- **PostMessage Communication**: Triggers spot edits and animations

### Implementation

```typescript
import { ensureInjectionListener, processHTMLFile } from "~/lib/e2b/html-injection";

// Add injection script to HTML content
const processedHTML = ensureInjectionListener(htmlContent);
```

## Troubleshooting

### Common Issues

1. **Authentication Errors**

   ```bash
   e2b auth login
   ```

2. **Template Build Failures**
   - Check Docker is running
   - Verify GitHub token (if using private repos)
   - Check network connectivity

3. **Sandbox Connection Issues**
   - Verify API key is correct
   - Check session expiry
   - Try creating new sandbox

4. **Server Not Starting**
   - Check port 6006 availability
   - Verify start script permissions
   - Check container logs

### Debug Commands

```bash
# Check E2B CLI version
e2b --version

# List all templates
e2b template list

# Check sandbox status
e2b sandbox list

# View template details
e2b template get <template-id>
```

## Security Considerations

1. **API Keys**: Never commit API keys to version control
2. **GitHub Tokens**: Use personal access tokens with minimal permissions
3. **Template Access**: Templates are team-specific
4. **Session Management**: Sessions expire automatically for security

## Dependencies

The project uses the following E2B-related packages:

```json
{
  "dependencies": {
    "@e2b/code-interpreter": "^1.5.1"
  }
}
```

## File Structure

```
├── e2b-templates/
│   ├── E2B_SETUP.md
│   ├── nextjs/
│   │   ├── e2b.toml
│   │   ├── e2b.Dockerfile
│   │   ├── start-server.sh
│   │   └── build-and-push.sh
│   └── react/
│       ├── e2b.toml
│       ├── e2b.Dockerfile
│       ├── start-server.sh
│       └── build-and-push.sh
└── app/lib/e2b/
    ├── index.ts
    ├── sessions.ts
    ├── e2b-runner.ts
    └── html-injection.ts
```

For more information, visit the [E2B Documentation](https://e2b.dev/docs).
