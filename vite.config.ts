import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Compatible GitHub Pages (chemins relatifs) et déploiement HTTPS standard
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
  preview: {
    port: 4173,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react', 'dompurify'],
        },
      },
    },
  },
});
