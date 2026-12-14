import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    emptyOutDir: false,
  },
  preview: {
    port: 4420,
    strictPort: true,
    cors: true,
  },
});
