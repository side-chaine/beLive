import { defineConfig } from 'vitest/config';

// 006 · E2-SYN / E7 diagnostics · offline pure-tail runner config (not part of src/; team-m is gitignored).
export default defineConfig({
  root: process.cwd(),
  test: {
    environment: 'node',
    globals: false,
    include: [
      'team-m/reports/research-detector-2026-12-17/e2e7/e7_arms.test.ts',
    ],
    testTimeout: 300000,
    fileParallelism: false,
  },
});
