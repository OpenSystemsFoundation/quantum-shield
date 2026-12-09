import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    include: ['packages/*/src/**/*.test.ts', 'apps/web/src/**/*.test.ts'],
    exclude: ['apps/web/tests/e2e/**', '**/node_modules/**'],
  },
  resolve: {
    alias: {
      // Web-only modules (browser OAuth, IndexedDB, scan worker client).
      '@lib': path.resolve(import.meta.dirname, 'apps/web/src/lib'),
      '@components': path.resolve(import.meta.dirname, 'apps/web/src/components'),
    },
  },
});
