#!/usr/bin/env node

// CLI interface for the AI Story System
import type { StorySystemOptions } from "./index";
import { createStorySystem } from "./index";

interface CLIOptions {
  command: string;
  args: string[];
  flags: Record<string, string | boolean>;
}

class StoryCLI {
  private parseArgs(args: string[]): CLIOptions {
    const [command, ...rest] = args.slice(2); // Remove 'node' and script name
    const flags: Record<string, string | boolean> = {};
    const cleanArgs: string[] = [];

    for (let i = 0; i < rest.length; i++) {
      const arg = rest[i];

      if (arg.startsWith("--")) {
        const flagName = arg.slice(2);
        const nextArg = rest[i + 1];

        if (nextArg && !nextArg.startsWith("--")) {
          flags[flagName] = nextArg;
          i++; // Skip next arg as it's the flag value
        } else {
          flags[flagName] = true;
        }
      } else if (arg.startsWith("-")) {
        flags[arg.slice(1)] = true;
      } else {
        cleanArgs.push(arg);
      }
    }

    return { command: command || "help", args: cleanArgs, flags };
  }

  private createStorySystemFromFlags(flags: Record<string, string | boolean>): any {
    const options: StorySystemOptions = {};

    if (flags.cacheDir && typeof flags.cacheDir === "string") {
      options.cacheDir = flags.cacheDir;
    }

    if (flags.model && typeof flags.model === "string") {
      options.aiOptions = {
        model: flags.model as any,
        temperature: flags.temperature ? parseFloat(flags.temperature as string) : 0.3,
        maxTokens: flags.maxTokens ? parseInt(flags.maxTokens as string) : 2000,
      };
    }

    // Note: In a real CLI, you'd need to handle env differently
    // For now, we'll create without env (will fail AI calls)
    return createStorySystem(options);
  }

  async run(args: string[]): Promise<void> {
    const { command, args: cmdArgs, flags } = this.parseArgs(args);

    try {
      switch (command) {
        case "scan":
          await this.scanCommand(flags);
          break;
        case "generate":
          await this.generateCommand(cmdArgs, flags);
          break;
        case "cache":
          await this.cacheCommand(cmdArgs, flags);
          break;
        case "stats":
          await this.statsCommand(flags);
          break;
        case "serve":
          await this.serveCommand(flags);
          break;
        case "validate":
          await this.validateCommand(flags);
          break;
        case "help":
        default:
          this.showHelp();
          break;
      }
    } catch (error) {
      console.error("❌ Error:", error instanceof Error ? error.message : "Unknown error");
      process.exit(1);
    }
  }

  private async scanCommand(flags: Record<string, string | boolean>): Promise<void> {
    console.log("🔍 Scanning for components...");

    const storySystem = this.createStorySystemFromFlags(flags);
    const scanner = storySystem.scanner;

    const result = await scanner.scanForStoryGeneration();

    console.log(`\n📊 Scan Results:`);
    console.log(`  Total files: ${result.totalFiles}`);
    console.log(`  Processed files: ${result.processedFiles}`);
    console.log(`  Components found: ${result.components.length}`);
    console.log(`  Scan time: ${result.scanTime}ms`);

    if (result.errors.length > 0) {
      console.log(`\n⚠️  Errors (${result.errors.length}):`);
      result.errors.forEach((error) => console.log(`    ${error}`));
    }

    if (result.warnings.length > 0) {
      console.log(`\n⚠️  Warnings (${result.warnings.length}):`);
      result.warnings.forEach((warning) => console.log(`    ${warning}`));
    }

    if (flags.verbose) {
      console.log(`\n📋 Components:`);
      result.components.forEach((comp) => {
        console.log(`  ${comp.name} (${comp.filePath})`);
        console.log(`    Props: ${comp.props.length}`);
        console.log(`    State: ${comp.storyMetadata.stateVariables.length}`);
        console.log(`    Handlers: ${comp.storyMetadata.eventHandlers.length}`);
      });
    }
  }

  private async generateCommand(args: string[], flags: Record<string, string | boolean>): Promise<void> {
    const componentName = args[0];

    if (componentName) {
      console.log(`🎨 Generating stories for ${componentName}...`);
      // TODO: Implement single component generation
      console.log("Single component generation not yet implemented");
    } else {
      console.log("🎨 Generating stories for all components...");

      const storySystem = this.createStorySystemFromFlags(flags);
      const result = await storySystem.generateAllStories();

      console.log(`\n📊 Generation Results:`);
      console.log(`  Components processed: ${result.results.size}`);
      console.log(`  Successful: ${Array.from(result.results.values()).filter((r) => r.success).length}`);
      console.log(`  Failed: ${Array.from(result.results.values()).filter((r) => !r.success).length}`);
      console.log(`  Total time: ${result.totalTime}ms`);

      if (flags.verbose) {
        console.log(`\n📋 Results:`);
        for (const [name, result] of result.results.entries()) {
          const status = result.success ? "✓" : "✗";
          const cache = result.fromCache ? "(cached)" : "(generated)";
          console.log(`  ${status} ${name} ${cache}`);

          if (!result.success && result.error) {
            console.log(`    Error: ${result.error}`);
          }
        }
      }
    }
  }

