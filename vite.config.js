import { resolve } from 'path';
import { defineConfig } from 'vite';

// Multi-page app: landing menu, the 3D game, the marketplace gallery and the lore codex.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        game: resolve(__dirname, 'game.html'),
        marketplace: resolve(__dirname, 'marketplace.html'),
        lore: resolve(__dirname, 'lore.html'),
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
});
