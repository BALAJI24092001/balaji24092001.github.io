import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useRef, useState} from 'react';
import {mountStage, type Stage} from './stage.ts';
import {fork, normal} from './stats.ts';

const ENDS = ['Relapse', 'Still well', 'Another illness'];
const LANES = [0.14, 0.5, 0.86]; // where each stream runs, as a share of the height
const SPEED = 0.0024; // of the way across, per frame
const TAIL = 6; // joints in a patient's trail
const COUNTED = 500; // the shares describe this many recent patients

interface Patient { x: number; pace: number; lane: number; end: number; left: number }

// Patients flow from left to right. Each can leave for either outcome at any moment, and only once,
// so whatever one stream takes, the others lose. The cursor pulls people towards the stream it is near.
export function Outcomes() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [shares, setShares] = useState([48, 17, 35]);

  useEffect(() => {
    const canvas = ref.current!;
    let people: Patient[] = [];
    const recent: number[] = [];
    const arrive = (x: number): Patient => ({x, pace: 0.85 + Math.random() * 0.3, lane: normal(), end: 1, left: 0});

    function step(s: Stage, dt: number) {
      const {pointer: p, w, h} = s, at = p.x / w, pull = p.inside ? 1 - (2 * p.y) / h : 0;
      people.forEach((q, i) => {
        const move = SPEED * q.pace * dt;
        q.x += move;
        if (q.end === 1 && q.x > 0.06) {
          const near = 13 * Math.exp(-(((q.x - at) / 0.13) ** 2));
          const next = fork(1.1 + near * Math.max(0, pull), 0.8 + near * Math.max(0, -pull), move, Math.random());
          if (next) { q.end = next === 1 ? 0 : 2; q.left = q.x; }
        }
        if (q.x > 1) {
          recent.push(q.end);
          if (recent.length > COUNTED) recent.shift();
          people[i] = arrive(0);
        }
      });
    }

    const {destroy} = mountStage(canvas, canvas, {
      resize(s) {
        const count = Math.min(1800, Math.round((s.w * s.h) / 150));
        people = Array.from({length: count}, (_, i) => arrive(i / count));
        for (let i = 0; i < 230; i++) step({...s, pointer: {...s.pointer, inside: false}}, 4); // start with a full river
      },
      frame(s) {
        const {ctx, w, h, pointer: p} = s;
        for (let i = s.still ? 40 : 1; i > 0; i--) step(s, s.dt);
        const trails = LANES.map(() => new Path2D());
        for (const q of people) {
          for (let j = 0; j < TAIL; j++) { // where this patient was a moment ago, up to where they are now
            const past = q.x - (TAIL - 1 - j) * 0.011, t = Math.min(1, Math.max(0, (past - q.left) / 0.24));
            const bend = q.end === 1 ? 0 : t * t * (3 - 2 * t);
            let x = past * w, y = (LANES[1] + (LANES[q.end] - LANES[1]) * bend + q.lane * (0.085 - 0.045 * past)) * h;
            if (p.inside) { // the stream bunches up around the cursor
              const grip = 0.45 * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / 8000);
              x += (p.x - x) * grip;
              y += (p.y - y) * grip;
            }
            if (j) trails[q.end].lineTo(x, y);
            else trails[q.end].moveTo(x, y);
          }
        }
        ctx.lineWidth = 1.5;
        [s.accent, s.ink, s.soft].forEach((colour, i) => { ctx.strokeStyle = colour; ctx.stroke(trails[i]); });
        if (recent.length) {
          const next = ENDS.map((_, end) => Math.round((100 * recent.filter((e) => e === end).length) / recent.length));
          setShares((old) => (old.every((v, i) => v === next[i]) ? old : next));
        }
      },
    });
    return destroy;
  }, []);

  return (
    <>
      <VStack className="outcomes">
        <VStack className="stage">
          <canvas ref={ref} role="img" aria-label="Simulated patients flowing from left to right and splitting into three outcomes." />
        </VStack>
        <VStack className="ends">
          {ENDS.map((name, i) => <Text key={name} type="body" as="p" hasTabularNumbers><b>{shares[i]}%</b>{name}</Text>)}
        </VStack>
      </VStack>
      <VStack gap={2}>
        <Text type="large" as="p" textWrap="pretty">Pull patients up or down. Whatever one outcome takes, the others lose, and an estimate that forgets this comes out wrong.</Text>
        <Text type="supporting" color="secondary">Simulated patients. The numbers follow the last {COUNTED} to reach the end.</Text>
      </VStack>
    </>
  );
}
