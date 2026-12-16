import { defineConfig } from 'vitest/config';

// STAB-01: node-only runner for the pure F1 tail. Not part of src/, gitignored.
export default defineConfig({
  root: process.cwd(),
  test: {
    environment: 'node',
    globals: false,
    include: ['team-m/reports/quality-gate/stab01/**/*.test.ts'],
    testTimeout: 120000,
  },
});
