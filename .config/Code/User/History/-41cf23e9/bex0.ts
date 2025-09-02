import { createScopedLogger } from "~/utils/logger";
import { HOT_RELOAD_HANDLER_SCRIPT } from "../hot-reload-handler";

const logger = createScopedLogger("HTMLInjection");

/**
 * Script that listens for injection messages from the parent window
 */
export const INJECTION_LISTENER_SCRIPT = `
<script>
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
</script>`;

/**
 * Combined script that includes both injection listener and hot reload handler
 */
export const ENHANCED_INJECTION_SCRIPT = `
<script>
// Injection listener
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

// Hot reload handler
${HOT_RELOAD_HANDLER_SCRIPT}
</script>`;

/**
 * Check if HTML content already has the injection listener
 */
export function hasInjectionListener(htmlContent: string): boolean {
  return htmlContent.includes("FIDDLE_INJECT_SCRIPT");
}

/**
 * Check if HTML content already has the enhanced injection script (with hot reload)
 */
export function hasEnhancedInjection(htmlContent: string): boolean {
  return htmlContent.includes("HOT_RELOAD_READY");
}

/**
 * Add injection listener to HTML content if it doesn't already have one
 */
export function ensureInjectionListener(htmlContent: string): string {
  if (hasInjectionListener(htmlContent)) {
    logger.debug("HTML already has injection listener");
    return htmlContent;
  }

  // Try to inject after <head> tag
  if (htmlContent.includes("<head>")) {
    const injectedContent = htmlContent.replace("<head>", `<head>${INJECTION_LISTENER_SCRIPT}`);
    logger.debug("Added injection listener after <head> tag");
    return injectedContent;
  }

  // Try to inject before </head> tag
  if (htmlContent.includes("</head>")) {
    const injectedContent = htmlContent.replace(
      "</head>",
      `${INJECTION_LISTENER_SCRIPT}
</head>`
    );
    logger.debug("Added injection listener before </head> tag");
    return injectedContent;
  }

  // If no head tag found, try to inject after <html> tag
  if (htmlContent.includes("<html")) {
    const htmlTagMatch = htmlContent.match(/<html[^>]*>/);
    if (htmlTagMatch) {
      const injectedContent = htmlContent.replace(
        htmlTagMatch[0],
        `${htmlTagMatch[0]}
<head>${INJECTION_LISTENER_SCRIPT}
</head>`
      );
      logger.debug("Added injection listener with new head section");
      return injectedContent;
    }
  }

  // If no html tag found, prepend the script
  const injectedContent = `<!DOCTYPE html>
<html>
<head>${INJECTION_LISTENER_SCRIPT}
</head>
<body>
${htmlContent}
</body>
</html>`;

  logger.debug("Wrapped content with HTML structure and injection listener");
  return injectedContent;
}

/**
 * Add enhanced injection script (with hot reload) to HTML content
 */
export function ensureEnhancedInjection(htmlContent: string): string {
  if (hasEnhancedInjection(htmlContent)) {
    logger.debug("HTML already has enhanced injection script");
    return htmlContent;
  }

  // Try to inject after <head> tag
  if (htmlContent.includes("<head>")) {
    const injectedContent = htmlContent.replace("<head>", `<head>${ENHANCED_INJECTION_SCRIPT}`);
    logger.debug("Added enhanced injection script after <head> tag");
    return injectedContent;
  }

  // Try to inject before </head> tag
  if (htmlContent.includes("</head>")) {
    const injectedContent = htmlContent.replace(
      "</head>",
      `${ENHANCED_INJECTION_SCRIPT}
</head>`
    );
    logger.debug("Added enhanced injection script before </head> tag");
    return injectedContent;
  }

  // If no head tag found, try to inject after <html> tag
  if (htmlContent.includes("<html")) {
    const htmlTagMatch = htmlContent.match(/<html[^>]*>/);
    if (htmlTagMatch) {
      const injectedContent = htmlContent.replace(
        htmlTagMatch[0],
        `${htmlTagMatch[0]}
<head>${ENHANCED_INJECTION_SCRIPT}
</head>`
      );
      logger.debug("Added enhanced injection script with new head section");
      return injectedContent;
    }
  }

  // If no html tag found, prepend the script
  const injectedContent = `<!DOCTYPE html>
<html>
<head>${ENHANCED_INJECTION_SCRIPT}
</head>
<body>
${htmlContent}
</body>
</html>`;

  logger.debug("Wrapped content with HTML structure and enhanced injection script");
  return injectedContent;
}

/**
 * Process HTML file content to ensure it has injection capabilities
 */
export function processHTMLFile(filePath: string, content: string): string {
  // Only process HTML files
  if (!filePath.toLowerCase().endsWith(".html")) {
    return content;
  }

  logger.debug(`Processing HTML file: ${filePath}`);
  return ensureEnhancedInjection(content);
}
