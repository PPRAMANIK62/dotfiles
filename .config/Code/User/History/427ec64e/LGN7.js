#!/usr/bin/env node

// Simple test to verify that .storybook directories are included in file listings
// This simulates the find command used in listFilesRecursive

import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Test the find command pattern used in the modified listFilesRecursive function
const testBasePath = path.join(__dirname, 'e2b-templates/react');

console.log('Testing find command for .storybook inclusion...');
console.log('Base path:', testBasePath);

try {
  // This is the modified command from listFilesRecursive
  const command = `find "${testBasePath}" -type f -o -type d | grep -v node_modules | grep -v vite-app | grep -v '/\\.git' | grep -v '/\\.next' | grep -v '/\\.cache' | grep -v '/\\.env' | grep -v '/\\.DS_Store' | sort`;

  console.log('\nExecuting command:', command);

  const result = execSync(command, { encoding: 'utf8' });
  const lines = result.trim().split('\n').filter(line => line.trim());

  console.log('\nResults:');
  lines.forEach(line => {
    const isStorybook = line.includes('.storybook');
    console.log(`${isStorybook ? '✅' : '  '} ${line}`);
  });

  const storybookEntries = lines.filter(line => line.includes('.storybook'));

  console.log(`\n📊 Summary:`);
  console.log(`Total entries: ${lines.length}`);
  console.log(`Storybook entries: ${storybookEntries.length}`);

  if (storybookEntries.length > 0) {
    console.log('✅ SUCCESS: .storybook directories are included in the listing!');
    console.log('Storybook entries found:');
    storybookEntries.forEach(entry => console.log(`  - ${entry}`));
  } else {
    console.log('❌ FAILURE: No .storybook directories found in the listing');
  }

} catch (error) {
  console.error('Error running test:', error.message);
}
