// AST parsing utilities for component analysis
import { createScopedLogger } from "~/utils/logger";
import type { PropDefinition } from "../types";

const logger = createScopedLogger("ASTParser");

export class ASTParser {
  /**
   * Extract TypeScript prop definitions from component content
   */
  static extractPropTypes(content: string, componentName: string): PropDefinition[] {
    const props: PropDefinition[] = [];

    try {
      // Look for TypeScript interface definitions
      const interfaceProps = this.extractFromInterface(content, componentName);
      props.push(...interfaceProps);

      // Look for type definitions
      const typeProps = this.extractFromType(content, componentName);
      props.push(...typeProps);

      // Look for inline prop types in function parameters
      const inlineProps = this.extractInlineProps(content, componentName);
      props.push(...inlineProps);

      // Look for PropTypes (legacy)
      const propTypesProps = this.extractFromPropTypes(content, componentName);
      props.push(...propTypesProps);

      logger.debug(`Extracted ${props.length} props for ${componentName}`);
      return props;
    } catch (error) {
      logger.error(`Failed to extract props for ${componentName}`, error);
      return [];
    }
  }

  /**
   * Extract props from TypeScript interface
   */
  private static extractFromInterface(content: string, componentName: string): PropDefinition[] {
    const props: PropDefinition[] = [];

    // Look for interface ComponentNameProps
    const interfacePattern = new RegExp(`interface\\s+${componentName}Props\\s*\\{([^}]+)\\}`, "gs");

    const match = interfacePattern.exec(content);
    if (match) {
      const interfaceBody = match[1];
      const propMatches = interfaceBody.matchAll(/(\w+)(\?)?:\s*([^;,\n]+)[;,]?/g);

      for (const propMatch of propMatches) {
        const [, name, optional, type] = propMatch;
        props.push({
          name,
          type: this.normalizeType(type.trim()),
          required: !optional,
          tsType: type.trim(),
          description: this.extractJSDocForProp(content, name),
        });
      }
    }

    return props;
  }

  /**
   * Extract props from type definition
   */
  private static extractFromType(content: string, componentName: string): PropDefinition[] {
    const props: PropDefinition[] = [];

    // Look for type ComponentNameProps = { ... }
    const typePattern = new RegExp(`type\\s+${componentName}Props\\s*=\\s*\\{([^}]+)\\}`, "gs");

    const match = typePattern.exec(content);
    if (match) {
      const typeBody = match[1];
      const propMatches = typeBody.matchAll(/(\w+)(\?)?:\s*([^;,\n]+)[;,]?/g);

      for (const propMatch of propMatches) {
        const [, name, optional, type] = propMatch;
        props.push({
          name,
          type: this.normalizeType(type.trim()),
          required: !optional,
          tsType: type.trim(),
          description: this.extractJSDocForProp(content, name),
        });
      }
    }

    return props;
  }

  /**
   * Extract props from function parameters
   */
  private static extractInlineProps(content: string, componentName: string): PropDefinition[] {
    const props: PropDefinition[] = [];

    // Look for function Component({ prop1, prop2 }: { ... })
    const functionPattern = new RegExp(
      `(?:function\\s+${componentName}|const\\s+${componentName}\\s*=)\\s*\\([^)]*\\{([^}]+)\\}[^)]*:\\s*\\{([^}]+)\\}`,
      "gs"
    );

    const match = functionPattern.exec(content);
    if (match) {
      const [, destructuredProps, typeDefinition] = match;

      // Parse destructured props
      const propNames = destructuredProps
        .split(",")
        .map((p) => p.trim().replace(/[{}]/g, ""))
        .filter((p) => p && !p.includes("..."));

      // Parse type definition
      const typeMatches = typeDefinition.matchAll(/(\w+)(\?)?:\s*([^;,\n]+)[;,]?/g);

      const typeMap = new Map<string, { type: string; required: boolean }>();
      for (const typeMatch of typeMatches) {
        const [, name, optional, type] = typeMatch;
        typeMap.set(name, {
          type: this.normalizeType(type.trim()),
          required: !optional,
        });
      }

      // Combine prop names with types
      for (const propName of propNames) {
        const typeInfo = typeMap.get(propName);
        if (typeInfo) {
          props.push({
            name: propName,
            type: typeInfo.type,
            required: typeInfo.required,
            tsType: typeInfo.type,
            description: this.extractJSDocForProp(content, propName),
          });
        }
      }
    }

    return props;
  }

