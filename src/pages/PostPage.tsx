import 'katex/dist/katex.min.css';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Outline} from '@astryxdesign/core/Outline';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import type {Page} from '../../site/types.ts';
import {dateLabel} from './PostList.tsx';

export function PostPage({page, base}: {page: Extract<Page, {kind: 'post'}>; base: string}) {
  const {post, toc, newer, older} = page;
  return (
    <VStack as="article" className="wrap page">
      <VStack className="progress" aria-hidden="true" />
      <VStack gap={3} className="post-head">
        <Link href={`${base}${page.section}/`}>{page.section === 'blog' ? 'All writing' : 'All notes'}</Link>
        <Heading level={1} type="display-1" textWrap="balance">{post.title}</Heading>
        <Text type="body" color="secondary">{dateLabel(post.date)}, {post.minutes} min read</Text>
      </VStack>
      <VStack className={toc.length ? 'post-body has-toc' : 'post-body'}>
        <div id="article" className="prose" dangerouslySetInnerHTML={{__html: page.html}} />
        {toc.length > 0 && <Outline items={toc} label="On this page" density="compact" offset={88} className="post-toc" />}
      </VStack>
      {(newer || older) && (
        <HStack as="nav" aria-label="More posts" className="post-nav" gap={6} justify="between" wrap="wrap">
          {newer && <Link href={newer.url} type="large">Newer: {newer.title}</Link>}
          {older && <Link href={older.url} type="large">Older: {older.title}</Link>}
        </HStack>
      )}
    </VStack>
  );
}