  private async cacheCommand(args: string[], flags: Record<string, string | boolean>): Promise<void> {
    const action = args[0] || "stats";
    const storySystem = this.createStorySystemFromFlags(flags);

    switch (action) {
      case "clear":
        console.log("🗑️  Clearing cache...");
        await storySystem.clearCache();
        console.log("✓ Cache cleared");
        break;

      case "validate":
        console.log("🔍 Validating cache...");
        const validation = await storySystem.validateCache();

        if (validation.valid) {
          console.log("✓ Cache is valid");
        } else {
          console.log("⚠️  Cache has issues:");
          validation.issues.forEach((issue) => console.log(`    ${issue}`));

          if (validation.fixedIssues > 0) {
            console.log(`✓ Fixed ${validation.fixedIssues} issues`);
          }
        }
        break;

      case "stats":
      default:
        console.log("📊 Cache Statistics:");
        const stats = await storySystem.getStats();

        console.log(`  Cache entries: ${stats.cache.totalEntries}`);
        console.log(`  Cache size: ${Math.round(stats.cache.totalSize / 1024)}KB`);

        if (stats.cache.oldestEntry) {
          const age = Math.round((Date.now() - stats.cache.oldestEntry) / 1000 / 60);
          console.log(`  Oldest entry: ${age} minutes ago`);
        }

        console.log(`  Components: ${stats.components.total}`);
        console.log(`  With stories: ${stats.components.withStories}`);
        console.log(`  Errors: ${stats.components.errors}`);
        break;
    }
  }

  private async statsCommand(flags: Record<string, string | boolean>): Promise<void> {
    console.log("📊 Story System Statistics:");

    const storySystem = this.createStorySystemFromFlags(flags);
    const stats = await storySystem.getStats();

    console.log(`\n🧩 Components:`);
    console.log(`  Total found: ${stats.components.total}`);
    console.log(`  With stories: ${stats.components.withStories}`);
    console.log(`  Errors: ${stats.components.errors}`);

    console.log(`\n💾 Cache:`);
    console.log(`  Entries: ${stats.cache.totalEntries}`);
    console.log(`  Size: ${Math.round(stats.cache.totalSize / 1024)}KB`);

    if (stats.cache.oldestEntry && stats.cache.newestEntry) {
      const oldestAge = Math.round((Date.now() - stats.cache.oldestEntry) / 1000 / 60);
      const newestAge = Math.round((Date.now() - stats.cache.newestEntry) / 1000 / 60);
      console.log(`  Age range: ${newestAge}-${oldestAge} minutes`);
    }
  }

  private async serveCommand(flags: Record<string, string | boolean>): Promise<void> {
    console.log("🚀 Starting AI Story Server...");

    const { createStoryServer } = await import("./story-server");

    const port = flags.port ? parseInt(flags.port as string) : 6006;
    const host = (flags.host as string) || "0.0.0.0";
    const open = flags.open === true;

    const server = createStoryServer({
      port,
      host,
      open,
      cors: true,
      storySystemOptions: {
        cacheDir: flags.cacheDir as string,
        aiOptions: {
          model: (flags.model as any) || "claude-3.5-sonnet",
          temperature: flags.temperature ? parseFloat(flags.temperature as string) : 0.3,
          maxTokens: flags.maxTokens ? parseInt(flags.maxTokens as string) : 2000,
        },
      },
    });

    try {
      await server.start();

      // Keep server running
      process.on("SIGINT", async () => {
        console.log("\n🛑 Shutting down server...");
        await server.stop();
        process.exit(0);
      });

      process.on("SIGTERM", async () => {
        console.log("\n🛑 Shutting down server...");
        await server.stop();
        process.exit(0);
      });
    } catch (error) {
      console.error("❌ Failed to start server:", error);
      process.exit(1);
    }
  }

  private async validateCommand(flags: Record<string, string | boolean>): Promise<void> {
    console.log("🔍 Validating story system...");

    const storySystem = this.createStorySystemFromFlags(flags);

    // Validate cache
    const cacheValidation = await storySystem.validateCache();

    console.log(`\n💾 Cache Validation:`);
    if (cacheValidation.valid) {
      console.log("  ✓ Cache is valid");
    } else {
      console.log("  ⚠️  Cache has issues:");
      cacheValidation.issues.forEach((issue) => console.log(`    ${issue}`));

      if (cacheValidation.fixedIssues > 0) {
        console.log(`  ✓ Fixed ${cacheValidation.fixedIssues} issues`);
      }
    }

    // TODO: Add more validation checks
    console.log(`\n✓ Validation complete`);
  }

  private showHelp(): void {
    console.log(`
🎨 AI Story System CLI

Usage: node cli.js <command> [options]

Commands:
  scan                    Scan for React components
  generate [component]    Generate stories (all or specific component)
  serve                   Start AI story development server
  cache <action>          Cache management (stats|clear|validate)
  stats                   Show system statistics
  validate                Validate system integrity
  help                    Show this help

Options:
  --cache-dir <path>      Cache directory (default: .fiddle-stories)
  --model <model>         AI model to use (claude-3.5-sonnet|gpt-4)
  --temperature <num>     AI temperature (0.0-1.0, default: 0.3)
  --max-tokens <num>      Max AI tokens (default: 2000)
  --port <num>            Server port (default: 6006)
  --host <host>           Server host (default: 0.0.0.0)
  --open                  Open browser automatically
  --verbose, -v           Verbose output

Examples:
  node cli.js scan --verbose
  node cli.js generate Button
  node cli.js generate --model gpt-4
  node cli.js serve --port 6006 --open
  node cli.js cache clear
  node cli.js stats
`);
  }
}

// Run CLI if called directly
if (require.main === module) {
  const cli = new StoryCLI();
  cli.run(process.argv).catch((error) => {
    console.error("❌ CLI Error:", error);
    process.exit(1);
  });
}

export { StoryCLI };
