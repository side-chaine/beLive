import { defineConfig } from 'vitest/config';
export default defineConfig({
  root: process.cwd(),
  test: {
    environment: 'node',
    globals: false,
    include: ['team-m/reports/research-detector-2026-12-17/e8e9/e8_mirror.test.ts'],
    testTimeout: 600000,
    fileParallelism: false,
  },
});
