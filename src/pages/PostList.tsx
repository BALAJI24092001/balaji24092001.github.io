import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import type {PostLink} from '../../site/types.ts';

const format = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
export const dateLabel = (iso: string) => format.format(new Date(iso));

export function PostList({posts}: {posts: PostLink[]}) {
  return (
    <List hasDividers density="spacious" edge="flush">
      {posts.map((post) => (
        <ListItem key={post.url} href={post.url} align="start"
          label={<Text type="display-3">{post.title}</Text>}
          description={<Text type="body" color="secondary" maxLines={2} hasTruncateTooltip={false}>{post.summary}</Text>}
          endContent={<Text type="supporting" color="secondary" hasTabularNumbers>{dateLabel(post.date)}, {post.minutes} min</Text>} />
      ))}
    </List>
  );
}
