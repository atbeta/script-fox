import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';
import { copyFileSync, mkdirSync } from 'fs';

export default defineConfig({
  plugins: [
    preact(),
    {
      name: 'firefox-manifest',
      writeBundle() {
        const dist = resolve(__dirname, 'dist-firefox');
        mkdirSync(dist, { recursive: true });
        copyFileSync(
          resolve(__dirname, 'public/manifest-firefox.json'),
          resolve(dist, 'manifest.json')
        );
      },
    },
  ],
  root: 'src',
  publicDir: '../public',
  build: {
    outDir: '../dist-firefox',
    emptyOutDir: true,
    target: 'es2022',
    modulePreload: false,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/index.html'),
        options: resolve(__dirname, 'src/options/index.html'),
        background: resolve(__dirname, 'src/background/serviceWorker.ts'),
        'content/bootstrap': resolve(__dirname, 'src/content/bootstrap.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'background') return 'background/serviceWorker.js';
          if (chunkInfo.name === 'content/bootstrap') return 'content/bootstrap.js';
          return '[name]/[name].js';
        },
        chunkFileNames: 'chunks/[name].[hash].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
});
