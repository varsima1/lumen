import { defineConfig } from 'vitest/config';
import { testEnvironment } from './tests/environment.js';

export default defineConfig({
  test: {
    setupFiles: './src/config/role.js',
    include: ['tests/**/*.test.js'],
    globalSetup: './tests/globalSetup.js',
    // All files share one seeded database, so they run one after another.
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
    // Lets the tests of the sign-in limits choose their address with X-Forwarded-For.
    env: { ...testEnvironment('admin'), TRUST_PROXY: '1' },
  },
});
