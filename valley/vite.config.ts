import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Served at yunmo0121.github.io/LuLu_Valley/valley/, next to the mini-games,
  // so both share one origin and therefore one localStorage wallet.
  base: '/LuLu_Valley/valley/',
  server: { fs: { allow: ['..'] } },
  // Phaser alone is about 1.2 MB; splitting it would not make first load faster.
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      // fonts.css gets a fixed name so the arcade page outside this build can link it too.
      input: { main: 'index.html', fonts: 'src/fonts.ts' },
      output: {
        entryFileNames: (c) => (c.name === 'fonts' ? 'fonts.js' : 'assets/[name]-[hash].js'),
        assetFileNames: (a) => (a.names?.includes('fonts.css') ? 'fonts.css' : 'assets/[name]-[hash][extname]'),
      },
    },
  },
  test: { include: ['src/**/*.test.ts'] },
});
