import { defineConfig } from 'vite';

// Penpot's sandbox cannot load modules, so the plugin code is a single classic script.
export default defineConfig({
  publicDir: false,
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/plugin.ts',
      formats: ['iife'],
      name: 'wordartPlugin',
      fileName: () => 'plugin.js',
    },
  },
});
