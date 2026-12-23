// Shared canvas plumbing: device-pixel sizing, pointer tracking, and a frame loop that only runs on screen.
// With reduced motion, frames are drawn only when the visitor does something.
export interface Pointer { x: number; y: number; vx: number; vy: number; inside: boolean; down: boolean }

export interface Stage {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  time: number; // seconds
  dt: number; // 1 = one frame at 60 fps
  still: boolean; // reduced motion
  pointer: Pointer;
  ink: string; // from the canvas's CSS: color, caret-color and outline-color
  accent: string;
  soft: string;
  wake: () => void;
}

interface Handlers {
  resize?: (s: Stage) => void;
  frame: (s: Stage) => void;
  press?: (s: Stage, event: PointerEvent) => void;
  release?: (s: Stage) => void;
}

export function mountStage(canvas: HTMLCanvasElement, host: HTMLElement, on: Handlers) {
  const s: Stage = {
    ctx: canvas.getContext('2d')!, w: 0, h: 0, time: 0, dt: 1,
    still: matchMedia('(prefers-reduced-motion: reduce)').matches,
    pointer: {x: 0, y: 0, vx: 0, vy: 0, inside: false, down: false},
    ink: '', accent: '', soft: '', wake,
  };
  let raf = 0, last = 0, visible = false;
  const abort = new AbortController();
  const {signal} = abort;

  function tick(now: number) {
    raf = 0;
    s.dt = last ? Math.min(3, (now - last) / 16.67) : 1;
    last = now;
    s.time += s.dt / 60;
    s.ctx.clearRect(0, 0, s.w, s.h);
    on.frame(s);
    s.pointer.vx *= 0.8;
    s.pointer.vy *= 0.8;
    if (!s.still) wake();
  }
  function wake() {
    if (visible && !raf) raf = requestAnimationFrame(tick);
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    s.w = box.width;
    s.h = box.height;
    canvas.width = Math.round(s.w * dpr);
    canvas.height = Math.round(s.h * dpr);
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(canvas);
    s.ink = css.color;
    s.accent = css.caretColor;
    s.soft = css.outlineColor;
    on.resize?.(s);
    wake();
  }

  function track(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    const p = s.pointer;
    if (p.inside) {
      p.vx += (x - p.x) * 0.5;
      p.vy += (y - p.y) * 0.5;
    }
    p.x = x;
    p.y = y;
    p.inside = true;
    wake();
  }
  const leave = () => {
    s.pointer.inside = false;
    wake();
  };
  const release = () => {
    if (!s.pointer.down) return;
    s.pointer.down = false;
    on.release?.(s);
    wake();
  };

  host.addEventListener('pointermove', track, {signal, passive: true});
  host.addEventListener('pointerdown', (event) => {
    track(event);
    s.pointer.down = true;
    on.press?.(s, event);
  }, {signal});
  host.addEventListener('pointerleave', leave, {signal});
  addEventListener('pointerup', release, {signal});
  addEventListener('pointercancel', () => { release(); leave(); }, {signal});

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    if (!visible) { cancelAnimationFrame(raf); raf = 0; }
    wake();
  });
  sight.observe(canvas);

  return {
    stage: s,
    destroy() {
      abort.abort();
      sizes.disconnect();
      sight.disconnect();
      cancelAnimationFrame(raf);
      visible = false;
    },
  };
}

// The invaders from the first portfolio: 9x6 sprites, two frames each.
const INVADERS = [
  ['..#####..', '.#######.', '##.###.##', '#########', '.#.#.#.#.', '#.......#'],
  ['..#####..', '.#######.', '##.###.##', '#########', '.#.#.#.#.', '.#.....#.'],
  ['...###...', '.#######.', '##.#.#.##', '#########', '..#...#..', '.#.###.#.'],
  ['...###...', '.#######.', '##.#.#.##', '#########', '..#...#..', '#.......#'],
  ['.#.....#.', '..#####..', '.##.#.##.', '#########', '#.#####.#', '...#.#...'],
  ['.#.....#.', '..#####..', '.##.#.##.', '#########', '.#######.', '..#...#..'],
];

export function invaderPixels(kind: number, step: number): [number, number][] {
  return INVADERS[(kind % 3) * 2 + (step % 2)].flatMap((row, y) =>
    [...row].flatMap((c, x): [number, number][] => (c === '#' ? [[x - 4.5, y - 3]] : [])));
}

export function drawInvader(ctx: CanvasRenderingContext2D, kind: number, step: number, x: number, y: number, px: number) {
  const left = Math.round(x), top = Math.round(y);
  for (const [dx, dy] of invaderPixels(kind, step)) ctx.fillRect(left + dx * px, top + dy * px, px, px);
}

export type Spot = [x: number, y: number];

// The outline around a set of points (Andrew's monotone chain).
export function hull(points: Spot[]): Spot[] {
  const sorted = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Spot[]) => {
    const out: Spot[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.toReversed())];
}

export function trace(ctx: CanvasRenderingContext2D, points: Spot[]) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
}
