// Runs after both Vite builds: renders every page to dist/ as static HTML.
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fillTemplate, loadPages, rss} from './content.ts';
import {BASE} from './base.ts';

const dist = join(import.meta.dirname, '../dist');
const server = join(import.meta.dirname, '../.ssr/entry-server.js');
const {render} = await import(pathToFileURL(server).href);
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const write = (path: string, body: string) => {
  mkdirSync(dirname(join(dist, path)), {recursive: true});
  writeFileSync(join(dist, path), body);
};

const pages = await loadPages(BASE);
for (const page of pages) {
  write(page.path.endsWith('.html') ? page.path : `${page.path}index.html`, fillTemplate(template, page, render(page)));
  if (page.kind === 'list') write(`${page.path}index.xml`, rss(page, process.env.SITE_URL ?? '', BASE));
}
rmSync(join(import.meta.dirname, '../.ssr'), {recursive: true});
console.log(`prerendered ${pages.length} pages`);
