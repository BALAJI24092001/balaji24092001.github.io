import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {riffle} from '@lucasmarkes/hairline';
import {useState} from 'react';
import type {PostLink} from '../../site/types.ts';
import {Figure} from '../graphics/Figure.tsx';
import {Pop} from '../graphics/Pop.tsx';
import {PostList} from './PostList.tsx';
import {Part, Screen} from './Screen.tsx';

// The card box holds eight cards: the posts first, then the study notes, then blanks.
export function Writing({posts, notes, base}: {posts: PostLink[]; notes: PostLink[]; base: string}) {
  const [card, setCard] = useState(1);
  const picked = [...posts, ...notes][card - 1];
  const open = () => { if (picked) location.href = picked.url; };
  return (
    <Screen id="writing">
      <Part>
        <Pop level={2}>Latest writing.</Pop>
        <PostList posts={posts.slice(0, 3)} />
        <HStack gap={6} wrap="wrap">
          <Link href={`${base}blog/`} type="large">All writing</Link>
          <Link href={`${base}notes/`} type="large">{notes.length} study notes</Link>
        </HStack>
      </Part>
      <Part play>
        <VStack className="card-box" onClick={open} onKeyDown={(event) => { if (event.key === 'Enter') open(); }}>
          <Figure draw={riffle} label="A box of eight cards, one for each post and note. Arrow keys pull a card up, Enter opens it."
            onRead={(text) => { if (Number(text)) setCard(Number(text)); }} />
        </VStack>
        <Text type="large" as="p" aria-live="polite">
          Card {card}: {picked ? <Link href={picked.url} type="large">{picked.title}</Link> : 'blank, not written yet'}
        </Text>
      </Part>
    </Screen>
  );
}
