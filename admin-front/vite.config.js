import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const DEFAULT_API_ORIGIN = 'http://localhost:5001';

export default defineConfig(({ mode }) => {
  const api = loadEnv(mode, import.meta.dirname, 'VITE_').VITE_ADMIN_API_ORIGIN || DEFAULT_API_ORIGIN;
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': `${import.meta.dirname}/src` }, dedupe: ['react', 'react-dom', 'motion'] },
    server: { port: 5174, strictPort: true, proxy: { '/api': api, '/uploads': api } },
    build: { target: 'es2022', assetsInlineLimit: 2048 },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './tests/setup.js',
      include: ['tests/**/*.test.{js,jsx}'],
    },
  };
});
