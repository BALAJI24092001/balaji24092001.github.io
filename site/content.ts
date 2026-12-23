// Turns data/profile.yaml and the markdown in blog/ and notes/ into page data. Runs in Node only.
import {execFileSync} from 'node:child_process';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, parse as parsePath} from 'node:path';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import {unified} from 'unified';
import {parse as parseYaml} from 'yaml';
import type {Page, Post, Profile, Section, TocItem} from './types.ts';

const ROOT = join(import.meta.dirname, '..');
const SECTIONS: Section[] = ['blog', 'notes'];
export const SECTION_TITLES: Record<Section, string> = {blog: 'Writing', notes: 'Notes'};

interface Node {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
}

const visit = (node: Node, fn: (node: Node) => void) => {
  fn(node);
  node.children?.forEach((child) => visit(child, fn));
};
const textOf = (node: Node): string => node.value ?? node.children?.map(textOf).join('') ?? '';

// Older posts escape LaTeX line breaks for Hugo (\\\\\\); collapse them to a single break.
const fixLineBreaks = () => (tree: Node) =>
  visit(tree, (node) => {
    if (node.type !== 'math') return;
    node.value = node.value?.replace(/(\\\\){2,}/g, '\\\\');
    const code = (node as {data?: {hChildren?: Node[]}}).data?.hChildren?.[0];
    if (code) code.children = [{type: 'text', value: node.value}];
  });

// Collects what the page around the article needs, and drops a leading h1 because the page has its own title.
const collectMeta = () => (tree: Node, file: {data: Record<string, unknown>}) => {
  const first = tree.children?.find((node) => node.type === 'element');
  if (first?.tagName === 'h1') tree.children!.splice(tree.children!.indexOf(first), 1);
  const toc: TocItem[] = [];
  let lead = '';
  visit(tree, (node) => {
    if (node.tagName === 'h2' || node.tagName === 'h3')
      toc.push({id: String(node.properties?.id), label: textOf(node), level: Number(node.tagName[1])});
    if (!lead && node.tagName === 'p' && textOf(node).length > 60) lead = textOf(node).replace(/\s+/g, ' ').trim();
  });
  file.data.toc = toc;
  file.data.lead = lead;
  file.data.text = textOf(tree);
};

const markdown = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(fixLineBreaks)
  .use(remarkRehype, {allowDangerousHtml: true})
  .use(rehypeRaw)
  .use(rehypeSlug)
  .use(collectMeta)
  .use(rehypeKatex, {strict: false})
  .use(rehypeHighlight)
  .use(rehypeStringify);

export const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function splitFrontMatter(text: string): [Record<string, unknown>, string] {
  const match = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(text.replace(/\r\n/g, '\n'));
  return match ? [parseYaml(match[1]) ?? {}, match[2]] : [{}, text];
}

function createdAt(path: string): string {
  try {
    const log = execFileSync('git', ['log', '--diff-filter=A', '--follow', '--format=%aI', '--', path], {
      cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (log) return log.split('\n').at(-1)!;
  } catch { /* not a git repository: use the file date */ }
  return statSync(path).mtime.toISOString();
}

export async function loadPost(path: string, section: Section, base: string): Promise<Post | null> {
  const [meta, body] = splitFrontMatter(readFileSync(path, 'utf8'));
  if (meta.draft) return null;
  const file = await markdown.process(body);
  const text = String(file.data.text).replace(/\s+/g, ' ').trim();
  const words = text.split(' ').length;
  const lead = String(file.data.lead || text);
  const name = parsePath(path).name;
  const slug = slugify(name);
  const spaced = name.replace(/[-_]/g, ' ');
  return {
    title: String(meta.title ?? spaced[0].toUpperCase() + spaced.slice(1)),
    summary: String(meta.description ?? (lead.length > 200 ? `${lead.slice(0, 197).replace(/\s\S*$/, '')}…` : lead)),
    date: String(meta.date instanceof Date ? meta.date.toISOString() : meta.date ?? createdAt(path)).slice(0, 10),
    minutes: Math.max(1, Math.ceil(words / 220)),
    section, slug,
    url: `${base}${section}/${slug}/`,
    toc: words > 300 ? (file.data.toc as TocItem[]) : [],
    html: String(file),
  };
}

export async function loadPages(base: string): Promise<Page[]> {
  const profile = parseYaml(readFileSync(join(ROOT, 'data/profile.yaml'), 'utf8')) as Profile;
  const pages: Page[] = [];
  const latest: Record<Section, Omit<Post, 'html' | 'toc'>[]> = {blog: [], notes: []};
  const common = {profile, description: profile.intro};

  for (const section of SECTIONS) {
    const dir = join(ROOT, section);
    const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
    const posts = (await Promise.all(files.map((f) => loadPost(join(dir, f), section, base))))
      .filter((p) => p !== null)
      .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
    latest[section] = posts.map(({html: _html, toc: _toc, ...rest}) => rest);
    pages.push({...common, kind: 'list', path: `${section}/`, section, posts: latest[section],
      title: `${SECTION_TITLES[section]} · ${profile.name}`});
    posts.forEach(({html, toc, ...post}, i) => pages.push({...common, kind: 'post', path: `${section}/${post.slug}/`, section,
      post, toc, html, newer: latest[section][i - 1], older: latest[section][i + 1],
      title: `${post.title} · ${profile.name}`, description: post.summary}));
  }
  pages.push({...common, kind: 'home', path: '', posts: latest.blog, notes: latest.notes, title: `${profile.name}, ${profile.role}`});
  pages.push({...common, kind: 'missing', path: '404.html', title: `Page not found · ${profile.name}`});
  return pages;
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function rss(page: Extract<Page, {kind: 'list'}>, origin: string, base: string): string {
  const items = page.posts.map((p) =>
    `<item><title>${xml(p.title)}</title><link>${origin}${p.url}</link><guid>${origin}${p.url}</guid>` +
    `<pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${xml(p.summary)}</description></item>`).join('');
  const title = SECTION_TITLES[page.section];
  return `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>${title}</title>` +
    `<link>${origin}${base}${page.section}/</link><description>${title}</description>${items}</channel></rss>`;
}

// The page's own data travels as JSON for hydration; the article body is already in the markup.
export function fillTemplate(template: string, page: Page, app: string): string {
  const {html: _html, ...data} = page as Page & {html?: string};
  const head = `<title>${xml(page.title)}</title>` +
    `<meta name="description" content="${xml(page.description).replace(/"/g, '&quot;')}">` +
    `<meta property="og:title" content="${xml(page.title).replace(/"/g, '&quot;')}">` +
    `<meta property="og:description" content="${xml(page.description).replace(/"/g, '&quot;')}">`;
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return template
    .replace('<!--head-->', () => head)
    .replace('<!--app-->', () => app)
    .replace('<!--data-->', () => `<script id="page" type="application/json">${json}</script>`);
}
