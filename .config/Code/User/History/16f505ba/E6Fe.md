# E2B Templates for Fiddle

This directory contains custom E2B (Execute to Build) templates that provide pre-configured development environments for the Fiddle application. Each template is a Docker-based environment optimized for specific use cases.

## Overview

E2B templates are containerized environments that provide:

- Pre-installed development tools and dependencies
- Configured runtime environments
- Automatic server startup and health checks
- Secure, isolated execution environments

## Template Structure

```
e2b-templates/
├── nextjs/           # Production Next.js + Storybook template
├── nextjs-dev/       # Development/testing Next.js template
├── react/            # React + Vite + Storybook template
└── README.md         # This documentation
```

Each template contains:

- `e2b.toml` - Template configuration and metadata
- `e2b.Dockerfile` - Container definition and setup
- `start-server.sh` - Server startup script
- `build-and-push.sh` - Deployment automation script
- `.storybook/preview.ts` - Storybook configuration (where applicable)

## Template Descriptions

### 1. Next.js Template (`nextjs/`)

**Purpose**: Production environment for existing Fiddle projects with full Next.js + Storybook setup.

**Template Details**:

- **Name**: `fiddle-template`
- **ID**: `xw9stuqjvw5mry0sedit`
- **Base Image**: `node:20-slim`
- **Port**: 6006 (Storybook)

**Features**:

- Clones the fiddle-website repository
- Uses the `injection-script` branch
- Pre-installs all dependencies
- Includes xdg-utils for browser compatibility
- Custom Storybook configuration with injection support

**Use Cases**:

- Projects 546, 516, and demo-storybook
- Existing codebases requiring full feature set
- Production-ready environments

### 2. Next.js Development Template (`nextjs-dev/`)

**Purpose**: Development and testing environment with enhanced debugging capabilities.

**Template Details**:

- **Name**: `fiddle-template-test-2`
- **ID**: `e6aindvn8hxtc8rlrs9t`
- **Base Image**: `node:20-slim`
- **Port**: 6006 (Storybook)

**Features**:

- Same base as production template
- Enhanced preview.ts configuration
- Additional debugging tools
- Faster iteration for development

**Use Cases**:

- Demo mode environments
- Development and testing
- Feature experimentation

### 3. React Template (`react/`)

**Purpose**: Lightweight environment for new React projects using Vite.

**Template Details**:

- **Name**: `fiddle-template-react`
- **ID**: `epmpxlf5rw0sk5aip46f`
- **Base Image**: `node:20-slim`
- **Port**: 6006 (Storybook)

**Features**:

- Creates fresh Vite + React + TypeScript project
- Automatic Storybook initialization
- Minimal, clean starting environment
- Optimized for new project creation

**Use Cases**:

- New projects and prototypes
- Clean slate development
- React-only applications

## Configuration Files

### e2b.toml

Template configuration file defining:

```toml
team_id = "c84c4f86-aca5-4a28-adab-369d909d0975"
ready_cmd = "curl -f http://localhost:6006 || exit 1"
start_cmd = "/start-server.sh"
dockerfile = "e2b.Dockerfile"
template_name = "template-name"
template_id = "unique-template-id"
```

**Key Fields**:

- `team_id`: E2B team identifier
- `ready_cmd`: Health check command
- `start_cmd`: Container startup command
- `dockerfile`: Docker configuration file
- `template_name`: Human-readable template name
- `template_id`: Unique template identifier

### e2b.Dockerfile

Container definition with:

**Common Base Setup**:

```dockerfile
FROM node:20-slim

# Install system dependencies
RUN apt-get update && apt-get install -y curl git xdg-utils && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

# Environment variables
ENV BROWSER=none
ENV CI=true
ENV STORYBOOK_DISABLE_TELEMETRY=1

# Copy and setup startup script
COPY start-server.sh /start-server.sh
RUN chmod +x /start-server.sh

WORKDIR /home/user
```

**Template-Specific Setup**:

- **Next.js Templates**: Clone repository and install dependencies
- **React Template**: Create new Vite project and setup Storybook

### start-server.sh

Server startup script that:

1. **Sets Environment Variables**:

   ```bash
   export BROWSER=none
   export CI=true
   export STORYBOOK_DISABLE_TELEMETRY=1
   ```

2. **Starts Storybook Server**:

   ```bash
   npm run storybook --no-open --disable-telemetry &
   ```

3. **Health Check Loop**:

   ```bash
   function wait_for_server() {
     response=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:6006")
     while [[ ${response} -ne 200 ]]; do
       sleep 0.1
       response=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:6006")
     done
   }
   ```

4. **Process Management**:
   - Runs server in background
   - Monitors server health
   - Keeps container alive

## Storybook Configuration

### Enhanced Preview Configuration

All templates include custom `.storybook/preview.ts` files with:

**Core Features**:

- Dark theme by default
- Custom background options
- React element detection
- Story loading integration

**Injection System Integration**:

```typescript
// Message listener for parent window communication
window.addEventListener('message', (event) => {
  if (event.data?.type === 'FIDDLE_INJECT_SCRIPT') {
    try {
      const script = document.createElement('script');
      script.textContent = event.data.script;
      document.head.appendChild(script);
    } catch (err) {
      console.error('Failed to execute injected script:', err);
    }
  }
});
```

**Story Loading System**:

```typescript
// Automatic story detection and communication
function fetchAndSendStories() {
  fetch('/stories.json')
    .then(res => res.json())
    .then(data => {
      (window.top || window.parent).postMessage({
        type: "STORYBOOK_STORIES_LOADED",
        stories: Object.values(data.entries),
      }, "*");
    });
}
```

## Deployment Process

### Prerequisites

1. **E2B CLI Installation**:

   ```bash
   npm install -g @e2b/cli
   ```

2. **Authentication**:

   ```bash
   e2b auth login
   ```

   Get your API key from: https://e2b.dev/dashboard

3. **GitHub Token** (for Next.js templates):
   ```bash
   export GITHUB_TOKEN=your_github_token_here
   ```

### Building Templates

Each template includes a `build-and-push.sh` script that:

1. **Validates Environment**:
   - Checks E2B CLI installation
   - Verifies authentication
   - Validates required files

2. **Builds Template**:

   ```bash
   e2b template build --name template-name --cmd "/start-server.sh"
   ```

3. **Extracts Template ID**:
   - Parses E2B CLI output
   - Provides usage instructions
   - Updates configuration

### Manual Deployment

```bash
# Navigate to template directory
cd e2b-templates/nextjs

# Set GitHub token (if required)
export GITHUB_TOKEN=your_token

# Run build script
./build-and-push.sh
```

## Template Selection Logic

The application automatically selects templates based on:

```typescript
export function getTemplateForProject(projectId: string): string {
  if (projectId === "546" || projectId === "516" || projectId === "demo-storybook") {
    return E2B_TEMPLATE_NAME; // fiddle-template or fiddle-template-test-2
  }

  // Use React template for all other projects
  return E2B_REACT_TEMPLATE_NAME; // fiddle-template-react
}
```

**Selection Criteria**:

- **Specific Projects**: Use full Next.js template
- **Demo Mode**: Use development template
- **New Projects**: Use React template

## Useful E2B CLI Commands

### Template Management

```bash
# List all templates
e2b template list

# Get template details
e2b template get <template-id>

# Delete template
e2b template delete <template-id>

# Build template
e2b template build --name <name> --cmd "<command>"
```

### Sandbox Operations

```bash
# Create sandbox from template
e2b sandbox create <template-name>

# List running sandboxes
e2b sandbox list

# Connect to sandbox
e2b sandbox connect <sandbox-id>

# Kill sandbox
e2b sandbox kill <sandbox-id>
```

### Authentication

```bash
# Login to E2B
e2b auth login

# Check authentication status
e2b auth whoami

# Logout
e2b auth logout
```

## Environment Variables

### Required for Templates

- `BROWSER=none`: Prevents browser auto-opening
- `CI=true`: Enables CI mode for tools
- `STORYBOOK_DISABLE_TELEMETRY=1`: Disables Storybook telemetry

### Required for Building

- `GITHUB_TOKEN`: Personal access token for repository access
- `E2B_API_KEY`: E2B authentication key

## Troubleshooting

### Common Build Issues

1. **Authentication Failures**:

   ```bash
   e2b auth login
   ```

2. **GitHub Token Issues**:

   ```bash
   export GITHUB_TOKEN=your_token
   ```

3. **Template Build Failures**:
   - Check Dockerfile syntax
   - Verify all COPY files exist
   - Review build logs for errors

### Runtime Issues

1. **Server Won't Start**:
   - Check start-server.sh permissions
   - Verify npm scripts exist
   - Review server logs

2. **Health Check Failures**:
   - Ensure port 6006 is available
   - Check Storybook configuration
   - Verify curl command syntax

3. **Template Not Found**:
   - Verify template ID in e2b.toml
   - Check template deployment status
   - Confirm team access permissions

## Security Considerations

### GitHub Token Security

- Use personal access tokens with minimal permissions
- Consider using SSH keys for production
- Rotate tokens regularly
- Never commit tokens to version control

### Template Security

- Regular base image updates
- Minimal package installations
- Secure default configurations
- Network isolation in E2B environment

## Related Documentation

- [E2B Integration Library](../app/lib/e2b/README.md)
- [E2B Official Documentation](https://e2b.dev/docs)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [Storybook Configuration](https://storybook.js.org/docs/react/configure/overview)
