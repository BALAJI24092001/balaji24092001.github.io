import {Heading} from '@astryxdesign/core/Heading';
import {useEffect, useRef} from 'react';

interface Props { children: string; level: 1 | 2 | 3; type?: 'display-1' | 'display-2' | 'display-3'; id?: string }

// A heading whose letters bounce in on scroll and squash and hop away from the cursor.
// Only transforms move, so lines never rewrap. Screen readers get the plain sentence.
export function Pop({children, level, type = 'display-1', id}: Props) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const heading = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const letters = [...heading.querySelectorAll<HTMLElement>('.pop-letter')].map((el) => ({el, y: 0, v: 0, x: 0, top: 0}));
    const pointer = {x: 0, y: 0, inside: false};
    let raf = 0;
    heading.classList.add('pop-wait');
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      heading.classList.replace('pop-wait', 'pop-in');
      seen.disconnect();
    }, {threshold: 0.3});
    seen.observe(heading);

    const tick = () => {
      let moving = false;
      for (const l of letters) {
        const d = pointer.inside ? Math.hypot(l.x - pointer.x, (l.top - pointer.y) * 0.8) / 110 : 1;
        const goal = d < 1 ? -16 * (1 - d) ** 1.5 : 0;
        l.v = (l.v + (goal - l.y) * 0.16) * 0.78;
        l.y += l.v;
        if (Math.abs(l.v) + Math.abs(goal - l.y) > 0.05) moving = true;
        const stretch = Math.max(-0.2, Math.min(0.2, -l.v * 0.045 - l.y * 0.004));
        l.el.style.transform = `translateY(${l.y.toFixed(2)}px) scale(${(1 - stretch * 0.6).toFixed(3)}, ${(1 + stretch).toFixed(3)})`;
      }
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { raf ||= requestAnimationFrame(tick); };
    const enter = () => {
      heading.classList.remove('pop-in', 'pop-wait'); // entrance animation would override the springs
      for (const l of letters) {
        const box = l.el.getBoundingClientRect();
        l.x = box.left + box.width / 2 + scrollX;
        l.top = box.top + box.height / 2 + scrollY - l.y;
      }
    };
    const move = (event: PointerEvent) => {
      Object.assign(pointer, {x: event.pageX, y: event.pageY, inside: true});
      start();
    };
    const leave = () => { pointer.inside = false; start(); };
    heading.addEventListener('pointerenter', enter);
    heading.addEventListener('pointermove', move);
    heading.addEventListener('pointerleave', leave);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(raf);
      heading.removeEventListener('pointerenter', enter);
      heading.removeEventListener('pointermove', move);
      heading.removeEventListener('pointerleave', leave);
    };
  }, []);

  let index = 0;
  return (
    <Heading ref={ref} level={level} type={type} id={id} className="pop" textWrap="balance" aria-label={children}>
      {children.split(' ').map((word, w) => (
        <span key={w} aria-hidden="true">
          {w > 0 && ' '}
          <span className="pop-word">
            {[...word].map((letter, l) => (
              <span key={l} className="pop-letter" style={{'--i': index++} as React.CSSProperties}>{letter}</span>
            ))}
          </span>
        </span>
      ))}
    </Heading>
  );
}
