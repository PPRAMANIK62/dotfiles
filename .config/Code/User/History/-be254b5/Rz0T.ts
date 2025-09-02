// Test script for the component scanner
import { createScopedLogger } from "~/utils/logger";
import { EnhancedComponentScanner } from "./enhanced-component-scanner";

const logger = createScopedLogger("TestComponentScanner");

async function testComponentScanner() {
  console.log("🧪 Testing Enhanced Component Scanner");

  try {
    const scanner = new EnhancedComponentScanner();

    console.log("📡 Scanning for components...");
    const result = await scanner.scanForStoryGeneration();

    console.log("\n📊 Scan Results:");
    console.log(`  Total files: ${result.totalFiles}`);
    console.log(`  Processed files: ${result.processedFiles}`);
    console.log(`  Components found: ${result.components.length}`);
    console.log(`  Scan time: ${result.scanTime}ms`);

    if (result.errors.length > 0) {
      console.log(`\n❌ Errors (${result.errors.length}):`);
      result.errors.forEach((error) => console.log(`  ${error}`));
    }

    if (result.warnings.length > 0) {
      console.log(`\n⚠️  Warnings (${result.warnings.length}):`);
      result.warnings.forEach((warning) => console.log(`  ${warning}`));
    }

    console.log("\n🧩 Found Components:");
    result.components.forEach((component, index) => {
      console.log(`\n${index + 1}. ${component.name}`);
      console.log(`   File: ${component.filePath}`);
      console.log(`   Type: ${component.type}`);
      console.log(`   Props: ${component.props.length}`);

      if (component.props.length > 0) {
        console.log(`   Props Details:`);
        component.props.forEach((prop) => {
          console.log(`     - ${prop.name}: ${prop.type}${prop.required ? " (required)" : ""}`);
        });
      }

      console.log(`   State Variables: ${component.storyMetadata.stateVariables.join(", ") || "None"}`);
      console.log(`   Event Handlers: ${component.storyMetadata.eventHandlers.join(", ") || "None"}`);
      console.log(`   Has Loading State: ${component.storyMetadata.hasLoadingState}`);
      console.log(`   Has Error State: ${component.storyMetadata.hasErrorState}`);
      console.log(`   Has Empty State: ${component.storyMetadata.hasEmptyState}`);

      if (component.documentation) {
        console.log(`   Documentation: ${component.documentation.substring(0, 100)}...`);
      }
    });

    console.log("\n✅ Component scanner test completed successfully!");
  } catch (error) {
    console.error("❌ Test failed:", error);
    process.exit(1);
  }
}

// Run test if called directly
if (require.main === module) {
  testComponentScanner();
}

export { testComponentScanner };
