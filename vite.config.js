import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const PROXIED = ['/api', '/uploads', '/sitemap.xml', '/sitemaps', '/robots.txt'];

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': `${import.meta.dirname}/src` }, dedupe: ['react', 'react-dom', 'motion'] },
  server: {
    port: 5173,
    strictPort: true,
    proxy: Object.fromEntries(PROXIED.map((path) => [path, apiOrigin(mode)])),
  },
  build: { target: 'es2022', assetsInlineLimit: 2048 },
  // One bundle for the server renderer, so it does not depend on the client's node_modules layout.
  ssr: { noExternal: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './tests/setup.js',
    include: ['tests/**/*.test.{js,jsx}'],
  },
}));

function apiOrigin(mode) {
  return new URL(loadEnv(mode, import.meta.dirname, 'VITE_').VITE_API_URL || 'http://localhost:5000').origin;
}
