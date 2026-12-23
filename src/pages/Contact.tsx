import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {dish} from '@lucasmarkes/hairline';
import {useEffect, useRef, useState, type PointerEvent as ReactPointerEvent} from 'react';
import type {Profile} from '../../site/types.ts';
import {Beam} from '../graphics/Beam.tsx';
import {Figure} from '../graphics/Figure.tsx';
import {Pop} from '../graphics/Pop.tsx';
import {Part, Screen} from './Screen.tsx';

const clock = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'});

export function Contact({profile, base}: {profile: Profile; base: string}) {
  const [time, setTime] = useState(''); // empty on the server, so the first render matches
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const tick = () => setTime(clock.format(new Date()));
    tick();
    const timer = setInterval(tick, 15000);
    return () => clearInterval(timer);
  }, []);

  // The dish listens on its own box, so pass on the pointer from the rest of the screen.
  const box = useRef<HTMLElement>(null);
  const aim = (event: ReactPointerEvent) => {
    if (!box.current?.contains(event.target as Node)) box.current?.dispatchEvent(new PointerEvent('pointermove', event.nativeEvent));
  };

  return (
    <Screen as="footer" id="contact" tone="ink" after="paper" onPointerMove={aim} onPointerDown={aim}>
      <Part>
        <Pop level={2}>Let’s build something worth trusting.</Pop>
        <VStack gap={4} hAlign="start">
          <a className="mail" href={`mailto:${profile.email}`}>{profile.email}</a>
          <Button label={copied ? 'Email copied' : 'Copy email'} variant="secondary" size="lg"
            clickAction={async () => { await navigator.clipboard.writeText(profile.email); setCopied(true); }} />
        </VStack>
        <VStack gap={3} className="foot">
          <HStack gap={5} wrap="wrap">
            {profile.social.map((s) => <Link key={s.name} href={s.url} target="_blank" rel="noopener" color="primary">{s.name}</Link>)}
            <Link href={`${base}blog/index.xml`} color="primary">RSS</Link>
          </HStack>
          <Text type="body" color="secondary" hasTabularNumbers>
            {profile.location}{time && `, where it is ${time}`}
          </Text>
        </VStack>
      </Part>
      <Part play>
        <Figure ref={box} draw={dish} intensity={1} label="A satellite dish that turns to follow the pointer." />
        <Text type="large" as="p">Click anywhere and the dish lights it up. Hold to keep the light on.</Text>
      </Part>
      <Beam dish={box} />
    </Screen>
  );
}
