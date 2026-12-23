import {Text} from '@astryxdesign/core/Text';
import {useMemo, useState} from 'react';
import type {Profile} from '../../site/types.ts';
import {Pop} from '../graphics/Pop.tsx';
import {SkillBlocks} from '../graphics/SkillBlocks.tsx';
import {Part, Screen} from './Screen.tsx';

// The list and the blocks point at each other: hover a skill in either and it lights up in both.
export function Skills({profile: {skills, projects, experience}}: {profile: Profile}) {
  const [picked, setPicked] = useState(-1); // counts through every skill, group after group
  const groups = useMemo(() => skills.map((s) => s.items), [skills]);
  const name = groups.flat()[picked];
  const used = [...projects.map((p) => ({title: p.title, tags: p.tags})), ...experience.map((j) => ({title: j.company, tags: j.tags}))]
    .filter((work) => work.tags.includes(name)).map((work) => work.title);
  const first = (group: number) => groups.slice(0, group).flat().length;
  return (
    <Screen id="skills" tone="red" after="ink">
      <Part>
        <Pop level={2}>The blocks I build with.</Pop>
        <dl className="skills">
          {skills.map((s, g) => (
            <div key={s.group} className={s.items.includes(name) ? 'is-open' : undefined}>
              <dt>{s.group}</dt>
              <dd>{s.items.map((item, i) => (
                <span key={item} className={item === name ? 'is-lit' : undefined}
                  onPointerEnter={() => setPicked(first(g) + i)} onPointerLeave={() => setPicked(-1)}>{item}</span>
              ))}</dd>
            </div>
          ))}
        </dl>
      </Part>
      <Part play>
        <SkillBlocks groups={groups} picked={picked} onPick={setPicked} />
        <Text type="large" as="p">
          {name ? <><b>{name}</b>{used.length ? `, used in ${used.join(' and ')}.` : '.'}</> : 'Point at a block to lift it. Click to knock the board.'}
        </Text>
      </Part>
    </Screen>
  );
}
