import { defineConfig } from 'vitest/config';

const server = process.env.TEST_MONGODB_SERVER || 'mongodb://127.0.0.1:27017';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    env: { NODE_ENV: 'test', MONGODB_URI: `${server}/lumen_automotive_test_core` },
  },
});
