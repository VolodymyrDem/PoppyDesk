import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {existsSync, createReadStream} from 'node:fs';
import {resolve, extname} from 'node:path';

// The site is served by GitHub Pages from the repository's root, next to the appcast, the
// installer and the film. The build writes index.html and app/ there and touches nothing else.
const root = resolve(import.meta.dirname, '..');

// In development, the pictures, the film and the appcast come from the root as they will live.
const types = {'.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.xml': 'application/xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4'};
const serveRoot = {
  name: 'serve-root',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = decodeURIComponent((req.url ?? '').split('?')[0]);
      if (!/^\/(assets|film)\/|^\/appcast\.xml$/.test(path)) return next();
      const file = resolve(root, '.' + path);
      if (!file.startsWith(root) || !existsSync(file)) return next();
      res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
      createReadStream(file).pipe(res);
    });
  },
};

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react(), serveRoot],
  build: {
    outDir: root,
    emptyOutDir: false,
    assetsDir: 'app',
    target: 'es2022',
  },
});
