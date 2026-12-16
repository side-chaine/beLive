import { defineConfig } from 'vitest/config';

// F1 runtime known-truth validation: node-only R0 (pure tail control) runner. Not part of src/, gitignored.
export default defineConfig({
  root: process.cwd(),
  test: {
    environment: 'node',
    globals: false,
    include: ['team-m/reports/quality-gate/f1rt/r0.test.ts'],
    testTimeout: 120000,
  },
});
