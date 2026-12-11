import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  publicDir: 'publico',
  build: { outDir: 'publicacao' },
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://127.0.0.1:3001', rewrite: (p) => p.replace(/^\/api/, '') },
      '/socket.io': { target: 'http://127.0.0.1:3001', ws: true },
    },
  },
});
