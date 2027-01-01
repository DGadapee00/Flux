import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5206,
    strictPort: true,
    open: false,
  },
  build: {
    target: 'esnext',
  },
});
