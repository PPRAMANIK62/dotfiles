import crypto from "node:crypto";
import fs from "node:fs/promises";
import type { ComponentCandidate } from "~/lib/component-detection/component-analyzer.unused";
import { ComponentAnalyzer } from "~/lib/component-detection/component-analyzer.unused";
import { createScopedLogger } from "~/utils/logger";
import type { ComponentMetadata, ComponentScanResult } from "./types";
import { ASTParser } from "./utils/ast-parser";

const logger = createScopedLogger("EnhancedComponentScanner");

export class EnhancedComponentScanner extends ComponentAnalyzer {
  private componentDirs = [
    "app/components/**/*.{tsx,jsx,ts,js}",
    "src/components/**/*.{tsx,jsx,ts,js}",
    "components/**/*.{tsx,jsx,ts,js}",
    "e2b-templates/**/src/**/*.{tsx,jsx,ts,js}",
  ];

  private excludePatterns = [
    "**/*.test.{tsx,jsx,ts,js}",
    "**/*.spec.{tsx,jsx,ts,js}",
    "**/*.stories.{tsx,jsx,ts,js}",
    "**/node_modules/**",
    "**/.next/**",
    "**/dist/**",
    "**/build/**",
  ];

  /**
   * Scan for components suitable for story generation
   */
  async scanForStoryGeneration(): Promise<ComponentScanResult> {
    const startTime = Date.now();
    const components: ComponentMetadata[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];
    let totalFiles = 0;
    let processedFiles = 0;

    try {
      logger.debug("Starting component scan for story generation");

      // Get all component files
      const componentFiles = await this.getComponentFiles();
      totalFiles = componentFiles.length;

      logger.debug(`Found ${totalFiles} potential component files`);

      // Process each file
      for (const filePath of componentFiles) {
        try {
          const fileComponents = await this.analyzeComponentFile(filePath);
          components.push(...fileComponents);
          processedFiles++;
        } catch (error) {
          const typedError = error instanceof Error ? error : new Error("Unknown error");
          const errorMsg = `Failed to analyze ${filePath}: ${typedError.message}`;
          errors.push(errorMsg);
          logger.debug(errorMsg);
        }
      }

      // Filter and score components for story generation
      const storyWorthyComponents = this.filterStoryWorthyComponents(components);

      const scanTime = Date.now() - startTime;
      logger.debug(`Scan completed in ${scanTime}ms. Found ${storyWorthyComponents.length} story-worthy components`);

      return {
        components: storyWorthyComponents,
        totalFiles,
        processedFiles,
        errors,
        warnings,
        scanTime,
      };
    } catch (error) {
      logger.error("Component scan failed", error);
      throw error;
    }
  }

  /**
   * Get all component files matching patterns
   */
  private async getComponentFiles(): Promise<string[]> {
    const allFiles: string[] = [];

    for (const pattern of this.componentDirs) {
      try {
        const files = await glob(pattern, {
          ignore: this.excludePatterns,
          absolute: true,
        });
        allFiles.push(...files);
      } catch (error) {
        logger.debug(`Failed to scan pattern ${pattern}:`, error);
      }
    }

    // Remove duplicates and sort
    return [...new Set(allFiles)].sort();
  }

  /**
   * Analyze a single component file
   */
  private async analyzeComponentFile(filePath: string): Promise<ComponentMetadata[]> {
    try {
      const content = await fs.readFile(filePath, "utf-8");
      const stats = await fs.stat(filePath);

      // Use existing component extraction logic
      const candidates = this.extractComponentsFromFile(content, filePath);

      // Convert to enhanced metadata
      const components: ComponentMetadata[] = [];

      for (const candidate of candidates) {
        if (this.isValidComponent(candidate)) {
          const metadata = await this.enhanceComponentMetadata(candidate, content, stats.mtime);
          components.push(metadata);
        }
      }

      return components;
    } catch (error) {
      logger.debug(`Failed to analyze file ${filePath}:`, error);
      return [];
    }
  }

  /**
   * Enhance component candidate with story-specific metadata
   */
  private async enhanceComponentMetadata(
    candidate: ComponentCandidate,
    content: string,
    lastModified: Date
  ): Promise<ComponentMetadata> {
    const componentName = candidate.name;

    // Extract props using AST parser
    const props = ASTParser.extractPropTypes(content, componentName);
    const defaultProps = ASTParser.extractDefaultProps(content, componentName);

    // Extract story-specific metadata
    const stateVariables = ASTParser.extractStateVariables(content);
    const eventHandlers = ASTParser.extractEventHandlers(content);
    const conditionalRendering = ASTParser.extractConditionalRendering(content);

    // Analyze component patterns
    const hasLoadingState = this.detectLoadingState(content);
    const hasErrorState = this.detectErrorState(content);
    const hasEmptyState = this.detectEmptyState(content);

    // Extract documentation
    const documentation = this.extractComponentDocumentation(content, componentName);
    const jsDocComments = this.extractJSDocComments(content);

    // Generate content hash for caching
    const contentHash = this.generateContentHash(content);

    // Extract dependencies
    const dependencies = this.extractDependencies(candidate.imports);

    return {
      name: componentName,
      filePath: candidate.filePath,
      type: candidate.type,
      content: candidate.content,
      lastModified: lastModified.getTime(),

      props,
      exports: candidate.exports,
      imports: candidate.imports,
      dependencies,

      jsxElements: candidate.jsxElements,
      classNames: candidate.classNames,
      textContent: candidate.textContent,

      documentation,
      jsDocComments,

      storyMetadata: {
        propTypes: this.buildPropTypesMap(props),
        defaultProps,
        stateVariables,
        eventHandlers,
        conditionalRendering,
        hasLoadingState,
        hasErrorState,
        hasEmptyState,
      },

      contentHash,
    };
  }

