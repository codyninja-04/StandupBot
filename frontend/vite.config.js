import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development we proxy /api to the backend so the frontend can use
// same-origin relative URLs and avoid CORS entirely.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
