import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';

function buildId(): string {
  try {
    const hash = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return `${hash}-${new Date().toISOString().slice(0, 10)}`;
  } catch {
    return 'dev';
  }
}

export default defineConfig({
  base: './',
  define: {
    __BUILD_ID__: JSON.stringify(buildId()),
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
