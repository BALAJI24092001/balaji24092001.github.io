import {IconButton} from '@astryxdesign/core/IconButton';
import {VStack} from '@astryxdesign/core/VStack';
import {useCallback, useEffect, useRef, useState} from 'react';

// Every full-screen stop on the page. CSS decides: whole screens on a desktop, their parts on a phone.
const stops = () => [...document.querySelectorAll<HTMLElement>('.screen, .part')]
  .filter((el) => getComputedStyle(el).scrollSnapAlign !== 'none');
const nearest = (all: HTMLElement[]) => {
  const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const gap = all.map((el) => Math.abs(el.getBoundingClientRect().top - line));
  return gap.indexOf(Math.min(...gap));
};

const Arrow = ({down = false}: {down?: boolean}) => (
  <svg viewBox="0 0 9 9" width="18" height="18" fill="currentColor" aria-hidden="true" transform={down ? 'scale(1 -1)' : undefined}>
    <path d="M4 1h1v1h1v1h1v1h1v1H6v3H3V5H1V4h1V3h1V2h1z" />
  </svg>
);

// The up and down boxes. The greyed-out one keeps keyboard focus, so stepping to the end never loses your place.
export function Steps() {
  const [at, setAt] = useState({first: true, last: false});
  const goal = useRef<number | null>(null); // where a click is still scrolling to, so quick clicks add up

  const go = useCallback((by: 1 | -1) => {
    const all = stops(), next = (goal.current ?? nearest(all)) + by;
    if (!all[next]) return;
    goal.current = next;
    all[next].scrollIntoView();
  }, []);

  useEffect(() => {
    let raf = 0;
    const look = () => {
      raf = 0;
      const all = stops(), i = goal.current ?? nearest(all);
      setAt((was) => (was.first === (i === 0) && was.last === (i === all.length - 1) ? was : {first: i === 0, last: i === all.length - 1}));
    };
    const soon = () => { raf ||= requestAnimationFrame(look); };
    const rest = () => { goal.current = null; soon(); };
    look();
    addEventListener('scroll', soon, {passive: true});
    addEventListener('resize', soon);
    addEventListener('scrollend', rest);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', soon);
      removeEventListener('resize', soon);
      removeEventListener('scrollend', rest);
    };
  }, []);

  // Browsers undo a single wheel notch when a page snaps, so one notch, or one trackpad swipe, moves one stop.
  useEffect(() => {
    let last = 0, size = 0, busy = 0;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || !event.deltaY || (event.target as Element).closest('dialog, [role="dialog"]')) return;
      if (getComputedStyle(document.documentElement).scrollSnapType === 'none') return;
      const all = stops(), here = all[nearest(all)];
      if (here.offsetHeight > innerHeight) return; // taller than the window: let it scroll
      event.preventDefault();
      const now = event.timeStamp, force = Math.abs(event.deltaY) * (event.deltaMode ? 40 : 1);
      const fresh = now - last > 120 || force >= 100 || force > size * 1.5; // a swipe's fading tail is not a new move
      last = now;
      size = force;
      if (!fresh || now < busy) return;
      busy = now + 650;
      go(event.deltaY > 0 ? 1 : -1);
    };
    addEventListener('wheel', wheel, {passive: false});
    return () => removeEventListener('wheel', wheel);
  }, [go]);

  return (
    <VStack as="nav" className="steps" aria-label="Sections">
      <IconButton label="Previous section" icon={<Arrow />} size="lg" aria-disabled={at.first || undefined} onClick={() => go(-1)} />
      <IconButton label="Next section" icon={<Arrow down />} size="lg" aria-disabled={at.last || undefined} onClick={() => go(1)} />
    </VStack>
  );
}
