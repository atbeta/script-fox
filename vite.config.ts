import { defineConfig } from 'vite';
import pkg from './package.json';
import preact from '@preact/preset-vite';
import { resolve } from 'path';

export default defineConfig({
  define: {
    __SF_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [preact()],
  root: 'src',
  publicDir: '../public',
  build: {
    outDir: '../dist',
    emptyOutDir: false,
    target: 'es2022',
    modulePreload: false,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/index.html'),
        options: resolve(__dirname, 'src/options/index.html'),
        'content/bootstrap': resolve(__dirname, 'src/content/bootstrap.ts'),
        'content/relay': resolve(__dirname, 'src/content/relay.ts'),
        'content/greasyfork': resolve(__dirname, 'src/content/greasyfork.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'content/bootstrap') return 'content/bootstrap.js';
          if (chunkInfo.name === 'content/relay') return 'content/relay.js';
          if (chunkInfo.name === 'content/greasyfork') return 'content/greasyfork.js';
          return '[name]/[name].js';
        },
        chunkFileNames: 'chunks/[name].[hash].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
});
