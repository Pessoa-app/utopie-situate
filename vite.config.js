import fs from 'node:fs';
import { defineConfig } from 'vite';

// Inserisce le pagine del libro (testo vero) direttamente in index.html,
// dopo l'elaborazione di Vite, così il sito è leggibile anche senza JavaScript.
const injectPages = () => ({
  name: 'inject-pages',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const pages = fs.readFileSync('src/generated/pages.html', 'utf8');
      return html.replace('<!--PAGES-->', pages);
    },
  },
});

export default defineConfig({
  base: './',
  plugins: [injectPages()],
  server: { port: 5173, host: true },
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 0 },
});
