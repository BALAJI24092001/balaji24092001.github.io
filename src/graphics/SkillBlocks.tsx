import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useEffectEvent, useRef} from 'react';
import {mountStage, trace, type Spot} from './stage.ts';

const WIDE = 12, DEEP = 1.75, GAP = 0.2, THICK = 0.95; // one row of blocks per group, all rows equally wide
const SIN = 0.62, COS = 0.785;

interface Props { groups: string[][]; picked: number; onPick: (block: number) => void }

function inside([x, y]: Spot, shape: Spot[]) {
  return shape.every(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
  });
}

// Every skill is a block that drops onto the board. The picked one floats up and its group rises with it.
export function SkillBlocks({groups, picked, onPick}: Props) {
  const ref = useRef<HTMLCanvasElement>(null), chosen = useRef(picked), wake = useRef<() => void>(null);
  const pick = useEffectEvent(onPick);
  useEffect(() => { chosen.current = picked; wake.current?.(); }, [picked]);

  useEffect(() => {
    const canvas = ref.current!;
    const blocks = groups.flatMap((names, row) => names.map((name, i) => { // longer names get wider blocks
      const room = (list: string[]) => list.join('').length + list.length * 4, share = WIDE / room(names), order = row * 3 + i;
      return {name, row, x0: room(names.slice(0, i)) * share + GAP / 2, x1: room(names.slice(0, i + 1)) * share - GAP / 2, y0: row * DEEP + GAP / 2, y1: (row + 1) * DEEP - GAP / 2,
        z: 13 + order * 1.6, v: 0, kick: 0, wait: 0};
    }));
    const deep = groups.length * DEEP;
    let turn = 0.42;
    const {stage, destroy} = mountStage(canvas, canvas, {
      frame(s) {
        const {ctx, pointer: p, w, h} = s, sec = s.dt / 60;
        const size = Math.min(w / 14.6, h / 9.4);
        turn += (0.42 + (p.inside ? (p.x / w - 0.5) * 0.22 : 0) - turn) * (s.still ? 1 : 1 - 0.92 ** s.dt);
        const c = Math.cos(turn), n = Math.sin(turn);
        const at = (x: number, y: number, z: number): Spot => {
          const dx = x - WIDE / 2, dy = y - deep / 2;
          return [w / 2 + (dx * c - dy * n) * size, h * 0.55 + ((dx * n + dy * c) * SIN - z * COS) * size];
        };
        type Block = (typeof blocks)[number];
        const outline = (b: Block, low: number, high: number) => [at(b.x0, b.y0, high), at(b.x1, b.y0, high), at(b.x1, b.y0, low),
          at(b.x1, b.y1, low), at(b.x0, b.y1, low), at(b.x0, b.y1, high)];
        const box = (x0: number, y0: number, x1: number, y1: number, low: number, high: number, colour: string) => {
          const faces: [Spot[], number][] = [
            [[at(x0, y1, low), at(x1, y1, low), at(x1, y1, high), at(x0, y1, high)], 0.2],
            [[at(x1, y0, low), at(x1, y1, low), at(x1, y1, high), at(x1, y0, high)], 0.4],
            [[at(x0, y0, high), at(x1, y0, high), at(x1, y1, high), at(x0, y1, high)], 0],
          ];
          for (const [face, shade] of faces) {
            trace(ctx, face);
            ctx.fillStyle = colour;
            ctx.fill();
            ctx.fillStyle = colour === s.accent ? `rgb(255 255 255 / ${0.3 - shade * 0.6})` : `rgb(0 0 0 / ${shade})`;
            if (shade) ctx.fill();
          }
        };

        if (p.inside) { // the picked block stays picked anywhere along its climb, so it can't flicker
          const spot: Spot = [p.x, p.y], now = blocks[chosen.current];
          const hit = now && inside(spot, outline(now, 0, now.z + THICK)) ? chosen.current : blocks.findLastIndex((b) => inside(spot, outline(b, 0, THICK)));
          if (hit !== chosen.current) pick(chosen.current = hit);
        }

        const lead = blocks[chosen.current];
        for (const b of blocks) {
          const goal = b === lead ? 1.7 : b.row === lead?.row ? 0.45 : 0;
          if (s.still) { b.z = goal; continue; }
          if (b.kick && (b.wait -= sec) < 0) { b.v += b.kick; b.kick = 0; }
          b.v += (goal && b.z < goal + 1 ? 130 * (goal - b.z) - 13 * b.v : -55) * sec;
          b.z += b.v * sec;
          if (b.z < 0) { b.z = 0; b.v = b.v < -2 ? b.v * -0.32 : 0; }
        }

        box(-0.35, -0.35, WIDE + 0.35, deep + 0.35, -0.45, 0, s.soft);
        ctx.fillStyle = 'rgb(0 0 0 / 0.3)';
        for (const b of blocks) {
          if (b.z < 0.02 || b.z > 8) continue;
          const drift = b.z * 0.12;
          trace(ctx, [at(b.x0 + drift, b.y0 + drift, 0), at(b.x1 + drift, b.y0 + drift, 0), at(b.x1 + drift, b.y1 + drift, 0), at(b.x0 + drift, b.y1 + drift, 0)]);
          ctx.fill();
        }
        ctx.font = `600 100px ${getComputedStyle(canvas).fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const b of blocks) { // back row first
          const high = b.z + THICK, lit = b === lead;
          box(b.x0, b.y0, b.x1, b.y1, b.z, high, lit ? s.accent : s.ink);
          const [x, y] = at((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, high);
          const type = Math.min(0.6, ((b.x1 - b.x0 - 0.3) * 100) / ctx.measureText(b.name).width) * size / 100;
          ctx.save();
          ctx.transform(c * type, n * SIN * type, -n * type, c * SIN * type, x, y); // lay the name flat on the block
          ctx.fillStyle = lit ? s.ink : s.accent;
          ctx.fillText(b.name, 0, 4);
          ctx.restore();
        }
      },
      press(s) { // knock the board: a ripple of jumps from the click outwards
        const from = blocks[chosen.current];
        for (const b of blocks) {
          const far = from ? Math.hypot((b.x0 + b.x1 - from.x0 - from.x1) / 2, b.y0 - from.y0) : (b.x0 / s.w) * s.pointer.x;
          b.kick = 15 - far * 0.6;
          b.wait = far * 0.045;
        }
      },
    });
    wake.current = stage.wake;
    return destroy;
  }, [groups]);

  return (
    <VStack className="stage">
      <canvas ref={ref} className="skill-blocks" onPointerLeave={() => onPick(-1)} role="img" aria-label={`A board of blocks, one for each skill: ${groups.flat().join(', ')}.`} />
    </VStack>
  );
}
