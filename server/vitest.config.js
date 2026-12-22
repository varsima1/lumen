import { defineConfig } from 'vitest/config';
import { testEnvironment } from '../admin-back/tests/environment.js';

export default defineConfig({
  test: {
    setupFiles: './src/config/role.js',
    include: ['tests/**/*.test.js'],
    globalSetup: '../admin-back/tests/globalSetup.js',
    // All files share one seeded database, so they run one after another.
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
    env: { ...testEnvironment('public'), CLIENT_DIST: 'tests/fixtures/site' },
  },
});
