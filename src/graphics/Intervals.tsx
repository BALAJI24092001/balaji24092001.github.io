import {Slider} from '@astryxdesign/core/Slider';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useRef, useState} from 'react';
import {mountStage} from './stage.ts';
import {interval, normal} from './stats.ts';

const PITCH = 11, RANGE = 1.5; // the canvas shows values from -1.5 to 1.5
const experiment = () => Array.from({length: 100}, () => normal());

// Many repeats of one experiment, each with its 95% interval. The cursor moves the claim they are tested against.
export function Intervals() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<(n: number) => void>(null);
  const [n, setN] = useState(20);
  const [score, setScore] = useState({caught: 0, total: 0});

  useEffect(() => {
    let size = 20, line = 0, caught = -1;
    let runs: {data: number[]; goal: {mid: number; half: number}; mid: number; half: number; wait: number}[] = [];
    const measure = (data: number[]) => interval(data.slice(0, size));
    const {stage, destroy} = mountStage(canvas.current!, canvas.current!, {
      resize(s) {
        const count = Math.floor(s.w / PITCH);
        while (runs.length < count) {
          const data = experiment();
          runs.push({data, goal: measure(data), mid: 0, half: 0, wait: runs.length * 0.012});
        }
        runs.length = count;
      },
      frame(s) {
        const {ctx, pointer: p} = s, unit = s.h / (2 * RANGE), y = (v: number) => s.h / 2 - v * unit;
        const claim = p.inside ? (s.h / 2 - p.y) / unit : 0;
        line += (claim - line) * (s.still ? 1 : 1 - 0.8 ** s.dt);
        let hits = 0;
        runs.forEach((r, i) => {
          r.wait -= s.dt / 60;
          const follow = s.still ? 1 : r.wait > 0 ? 0 : 1 - 0.86 ** s.dt;
          r.mid += (r.goal.mid - r.mid) * follow;
          r.half += (r.goal.half - r.half) * follow;
          const hit = Math.abs(line - r.mid) <= r.half, x = i * PITCH + 1;
          if (hit) hits++;
          ctx.fillStyle = hit ? s.soft : s.accent;
          ctx.fillRect(x + 2, y(r.mid + r.half), 5, r.half * 2 * unit);
          ctx.fillStyle = hit ? s.ink : s.accent;
          ctx.fillRect(x, y(r.mid) - 4.5, 9, 9);
        });
        ctx.fillStyle = s.ink;
        ctx.fillRect(0, y(line) - 1, s.w, 2);
        if (hits !== caught) { caught = hits; setScore({caught, total: runs.length}); }
      },
      press(s) { // new data everywhere, spreading out from the click
        runs.forEach((r, i) => {
          r.data = experiment();
          r.goal = measure(r.data);
          r.wait = (Math.abs(i * PITCH - s.pointer.x) / s.w) * 0.6;
        });
      },
    });
    engine.current = (next) => {
      size = next;
      for (const r of runs) r.goal = measure(r.data);
      stage.wake();
    };
    return destroy;
  }, []);

  return (
    <>
      <VStack className="stage">
        <canvas ref={canvas} className="intervals" role="img"
          aria-label={`${score.total} repeated experiments of ${n} people, each drawn with its 95% confidence interval. ${score.caught} contain the line.`} />
      </VStack>
      <VStack gap={3}>
        <Text type="large" as="p" hasTabularNumbers>
          <b>{score.caught} of {score.total}</b> experiments agree with the line. Move it, or click to run them all again.
        </Text>
        <Slider label="People in each experiment" value={n} min={5} max={100} step={5} valueDisplay="text"
          onChange={(next: number) => { setN(next); engine.current?.(next); }} />
      </VStack>
    </>
  );
}
