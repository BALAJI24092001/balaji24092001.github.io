import {Slider} from '@astryxdesign/core/Slider';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useRef, useState} from 'react';
import {mountStage} from './stage.ts';
import {fitLine, normal, seeded, signed, summary} from './stats.ts';

// Simulated patients in three severity groups. Every extra dose truly helps by 5 points,
// but sicker patients get higher doses and recover less, so the raw trend points down.
const random = seeded(40);
const GROUPS = ['Mild', 'Moderate', 'Severe'].map((name, g) => {
  const usual = 2.2 + g * 2.6;
  const people = Array.from({length: 44}, (): [number, number] => {
    const dose = usual + normal(random) * 0.85;
    return [dose, 80 - g * 23 + 5 * (dose - usual) + normal(random) * 4];
  });
  return {name, people, x: summary(people.map((p) => p[0])).mean, y: summary(people.map((p) => p[1])).mean};
});
const X = summary(GROUPS.map((g) => g.x)).mean, Y = summary(GROUPS.map((g) => g.y)).mean;
// Adjusting slides each group onto the overall average. The slope left at 1 is the effect within groups.
const adjusted = (t: number) => GROUPS.map((g) => g.people.map(([x, y]): [number, number] => [x - (g.x - X) * t, y - (g.y - Y) * t]));
const effect = (t: number) => fitLine(adjusted(t).flat()).slope;

export function Confounder() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<(t: number) => void>(null);
  const [adjust, setAdjust] = useState(0);

  useEffect(() => {
    let goal = 0, shown = 0;
    const {stage, destroy} = mountStage(canvas.current!, canvas.current!, {
      frame(s) {
        const {ctx, pointer: p} = s;
        if (p.inside) { // scrub across: raw on the left, adjusted on the right
          const next = Math.round(Math.min(1, Math.max(0, (p.x / s.w - 0.12) / 0.76)) * 20) / 20;
          if (next !== goal) setAdjust(goal = next);
        }
        shown += (goal - shown) * (s.still ? 1 : 1 - 0.88 ** s.dt);
        const px = (x: number) => 30 + (x / 10.2) * (s.w - 40), py = (y: number) => s.h - 34 - ((y - 14) / 88) * (s.h - 50);
        ctx.fillStyle = s.soft;
        ctx.fillRect(28, 0, 2, s.h - 30);
        ctx.fillRect(28, s.h - 32, s.w - 28, 2);
        ctx.font = `500 15px ${getComputedStyle(canvas.current!).fontFamily}`;
        const groups = adjusted(shown);
        groups.forEach((people, g) => {
          ctx.fillStyle = [s.soft, s.ink, s.accent][g];
          for (const [x, y] of people) ctx.fillRect(px(x) - 4.5, py(y) - 4.5, 9, 9);
        });
        const line = fitLine(groups.flat()), reach = 4.1 - shown * 1.6;
        ctx.strokeStyle = s.ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(px(X - reach), py(line.at(X - reach)));
        ctx.lineTo(px(X + reach), py(line.at(X + reach)));
        ctx.stroke();
        ctx.fillStyle = s.ink;
        ctx.globalAlpha = Math.max(0, 1 - shown * 3); // the names only make sense while the groups are apart
        GROUPS.forEach((g, i) => {
          ctx.textAlign = i === 2 ? 'right' : 'left';
          ctx.fillText(g.name, i === 2 ? s.w - 6 : px(g.x) + 14, py(g.y) - s.h * 0.14);
        });
        ctx.globalAlpha = 1;
        ctx.textAlign = 'right';
        ctx.fillText('Dose', s.w - 4, s.h - 10);
        ctx.textAlign = 'left';
        ctx.fillText('Recovery', 38, 14);
      },
    });
    engine.current = (t) => { goal = t; stage.wake(); };
    return destroy;
  }, []);

  const slope = effect(adjust);
  return (
    <>
      <VStack className="stage">
        <canvas ref={canvas} className="confounder" role="img"
          aria-label={`Simulated patients: recovery against dose. The trend is ${signed(slope)} points per dose with ${Math.round(adjust * 100)}% adjustment for severity.`} />
      </VStack>
      <VStack gap={3}>
        <Text type="large" as="p" hasTabularNumbers>
          Each extra dose seems to {slope < 0 ? 'cost' : 'add'} <b>{Math.abs(slope).toFixed(1)} points</b> of recovery.
        </Text>
        <Slider label="Compare patients of equal severity" value={Math.round(adjust * 100)} min={0} max={100} step={5}
          valueDisplay="text" formatValue={(v) => `${v}%`}
          onChange={(v: number) => { setAdjust(v / 100); engine.current?.(v / 100); }} />
        <Text type="supporting" color="secondary">Simulated data, 132 patients. Move across the chart to slide the groups together.</Text>
      </VStack>
    </>
  );
}
