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

# Build template (not to be used) use manual deployment instead (./build-and-push.sh)
e2b template build --name <name> --cmd "<command>"
```

### Sandbox Operations

```bash
# List running sandboxes
e2b sandbox list

# Kill sandbox
e2b sandbox kill <sandbox-id>

# Kill all running sandboxes
e2b sandbox kill -a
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

## Template Comparison

| Feature          | Next.js Template        | Next.js Dev Template    | React Template         |
| ---------------- | ----------------------- | ----------------------- | ---------------------- |
| **Base Project** | Existing fiddle-website | Existing fiddle-website | Fresh Vite + React     |
| **Repository**   | GitHub clone required   | GitHub clone required   | Created from scratch   |
| **Dependencies** | Pre-installed           | Pre-installed           | Installed during build |
| **Storybook**    | Pre-configured          | Enhanced preview        | Auto-initialized       |
| **Use Case**     | Production projects     | Development/testing     | New projects           |
| **Build Time**   | ~5-8 minutes            | ~5-8 minutes            | ~2-3 minutes           |
| **Size**         | ~500MB                  | ~500MB                  | ~200MB                 |

## Advanced Configuration

### Custom Environment Variables

Templates support additional environment variables:

```dockerfile
# In e2b.Dockerfile
ENV NODE_ENV=development
ENV STORYBOOK_PORT=6006
ENV REACT_APP_API_URL=http://localhost:3000
```

### Port Configuration

Default port mapping:

- **6006**: Storybook development server
- **3000**: Next.js development server (if needed)
- **5173**: Vite development server (React template)

### Volume Mounting

Templates use the standard E2B volume structure:

```
/home/user/          # Main working directory
├── src/             # Source code
├── public/          # Static assets
├── .storybook/      # Storybook configuration
├── package.json     # Dependencies
└── node_modules/    # Installed packages
```

## Template Lifecycle

### Build Process

1. **Base Image Setup**:

   ```dockerfile
   FROM node:20-slim
   RUN apt-get update && apt-get install -y curl git
   ```

2. **Environment Configuration**:

   ```dockerfile
   ENV BROWSER=none
   ENV CI=true
   ENV STORYBOOK_DISABLE_TELEMETRY=1
   ```

3. **Project Setup**:
   - Next.js templates: Clone repository
   - React template: Create new project

4. **Dependency Installation**:

   ```dockerfile
   RUN npm install
   ```

5. **Configuration Copy**:
   ```dockerfile
   COPY start-server.sh /start-server.sh
   COPY .storybook/preview.ts .storybook/preview.ts
   ```

### Runtime Process

1. **Container Start**: E2B starts container with `/start-server.sh`
2. **Environment Setup**: Export required variables
3. **Server Start**: Launch Storybook in background
4. **Health Check**: Wait for server to respond on port 6006
5. **Ready State**: Template reports ready to E2B

### Health Monitoring

Templates include comprehensive health checks:

```bash
# Health check function
function wait_for_server() {
  counter=0
  response=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:6006")
  while [[ ${response} -ne 200 ]]; do
    let counter++
    if (( counter % 50 == 0 )); then
      echo "Waiting for dev server to start..."
    fi
    sleep 0.1
    response=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:6006")
  done
  echo "Server is ready!"
}
```

## Customization Guide

### Creating Custom Templates

1. **Copy Existing Template**:

   ```bash
   cp -r nextjs my-custom-template
   cd my-custom-template
   ```

2. **Generate e2b.toml file**

   ```bash
   # It will fail but generate the e2b.toml file (then kill the process)
   e2b template build --name <template-name> --cmd "/start-server.sh"
   ```

3. **Update Configuration**:

   ```toml
   # e2b.toml
   template_name = "my-custom-template"
   template_id = "" # Will be generated
   # add other things
   ```

4. **Modify Dockerfile**:

   ```dockerfile
   # Add custom dependencies
   RUN npm install -g your-custom-tool

   # Copy custom files
   COPY custom-config.json /home/user/
   ```

5. **Update Startup Script**:

   ```bash
   # start-server.sh
   # Add custom initialization
   echo "Running custom setup..."
   your-custom-command
   ```

6. **Build and Push**:

   ```bash
   ./build-and-push.sh
   ```

### Template Variants

You can create specialized variants:

**Development Variant**:

- Additional debugging tools
- Hot reload optimizations
- Development-only dependencies

**Production Variant**:

- Optimized builds
- Minimal dependencies
- Performance monitoring

**Testing Variant**:

