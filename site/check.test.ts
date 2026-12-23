import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {seats} from '../src/graphics/seats.ts';
import {cdf, fitLine, fork, interval, normal, seeded, summary} from '../src/graphics/stats.ts';
import {loadPages, loadPost, slugify, splitFrontMatter} from './content.ts';

test('a bare markdown file becomes a post', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'post-'));
  writeFileSync(join(dir, 'my-first-post.md'), '# Hello\n\nInline $a_i^2$ math.\n');
  writeFileSync(join(dir, 'draft.md'), '---\ndraft: true\n---\nhidden');
  const post = await loadPost(join(dir, 'my-first-post.md'), 'blog', '/portfolio/');
  assert.equal(post?.title, 'My first post');
  assert.equal(post?.url, '/portfolio/blog/my-first-post/');
  assert.match(post!.html, /class="katex"/);
  assert.match(post!.date, /^\d{4}-\d\d-\d\d$/);
  assert.equal(await loadPost(join(dir, 'draft.md'), 'blog', '/'), null);
});

test('front matter and slugs', () => {
  assert.deepEqual(splitFrontMatter('---\r\ntitle: Hi\r\n---\r\nbody'), [{title: 'Hi'}, 'body']);
  assert.deepEqual(splitFrontMatter('no front matter'), [{}, 'no front matter']);
  assert.equal(slugify('Exponential Family of Distributions'), 'exponential-family-of-distributions');
});

test('every page loads and no equation is broken', async () => {
  const pages = await loadPages('/');
  assert.ok(pages.some((p) => p.kind === 'home'));
  for (const page of pages) if (page.kind === 'post') assert.doesNotMatch(page.html, /katex-error/, page.path);
});

test('normal distribution', () => {
  assert.ok(Math.abs(cdf(1.959964) - 0.975) < 1e-6);
  assert.ok(Math.abs(cdf(-1) - 0.158655) < 1e-5);
  const random = seeded(1);
  const s = summary(Array.from({length: 20000}, () => normal(random)));
  assert.ok(Math.abs(s.mean) < 0.03 && Math.abs(s.sd - 1) < 0.03, JSON.stringify(s));
});

test('taking more patients for one outcome leaves fewer for the other', () => {
  const random = seeded(2);
  const share = (first: number, second: number) => {
    const ends = [0, 0, 0];
    for (let i = 0; i < 20000; i++) {
      let end = 0;
      for (let t = 0; t < 1 && !end; t += 0.02) end = fork(first, second, 0.02, random());
      ends[end]++;
    }
    return ends.map((n) => n / 20000);
  };
  const [, first, second] = share(1.1, 0.8);
  // Large-sample truth: h1/(h1+h2) * (1 - exp(-(h1+h2)t))
  assert.ok(Math.abs(first - (1.1 / 1.9) * (1 - Math.exp(-1.9))) < 0.015);
  assert.ok(share(4, 0.8)[2] < second - 0.1);
});

test('every candidate gets one seat, and rank 178 is in the front row', () => {
  const all = seats(75_854, 178), front = all[2];
  assert.equal(all.length, 75_854 * 4);
  assert.ok(all.every(Number.isFinite) && all.at(-1) === 75_854);
  assert.equal(all[177 * 4 + 2], front);
  assert.ok(all[75_853 * 4 + 2] > front);
});

test('95% intervals miss about 5% of the time', () => {
  const random = seeded(3);
  for (const n of [5, 20]) {
    let hits = 0;
    for (let i = 0; i < 8000; i++) {
      const {mid, half} = interval(Array.from({length: n}, () => normal(random)));
      if (Math.abs(mid) <= half) hits++;
    }
    assert.ok(Math.abs(hits / 8000 - 0.95) < 0.012, `n = ${n}: ${hits / 8000}`);
  }
});

test('least-squares line', () => {
  assert.ok(Math.abs(fitLine([[0, 1], [1, 3], [2, 5]]).slope - 2) < 1e-9);
});
