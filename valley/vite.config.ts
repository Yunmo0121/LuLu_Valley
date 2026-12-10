import { defineConfig } from 'vitest/config';

export default defineConfig({
  // same origin as the mini-games so they share the localStorage wallet
  base: '/LuLu_Valley/valley/',
  server: { fs: { allow: ['..'] } },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      // fixed name so the arcade page can link it
      input: { main: 'index.html', fonts: 'src/fonts.ts' },
      output: {
        entryFileNames: (c) => (c.name === 'fonts' ? 'fonts.js' : 'assets/[name]-[hash].js'),
        assetFileNames: (a) => (a.names?.includes('fonts.css') ? 'fonts.css' : 'assets/[name]-[hash][extname]'),
      },
    },
  },
  test: { include: ['src/**/*.test.ts'] },
});
