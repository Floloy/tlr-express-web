import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Playwright specs live in tests/e2e and must not be picked up by Vitest.
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