  /**
   * Extract props from PropTypes (legacy React)
   */
  private static extractFromPropTypes(content: string, componentName: string): PropDefinition[] {
    const props: PropDefinition[] = [];

    // Look for ComponentName.propTypes = { ... }
    const propTypesPattern = new RegExp(`${componentName}\\.propTypes\\s*=\\s*\\{([^}]+)\\}`, "gs");

    const match = propTypesPattern.exec(content);
    if (match) {
      const propTypesBody = match[1];
      const propMatches = propTypesBody.matchAll(/(\w+):\s*PropTypes\.(\w+)(?:\.isRequired)?/g);

      for (const propMatch of propMatches) {
        const [fullMatch, name, propType] = propMatch;
        const required = fullMatch.includes(".isRequired");

        props.push({
          name,
          type: this.propTypeToType(propType),
          required,
          description: this.extractJSDocForProp(content, name),
        });
      }
    }

    return props;
  }

  /**
   * Extract JSDoc comment for a specific prop
   */
  private static extractJSDocForProp(content: string, propName: string): string | undefined {
    // Look for JSDoc comment before prop definition
    const jsDocPattern = new RegExp(`\\/\\*\\*([^*]|\\*(?!\\/))*\\*\\/\\s*${propName}`, "gs");

    const match = jsDocPattern.exec(content);
    if (match) {
      return match[1].replace(/\*/g, "").replace(/\n/g, " ").trim();
    }

    return undefined;
  }

  /**
   * Extract state variables from component content
   */
  static extractStateVariables(content: string): string[] {
    const stateVars: string[] = [];

    // Look for useState hooks
    const useStateMatches = content.matchAll(/const\s*\[(\w+),\s*set\w+\]\s*=\s*useState/g);
    for (const match of useStateMatches) {
      stateVars.push(match[1]);
    }

    // Look for useReducer hooks
    const useReducerMatches = content.matchAll(/const\s*\[(\w+),\s*\w+\]\s*=\s*useReducer/g);
    for (const match of useReducerMatches) {
      stateVars.push(match[1]);
    }

    // Look for class component state
    if (content.includes("this.state")) {
      const stateMatches = content.matchAll(/this\.state\.(\w+)/g);
      for (const match of stateMatches) {
        if (!stateVars.includes(match[1])) {
          stateVars.push(match[1]);
        }
      }
    }

    return stateVars;
  }

  /**
   * Extract event handlers from component content
   */
  static extractEventHandlers(content: string): string[] {
    const handlers: string[] = [];

    // Look for onClick, onChange, etc.
    const eventMatches = content.matchAll(/on[A-Z]\w*=\{([^}]+)\}/g);
    for (const match of eventMatches) {
      const handler = match[1].trim();
      if (!handlers.includes(handler)) {
        handlers.push(handler);
      }
    }

    // Look for function definitions that look like handlers
    const handlerMatches = content.matchAll(/(?:const|function)\s+(handle\w+|on\w+)/g);
    for (const match of handlerMatches) {
      if (!handlers.includes(match[1])) {
        handlers.push(match[1]);
      }
    }

