import {Theme} from '@astryxdesign/core/theme';
import {VStack} from '@astryxdesign/core/VStack';
import type {DOMAttributes, ReactNode} from 'react';
import {PixelEdge} from '../graphics/PixelEdge.tsx';
import {grainTheme} from '../theme/grain.js';
import {signalTheme} from '../theme/signal.js';

type Tone = 'paper' | 'ink' | 'red';
interface Props extends Pick<DOMAttributes<HTMLElement>, 'onPointerMove' | 'onPointerDown'> {
  children: ReactNode; id?: string; tone?: Tone;
  after?: Tone; // the colour of the screen above, when it differs: its pixels dissolve as this one scrolls in
  as?: 'section' | 'footer'; layout?: 'duo' | 'flip';
}

// One full-screen stop. On phones each Part of it becomes a stop of its own.
export function Screen({children, id, tone = 'paper', after, as = 'section', layout = 'duo', ...on}: Props) {
  const screen = (
    <VStack as={as} id={id} className={`screen tone-${tone}`} {...on}>
      {after && <PixelEdge from={after} />}
      <VStack className={`wrap ${layout}`}>{children}</VStack>
    </VStack>
  );
  if (tone === 'paper') return screen;
  return <Theme theme={tone === 'red' ? signalTheme : grainTheme} mode={tone === 'red' ? 'light' : 'dark'}>{screen}</Theme>;
}

export const Part = ({children, play = false}: {children: ReactNode; play?: boolean}) => (
  <VStack className={play ? 'part part-play' : 'part rise'}>{children}</VStack>
);
