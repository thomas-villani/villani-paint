import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the built site works from any subpath on GitHub Pages
  // (e.g. https://<user>.github.io/villani-paint/) without hardcoding the repo name.
  base: './',
  build: {
    target: 'es2020',
    outDir: 'dist',
  },
});