    return handlers;
  }

  /**
   * Extract conditional rendering patterns
   */
  static extractConditionalRendering(content: string): string[] {
    const conditions: string[] = [];

    // Look for ternary operators
    const ternaryMatches = content.matchAll(/(\w+)\s*\?\s*[^:]+\s*:/g);
    for (const match of ternaryMatches) {
      conditions.push(`${match[1]} ? ... : ...`);
    }

    // Look for && operators
    const andMatches = content.matchAll(/(\w+)\s*&&\s*</g);
    for (const match of andMatches) {
      conditions.push(`${match[1]} && ...`);
    }

    // Look for if statements in JSX
    const ifMatches = content.matchAll(/\{.*if\s*\(([^)]+)\)/g);
    for (const match of ifMatches) {
      conditions.push(`if (${match[1]})`);
    }

    return conditions;
  }

  /**
   * Normalize TypeScript types to simpler forms
   */
  private static normalizeType(type: string): string {
    // Remove React. prefix
    type = type.replace(/React\./g, "");

    // Simplify common types
    const typeMap: Record<string, string> = {
      ReactNode: "node",
      ReactElement: "element",
      MouseEvent: "function",
      ChangeEvent: "function",
      FormEvent: "function",
      KeyboardEvent: "function",
      CSSProperties: "object",
      HTMLAttributes: "object",
      ComponentProps: "object",
    };

    for (const [from, to] of Object.entries(typeMap)) {
      if (type.includes(from)) {
        return to;
      }
    }

    // Handle union types
    if (type.includes("|")) {
      const unionTypes = type.split("|").map((t) => t.trim());
      if (unionTypes.every((t) => /^['"].*['"]$/.test(t))) {
        return "enum";
      }
      return unionTypes[0]; // Use first type as primary
    }

    // Handle array types
    if (type.includes("[]") || type.includes("Array<")) {
      return "array";
    }

    // Handle function types
    if (type.includes("=>") || type.includes("function")) {
      return "function";
    }

    // Basic types
    const basicTypes = ["string", "number", "boolean", "object", "array", "function", "node", "element"];
    const lowerType = type.toLowerCase();

    for (const basicType of basicTypes) {
      if (lowerType.includes(basicType)) {
        return basicType;
      }
    }

    return type;
  }

  /**
   * Convert PropTypes to standard types
   */
  private static propTypeToType(propType: string): string {
    const propTypeMap: Record<string, string> = {
      string: "string",
      number: "number",
      bool: "boolean",
      array: "array",
      object: "object",
      func: "function",
      node: "node",
      element: "element",
      instanceOf: "object",
      oneOf: "enum",
      oneOfType: "union",
      arrayOf: "array",
      objectOf: "object",
      shape: "object",
    };

    return propTypeMap[propType] || "any";
  }

  /**
   * Extract default props from component
   */
  static extractDefaultProps(content: string, componentName: string): Record<string, any> {
    const defaultProps: Record<string, any> = {};

    try {
      // Look for ComponentName.defaultProps = { ... }
      const defaultPropsPattern = new RegExp(`${componentName}\\.defaultProps\\s*=\\s*\\{([^}]+)\\}`, "gs");

      const match = defaultPropsPattern.exec(content);
      if (match) {
        const defaultPropsBody = match[1];
        const propMatches = defaultPropsBody.matchAll(/(\w+):\s*([^,\n]+)/g);

        for (const propMatch of propMatches) {
          const [, name, value] = propMatch;
          defaultProps[name] = this.parseValue(value.trim());
        }
      }

      // Also look for default parameters in function definition
      const functionDefaultsPattern = new RegExp(
        `(?:function\\s+${componentName}|const\\s+${componentName}\\s*=)\\s*\\([^)]*\\{([^}]+)\\}\\s*=\\s*\\{([^}]+)\\}`,
        "gs"
      );

      const functionMatch = functionDefaultsPattern.exec(content);
      if (functionMatch) {
        const [, , defaults] = functionMatch;
        const defaultMatches = defaults.matchAll(/(\w+):\s*([^,\n]+)/g);

        for (const defaultMatch of defaultMatches) {
          const [, name, value] = defaultMatch;
          defaultProps[name] = this.parseValue(value.trim());
        }
      }

      return defaultProps;
    } catch (error) {
      logger.error(`Failed to extract default props for ${componentName}`, error);
      return {};
    }
  }

  /**
   * Parse a string value to appropriate type
   */
  private static parseValue(value: string): any {
    // Remove quotes for strings
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      return value.slice(1, -1);
    }

    // Parse numbers
    if (/^\d+$/.test(value)) {
      return parseInt(value, 10);
    }

    if (/^\d+\.\d+$/.test(value)) {
      return parseFloat(value);
    }

    // Parse booleans
    if (value === "true") return true;
    if (value === "false") return false;

    // Parse null/undefined
    if (value === "null") return null;
    if (value === "undefined") return undefined;

    // Return as string for complex values
    return value;
  }
}
