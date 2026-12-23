import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useRef, useState} from 'react';
import type {Profile} from '../../site/types.ts';
import {mountHero} from './hero.ts';
import {signed} from './stats.ts';

export function Hero({profile, base}: {profile: Profile; base: string}) {
  const host = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const word = useRef<HTMLElement>(null), floor = useRef<HTMLElement>(null);
  const engine = useRef<ReturnType<typeof mountHero>>(null);
  const [playing, setPlaying] = useState(true);
  const [sample, setSample] = useState({n: 420, mean: 0, sd: 1});

  useEffect(() => {
    const mounted = mountHero({
      canvas: canvas.current!, host: host.current!, word: word.current!, floor: floor.current!,
      text: profile.short.toUpperCase(), font: '"Funnel Display Variable"', onSample: setSample,
    });
    engine.current = mounted;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mounted.setPlaying(false);
      setPlaying(false);
    }
    return () => mounted.destroy();
  }, [profile.short]);

  return (
    <VStack ref={host} as="section" className={playing ? 'screen hero is-playing' : 'screen hero'}>
      <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />
      <VStack ref={word} className="hero-word" aria-hidden="true" />
      <VStack className="hero-copy">
        <VStack gap={3}>
          <Heading level={1} type="display-2" textWrap="balance">
            <VisuallyHidden>{profile.name}. </VisuallyHidden>
            {profile.headline}
          </Heading>
          <Text type="body" color="secondary">{profile.role}. Open to research and internships.</Text>
        </VStack>
        <VStack gap={5}>
          <Text type="body" as="p" textWrap="pretty">{profile.intro}</Text>
          <HStack gap={2} wrap="wrap">
            <Button label="See my work" variant="primary" size="lg" href="#work" />
            <Button label="Open my résumé" variant="secondary" size="lg" href={`${base}${profile.resume}`} target="_blank" />
          </HStack>
        </VStack>
      </VStack>
      <VStack ref={floor} className="hero-floor">
        <VStack className="hero-stats" gap={0}>
          <Text type="supporting" hasTabularNumbers>
            {sample.n.toLocaleString('en-IN')} samples, mean {signed(sample.mean)}, SD {sample.sd.toFixed(2)}
          </Text>
          <Text type="supporting" color="secondary">{playing ? 'Click or tap to shoot. Every invader you hit falls into the curve.' : 'Turn the invaders on to play. Every one you hit falls into the curve.'}</Text>
        </VStack>
        <Switch label="Invaders" value={playing} labelPosition="start"
          onChange={(on) => { setPlaying(on); engine.current?.setPlaying(on); }} />
      </VStack>
    </VStack>
  );
}
