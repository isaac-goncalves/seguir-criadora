import { defineConfig } from 'vitest/config';

// e2e/ é do Playwright; o Vitest só roda tests/
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
