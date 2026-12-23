import {useEffect, useRef, type RefObject} from 'react';
import {hull, mountStage, trace, type Spot} from './stage.ts';
import {seeded} from './stats.ts';

const random = seeded(24);
const DUST = Array.from({length: 90}, () => ({along: random(), across: random() * 2 - 1, pace: 0.1 + random() * 0.25, size: 2 + random() * 4, glint: random() * 6}));

// Click anywhere on the screen and the dish throws light at the cursor. Hold to keep it on and move it around.
export function Beam({dish}: {dish: RefObject<HTMLElement | null>}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    let power = 0, travel = 0, on = 0; // brightness, how far the light has got, and seconds it still stays on
    let rings: number[] = [];
    // The dish's red rim, as points on this canvas. It is read again every frame because the dish turns.
    const rim = (): Spot[] => {
      const path = dish.current?.querySelector<SVGPathElement>('path.hi'), m = path?.getScreenCTM();
      if (!path || !m) return [];
      const box = canvas.getBoundingClientRect(), n = (path.getAttribute('d') ?? '').match(/-?[\d.]+/g)?.map(Number) ?? [];
      return Array.from({length: n.length / 2}, (_, i) => [n[i * 2] * m.a + m.e - box.left, n[i * 2 + 1] * m.d + m.f - box.top]);
    };
    const {destroy} = mountStage(canvas, canvas.closest<HTMLElement>('.screen')!, {
      frame(s) {
        const {ctx, pointer: p} = s, sec = s.dt / 60;
        on = p.down ? Math.max(on, 0.1) : on - sec;
        power = s.still ? Number(p.down) : on > 0 ? Math.min(1, power + sec * 9) : power * 0.9 ** s.dt;
        if (power < 0.01) { travel = 0; rings = []; return; }
        travel = s.still ? 1 : Math.min(1, travel + sec * 5);
        const lip = rim();
        if (!lip.length) return;
        const cx = lip.reduce((a, q) => a + q[0], 0) / lip.length, cy = lip.reduce((a, q) => a + q[1], 0) / lip.length;
        const x = cx + (p.x - cx) * travel, y = cy + (p.y - cy) * travel, wide = Math.min(90, s.w * 0.12);

        // Only the blurred shadow of each shape is drawn. The shape itself is off to the side, so no edge shows.
        const dpr = canvas.width / s.w, aside = s.w * 3;
        ctx.fillStyle = ctx.shadowColor = s.ink;
        ctx.shadowOffsetX = aside * dpr;
        for (const [k, light, blur] of [[0.95, 0.2, 36], [0.6, 0.22, 44], [0.28, 0.22, 36]]) { // wide and dim, then narrow and bright
          const spot = Array.from({length: 24}, (_, i): Spot => [x - aside + Math.cos(i * 0.262) * wide * k, y + Math.sin(i * 0.262) * wide * k]);
          ctx.globalAlpha = light * power;
          ctx.shadowBlur = blur * dpr;
          trace(ctx, hull([...lip.map(([a, b]): Spot => [cx - aside + (a - cx) * k, cy + (b - cy) * k]), ...spot]));
          ctx.fill();
          trace(ctx, spot); // and once more where it lands
          ctx.fill();
        }
        ctx.shadowBlur = ctx.shadowOffsetX = 0;

        const length = Math.hypot(x - cx, y - cy) || 1, nx = -(y - cy) / length, ny = (x - cx) / length;
        DUST.forEach((d, i) => { // dust drifting down the beam
          d.along = (d.along + d.pace * sec) % 1;
          const side = d.across * wide * 0.85;
          ctx.globalAlpha = power * (0.35 + 0.65 * Math.abs(Math.sin(s.time * 3 + d.glint)));
          ctx.fillStyle = i % 6 ? s.ink : s.accent;
          ctx.fillRect(cx + (x - cx) * d.along + nx * side, cy + (y - cy) * d.along + ny * side, d.size, d.size);
        });

        rings = rings.map((r) => r + sec * 1.6).filter((r) => r < 1);
        ctx.strokeStyle = s.accent;
        ctx.lineWidth = 3;
        if (travel === 1) for (const r of rings.filter((r) => r > 0)) { // it lands
          ctx.globalAlpha = (1 - r) * power;
          ctx.beginPath();
          ctx.arc(p.x, p.y, wide * (0.3 + r * 1.4), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      },
      press() { on = 0.7; travel = 0; rings = [0, -0.25]; },
    });
    return destroy;
  }, [dish]);
  return <canvas ref={ref} className="beam" aria-hidden="true" />;
}
