import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import type {Page} from '../../site/types.ts';
import {Pop} from '../graphics/Pop.tsx';
import {PostList} from './PostList.tsx';

const INTRO = {
  blog: {title: 'Writing', text: 'Essays on statistics, machine learning and the tools I use every day.'},
  notes: {title: 'Notes', text: 'Study notes on mathematics, probability and databases.'},
};

export function ListPage({page, base}: {page: Extract<Page, {kind: 'list'}>; base: string}) {
  const intro = INTRO[page.section];
  return (
    <VStack as="section" className="wrap page" gap={8}>
      <VStack gap={3}>
        <Pop level={1}>{intro.title}</Pop>
        <Text type="large" color="secondary" weight="normal">{intro.text}</Text>
      </VStack>
      <PostList posts={page.posts} />
      <Text type="supporting"><a className="plain-link" href={`${base}${page.section}/index.xml`}>RSS feed</a></Text>
    </VStack>
  );
}

export function MissingPage({base}: {base: string}) {
  return (
    <VStack as="section" className="wrap page" gap={5} hAlign="start">
      <Pop level={1}>This page is an outlier</Pop>
      <Text type="large" color="secondary" weight="normal">It moved, or it never existed.</Text>
      <Button label="Go to the home page" variant="primary" size="lg" href={base} />
    </VStack>
  );
}
