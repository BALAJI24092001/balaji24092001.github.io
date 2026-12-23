import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useMemo, useState} from 'react';
import type {Profile} from '../../site/types.ts';
import {Caps} from '../graphics/Caps.tsx';
import {Pop} from '../graphics/Pop.tsx';
import {Part, Screen} from './Screen.tsx';

export function Education({education}: Pick<Profile, 'education'>) {
  const [picked, setPicked] = useState(-1);
  const caps = useMemo(() => education.toReversed().map((e) => { // oldest first, so the caps read left to right
    const earned = e.note !== 'Pursuing', year = e.period.split(' — ')[1];
    return {earned, label: earned ? `${e.degree}: earned in ${year}.` : `${e.degree}: not yet, it is due in ${year}.`};
  }), [education]);
  return (
    <Screen id="education">
      <Part>
        <Pop level={2}>One cap earned, one on the way.</Pop>
        <VStack className="degrees">
          {education.map((e) => (
            <VStack key={e.degree} gap={1}>
              <Text type="body" color="secondary" hasTabularNumbers>{e.period.replace(' — ', ' to ')}</Text>
              <h3>{e.degree}</h3>
              <Text type="large" as="p" weight="normal">{e.school}{e.note !== 'Pursuing' && <><br /><b>{e.note}</b></>}</Text>
            </VStack>
          ))}
        </VStack>
      </Part>
      <Part play>
        <Caps caps={caps} onPick={setPicked} />
        <Text type="large" as="p" aria-live="polite">{caps[picked]?.label ?? 'Click a cap to throw it.'}</Text>
      </Part>
    </Screen>
  );
}
