import { defineConfig } from 'vite';
/** The trial builds on its own. The course's build never includes it. */
export default defineConfig({ base: './', build: { target: 'esnext', outDir: 'dist', emptyOutDir: true } });