  /**
   * Check if component candidate is valid for story generation
   */
  private isValidComponent(candidate: ComponentCandidate): boolean {
    // Must be a React component (starts with capital letter)
    if (!/^[A-Z]/.test(candidate.name)) {
      return false;
    }

    // Must contain JSX
    if (candidate.jsxElements.length === 0) {
      return false;
    }

    // Must be exported
    if (!candidate.exports.includes(candidate.name)) {
      return false;
    }

    // Skip utility components or hooks
    if (candidate.name.startsWith("use") || candidate.name.includes("Util")) {
      return false;
    }

    return true;
  }

  /**
   * Filter components that are worthy of story generation
   */
  private filterStoryWorthyComponents(components: ComponentMetadata[]): ComponentMetadata[] {
    return components.filter((component) => {
      // Must have props or be interactive
      const hasProps = component.props.length > 0;
      const hasState = component.storyMetadata.stateVariables.length > 0;
      const hasHandlers = component.storyMetadata.eventHandlers.length > 0;

      if (!hasProps && !hasState && !hasHandlers) {
        return false;
      }

      // Skip overly complex components (for now)
      const complexity = this.calculateComplexity(component);
      if (complexity > 100) {
        return false;
      }

      return true;
    });
  }

  /**
   * Calculate component complexity score
   */
  private calculateComplexity(component: ComponentMetadata): number {
    let score = 0;

    score += component.props.length * 2;
    score += component.storyMetadata.stateVariables.length * 3;
    score += component.storyMetadata.eventHandlers.length * 2;
    score += component.storyMetadata.conditionalRendering.length * 4;
    score += component.dependencies.length;
    score += component.jsxElements.length;

    return score;
  }

  /**
   * Detect if component has loading state patterns
   */
  private detectLoadingState(content: string): boolean {
    const loadingPatterns = [/loading/i, /isLoading/i, /pending/i, /spinner/i, /skeleton/i];

    return loadingPatterns.some((pattern) => pattern.test(content));
  }

  /**
   * Detect if component has error state patterns
   */
  private detectErrorState(content: string): boolean {
    const errorPatterns = [/error/i, /hasError/i, /isError/i, /failed/i, /catch/i];

    return errorPatterns.some((pattern) => pattern.test(content));
  }

  /**
   * Detect if component has empty state patterns
   */
  private detectEmptyState(content: string): boolean {
    const emptyPatterns = [
      /empty/i,
      /isEmpty/i,
      /noData/i,
      /no.*data/i,
      /length.*===.*0/,
      /\.length[^\n\r<\u2028\u2029]*<.*1/,
    ];

    return emptyPatterns.some((pattern) => pattern.test(content));
  }

  /**
   * Extract component documentation from JSDoc
   */
  private extractComponentDocumentation(content: string, componentName: string): string | undefined {
    // Look for JSDoc comment before component definition
    const jsDocPattern = new RegExp(
      `\\/\\*\\*([^*]|\\*(?!\\/))*\\*\\/\\s*(?:export\\s+(?:default\\s+)?)?(?:function\\s+${componentName}|const\\s+${componentName}|class\\s+${componentName})`,
      "gs"
    );

    const match = jsDocPattern.exec(content);
    if (match) {
      return match[1].replace(/\*/g, "").replace(/\n/g, " ").trim();
    }

    return undefined;
  }

  /**
   * Extract all JSDoc comments from content
   */
  private extractJSDocComments(content: string): string[] {
    const comments: string[] = [];
    const jsDocPattern = /\/\*\*([^*]|\*(?!\/))*\*\//g;

    let match;
    while ((match = jsDocPattern.exec(content)) !== null) {
      const comment = match[1].replace(/\*/g, "").replace(/\n/g, " ").trim();

      if (comment) {
        comments.push(comment);
      }
    }

    return comments;
  }

  /**
   * Generate content hash for caching
   */
  private generateContentHash(content: string): string {
    return crypto.createHash("md5").update(content).digest("hex");
  }

  /**
   * Extract dependencies from imports
   */
  private extractDependencies(imports: string[]): string[] {
    const dependencies: string[] = [];

    for (const importLine of imports) {
      // Extract package names from imports
      const packageMatch = importLine.match(/from\s+['"]([^'"]+)['"]/);
      if (packageMatch) {
        const packageName = packageMatch[1];

        // Skip relative imports
        if (!packageName.startsWith(".") && !packageName.startsWith("/")) {
          dependencies.push(packageName);
        }
      }
    }

    return [...new Set(dependencies)];
  }

  /**
   * Build prop types map for easier access
   */
  private buildPropTypesMap(props: any[]): Record<string, string> {
    const propTypes: Record<string, string> = {};

    for (const prop of props) {
      propTypes[prop.name] = prop.type;
    }

    return propTypes;
  }
}
