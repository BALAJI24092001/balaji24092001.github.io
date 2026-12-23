import react from '@vitejs/plugin-react';
import {readFileSync} from 'node:fs';
import {defineConfig, type Plugin} from 'vite';
import {BASE} from './site/base.ts';
import {fillTemplate, loadPages} from './site/content.ts';

// In dev, render each page on the server exactly as the build does.
const devPages = (): Plugin => ({
  name: 'dev-pages',
  apply: 'serve',
  configureServer(server) {
    server.watcher.add(['blog', 'notes', 'data']);
    server.watcher.on('all', (_event, file) => {
      if (/\.(md|yaml)$/.test(file)) server.ws.send({type: 'full-reload'});
    });
    return () => server.middlewares.use(async (req, res, next) => {
      try {
        const url = (req.originalUrl ?? '/').split('?')[0];
        const path = url.replace(BASE, '').replace(/index\.html$/, '');
        const pages = await loadPages(BASE);
        const page = pages.find((p) => p.path === path) ?? pages.find((p) => p.kind === 'missing')!;
        const template = await server.transformIndexHtml(url, readFileSync('index.html', 'utf8'));
        const {render} = await server.ssrLoadModule('/src/entry-server.tsx');
        res.statusCode = page.kind === 'missing' ? 404 : 200;
        res.setHeader('Content-Type', 'text/html');
        res.end(fillTemplate(template, page, render(page)));
      } catch (error) {
        next(error);
      }
    });
  },
});

export default defineConfig({
  base: BASE,
  appType: 'mpa',
  plugins: [react(), devPages()],
  ssr: {noExternal: [/^@astryxdesign\//]},
});
