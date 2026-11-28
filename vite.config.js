import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'public-document-directory-indexes',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [path, query] = (req.url || '').split('?');
        if (path === '/codex/' || path === '/archive/village-v2/') {
          req.url = path + 'index.html' + (query ? '?' + query : '');
        }
        next();
      });
    },
  }],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
  },
});
