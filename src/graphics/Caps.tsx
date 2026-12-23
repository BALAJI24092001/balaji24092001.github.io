import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useEffectEvent, useRef} from 'react';
import {hull, mountStage, trace, type Spot, type Stage} from './stage.ts';

type Point = [x: number, y: number, z: number];
const SIN = 0.5, COS = 0.866; // looking down at 30 degrees
const FLIGHT = 1.5, HOP = 0.36, CORD = 8; // seconds in the air, the small bounce after it, and joints in a tassel
const circle = (r: number, z: number) => Array.from({length: 28}, (_, i): Point => [r * Math.cos(i * 0.2244), r * Math.sin(i * 0.2244), z]);
const square = (z: number): Point[] => [[-1, -1, z], [1, -1, z], [1, 1, z], [-1, 1, z]];

interface Props { caps: {earned: boolean; label: string}[]; onPick: (cap: number) => void }

// One graduation cap per degree. An earned one can be thrown. One still being studied for is dashed, and says no.
export function Caps({caps, onPick}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pick = useEffectEvent(onPick);
  useEffect(() => {
    const canvas = ref.current!;
    const all = caps.map(({earned}) => ({
      earned, air: earned ? 0 : Infinity, no: 0, lean: 0, tip: 0, axis: 0.6,
      cord: Array.from({length: CORD}, () => ({x: NaN, y: 0, ox: 0, oy: 0})),
    }));
    const layout = (s: Stage) => ({size: Math.min((s.w / caps.length) * 0.3, s.h * 0.2), floor: s.h * 0.7});

    const {destroy} = mountStage(canvas, canvas, {
      frame(s) {
        const {ctx, pointer: p, w, h} = s, {size, floor} = layout(s);
        ctx.lineJoin = 'round';
        all.forEach((cap, i) => {
          const cx = (w * (i + 0.5)) / all.length;
          cap.air = s.still ? Infinity : cap.air + s.dt / 60;
          cap.no *= 0.95 ** s.dt;
          const t = Math.min(1, cap.air / FLIGHT), hop = Math.min(1, Math.max(0, (cap.air - FLIGHT) / HOP));
          const up = 4 * (floor - size * 1.5) * t * (1 - t) + 4 * size * 0.25 * hop * (1 - hop);
          const spin = 2 * Math.PI * t * t * (3 - 2 * t) * 2;
          const ease = s.still ? 1 : 1 - 0.9 ** s.dt;
          cap.lean += ((p.inside ? Math.tanh((p.x - cx) / w) * 0.7 : 0) - cap.lean) * ease;
          cap.tip += ((p.inside ? Math.tanh((p.y - floor) / h) * 0.5 : 0) - cap.tip) * ease;

          // Turn on the spot, lean towards the cursor, then tumble about a flat axis if it is in the air.
          const yaw = Math.PI / 4 + 0.16 + cap.lean * 0.5 + Math.sin(s.time * 26) * cap.no * 0.45;
          const cy = Math.cos(yaw), sy = Math.sin(yaw), ax = Math.cos(cap.axis), ay = Math.sin(cap.axis), cs = Math.cos(spin), sn = Math.sin(spin);
          const turn = ([x, y, z]: Point): Point => {
            const a = x * cy - y * sy, b = x * sy + y * cy;
            const u = a + z * cap.lean * 0.6, v = b - z * cap.tip, k = z - a * cap.lean * 0.6 + b * cap.tip;
            const along = (u * ax + v * ay) * (1 - cs);
            return [u * cs + ay * k * sn + ax * along, v * cs - ax * k * sn + ay * along, k * cs + (ax * v - ay * u) * sn];
          };
          const show = (q: Point): Spot => { const [x, y, z] = turn(q); return [cx + x * size, floor - up - (y * SIN + z * COS) * size]; };
          const seen = turn([0, 0, 1])[2] * SIN - turn([0, 0, 1])[1] * COS > 0; // is the top of the board facing us?

          ctx.fillStyle = s.soft;
          ctx.globalAlpha = 0.35 * (1 - (up / h) * 0.9);
          ctx.beginPath();
          ctx.ellipse(cx, floor + size * 0.62, size * (0.95 - up / h / 2), size * (0.95 - up / h / 2) * 0.34, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          ctx.lineWidth = 2;
          ctx.setLineDash(cap.earned ? [] : [7, 6]);
          const solid = (points: Point[]) => {
            trace(ctx, hull(points.map(show)));
            ctx.fillStyle = cap.earned ? s.ink : getComputedStyle(canvas).backgroundColor;
            ctx.fill();
            ctx.strokeStyle = cap.earned ? s.soft : s.ink;
            ctx.stroke();
          };
          const crown = () => {
            solid([...circle(0.6, -0.04), ...circle(0.66, -0.62)]);
            if (!seen) { trace(ctx, circle(0.6, -0.62).map(show)); ctx.stroke(); }
          };
          const board = () => {
            solid([...square(-0.05), ...square(0.05)]);
            if (seen) { trace(ctx, square(0.05).map(show)); ctx.stroke(); }
          };
          if (seen) { crown(); board(); } else { board(); crown(); }
          ctx.setLineDash([]);

          // The tassel: a cord across the board, then a hanging chain that swings by itself.
          const button = show([0, 0, 0.09]), edge = show([0.1, -1.02, 0.05]), link = size * 0.11;
          cap.cord.forEach((q, j) => {
            if (Number.isNaN(q.x)) Object.assign(q, {x: edge[0], y: edge[1] + j * link, ox: edge[0], oy: edge[1] + j * link});
            const vx = (q.x - q.ox) * 0.97, vy = (q.y - q.oy) * 0.97;
            q.ox = q.x;
            q.oy = q.y;
            q.x += vx;
            q.y += vy + size * 0.006;
          });
          for (let pass = 0; pass < 8; pass++) {
            Object.assign(cap.cord[0], {x: edge[0], y: edge[1]});
            for (let j = 1; j < CORD; j++) {
              const a = cap.cord[j - 1], b = cap.cord[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, fix = (d - link) / d / 2;
              a.x += dx * fix; a.y += dy * fix; b.x -= dx * fix; b.y -= dy * fix;
            }
          }
          Object.assign(cap.cord[0], {x: edge[0], y: edge[1]});
          ctx.strokeStyle = ctx.fillStyle = cap.earned ? s.accent : s.soft;
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(2, size * 0.035);
          ctx.beginPath();
          if (seen) ctx.moveTo(...button);
          for (const q of cap.cord.slice(0, CORD - 2)) ctx.lineTo(q.x, q.y);
          ctx.stroke();
          ctx.lineCap = 'butt';
          ctx.lineWidth = size * 0.14;
          ctx.beginPath();
          for (const q of cap.cord.slice(CORD - 3)) ctx.lineTo(q.x, q.y);
          ctx.stroke();
          if (seen) { ctx.beginPath(); ctx.ellipse(...button, size * 0.09, size * 0.06, 0, 0, Math.PI * 2); ctx.fill(); }
        });
      },
      press(s) {
        const i = Math.min(all.length - 1, Math.max(0, Math.floor((s.pointer.x / s.w) * all.length))), cap = all[i];
        if (!cap.earned) cap.no = 1;
        else if (cap.air > FLIGHT) { cap.air = 0; cap.axis = Math.random() * Math.PI * 2; }
        pick(i);
      },
    });
    return destroy;
  }, [caps]);

  return (
    <VStack className="stage">
      <canvas ref={ref} className="caps" role="img" aria-label={caps.map((c) => c.label).join(' ')} />
    </VStack>
  );
}
