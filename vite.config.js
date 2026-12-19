import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// During `vite dev`, map production ./dist/ references in root HTML to live /src/ modules for HMR
const devSourceRewrite = {
  name: 'dev-source-rewrite',
  apply: 'serve',
  transformIndexHtml(html) {
    return html
      .replace('./dist/main.css', '/src/styles/main.css')
      .replace('./dist/main.js', '/src/main.js');
  },
};

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [devSourceRewrite],
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'src/main.js'),
        style: resolve(import.meta.dirname, 'src/styles/main.css'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.names?.some((n) => n.endsWith('.css'))) {
            return 'main.css';
          }
          return '[name][extname]';
        },
        manualChunks(id) {
          if (id.includes('node_modules/three')) {
            return 'three';
          }
        },
      },
    },
  },
  server: {
    port: 8080,
    open: false,
  },
  preview: {
    port: 8080,
  },
});