- Testing frameworks
- Mock data
- CI/CD tools

## Performance Optimization

### Build Time Optimization

1. **Layer Caching**:

   ```dockerfile
   # Copy package.json first for better caching
   COPY package.json package-lock.json ./
   RUN npm ci --only=production

   # Copy source code last
   COPY . .
   ```

2. **Multi-stage Builds**:

   ```dockerfile
   FROM node:20-slim as builder
   # Build steps

   FROM node:20-slim as runtime
   COPY --from=builder /app/dist ./dist
   ```

3. **Dependency Optimization**:
   ```dockerfile
   # Use npm ci for faster, reliable installs
   RUN npm ci --only=production --silent
   ```

### Runtime Optimization

1. **Memory Management**:

   ```bash
   # In start-server.sh
   export NODE_OPTIONS="--max-old-space-size=2048"
   ```

2. **Process Management**:
   ```bash
   # Use process managers for stability
   npm install -g pm2
   pm2 start npm --name "storybook" -- run storybook
   ```

## Security Considerations

### Container Security

1. **Non-root User**:

   ```dockerfile
   RUN useradd -m -s /bin/bash appuser
   USER appuser
   WORKDIR /home/appuser
   ```

2. **Minimal Packages**:

   ```dockerfile
   # Only install necessary packages
   RUN apt-get update && apt-get install -y --no-install-recommends \
       curl git && \
       apt-get clean && rm -rf /var/lib/apt/lists/*
   ```

3. **Secret Management**:
   ```dockerfile
   # Use build args for secrets
   ARG GITHUB_TOKEN
   RUN git clone https://${GITHUB_TOKEN}@github.com/repo.git
   # Token is not persisted in final image
   ```

### Network Security

1. **Port Restrictions**:
   - Only expose necessary ports
   - Use E2B's built-in network isolation

2. **External Access**:
   - Templates run in isolated environments
   - No direct internet access from running containers

## Monitoring and Debugging

### Logging

Templates include comprehensive logging:

```bash
# In start-server.sh
exec > >(tee -a /tmp/startup.log)
exec 2>&1

echo "$(date): Starting template initialization..."
```

### Debug Mode

Enable debug mode for troubleshooting:

```bash
# Set debug environment
export DEBUG=true
export VERBOSE=true

# Run with debug output
npm run storybook -- --debug
```

### Health Checks

Monitor template health:

```bash
# Check server status
curl -f http://localhost:6006/health || exit 1

# Check process status
ps aux | grep storybook

# Check logs
tail -f /tmp/startup.log
```

## Migration Strategies

### Updating Existing Templates

1. **Version Control**:

   ```bash
   git tag v1.0.0  # Tag current version
   git checkout -b update-dependencies
   ```

2. **Incremental Updates**:
   - Update one component at a time
   - Test thoroughly between changes
   - Maintain backward compatibility

3. **Rollback Plan**:
   ```bash
   # Keep previous template version
   e2b template build --name template-name-v2
   # Test new version
   # Switch traffic gradually
   ```

### Template Migration

When migrating between templates:

1. **Data Backup**: Export project files
2. **Template Switch**: Update project configuration
3. **Dependency Check**: Verify all dependencies work
4. **Testing**: Run comprehensive tests
5. **Rollback Plan**: Keep old template available

## Related Documentation

- [E2B Integration Library](../app/lib/e2b/README.md)
- [E2B Official Documentation](https://e2b.dev/docs)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [Storybook Configuration](https://storybook.js.org/docs/react/configure/overview)
- [Node.js Docker Best Practices](https://nodejs.org/en/docs/guides/nodejs-docker-webapp/)
- [Vite Configuration](https://vitejs.dev/config/)

## FAQ

### Common Questions

**Q: How long do templates take to build?**
A: Build times vary by template:

- React template: 2-3 minutes
- Next.js templates: 5-8 minutes

**Q: Can I use custom npm packages?**
A: Yes, modify the Dockerfile to install additional packages:

```dockerfile
RUN npm install your-package
```

**Q: How do I debug template build failures?**
A: Check the build logs:

```bash
e2b template build --name template-name --verbose
```

**Q: Can templates access external APIs?**
A: Templates can make outbound HTTP requests during build, but runtime access depends on E2B network policies.

**Q: How do I update a template?**
A: Rebuild and push the template:

```bash
./build-and-push.sh
```

**Q: Can I use different Node.js versions?**
A: Yes, change the base image:

```dockerfile
FROM node:18-slim  # or node:16-slim
```
