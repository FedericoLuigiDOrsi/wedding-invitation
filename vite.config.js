import { defineConfig } from 'vite';
import { layoutSaver } from './tools/editor/vite-plugin.js';
import { desktopFrame } from './tools/desktop-frame-plugin.js';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [layoutSaver(), desktopFrame()],
  build: { rollupOptions: { input: { invite: resolve(import.meta.dirname, 'index.html'), desktop: resolve(import.meta.dirname, 'desktop.html') } } },
});
