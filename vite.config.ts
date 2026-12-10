import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // The map page chunk is ~1.1 MB because of MapLibre GL; it is lazy-loaded.
    chunkSizeWarningLimit: 1200,
  },
});
