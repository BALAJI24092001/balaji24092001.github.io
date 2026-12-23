import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useRef} from 'react';
import {mountStage} from './stage.ts';
import {seeded} from './stats.ts';

// The 14 labels CheXNet predicts, with roughly where each one tends to show on a frontal X-ray (0 to 1).
const FINDINGS: [name: string, x: number, y: number][] = [
  ['Atelectasis', 0.3, 0.68], ['Cardiomegaly', 0.57, 0.66], ['Effusion', 0.24, 0.8], ['Infiltration', 0.7, 0.5],
  ['Mass', 0.33, 0.36], ['Nodule', 0.72, 0.32], ['Pneumonia', 0.7, 0.68], ['Pneumothorax', 0.27, 0.2],
  ['Consolidation', 0.33, 0.56], ['Edema', 0.44, 0.45], ['Emphysema', 0.7, 0.2], ['Fibrosis', 0.24, 0.46],
  ['Pleural thickening', 0.17, 0.32], ['Hernia', 0.5, 0.82],
];
const COLS = 56, ROWS = 60;

// Brightness of a schematic chest at (x, y), from 0 (air) to 1 (bone).
function chest(x: number, y: number): number {
  const cx = Math.abs(x - 0.5);
  const body = cx < 0.4 + 0.06 * Math.sin(y * 3) && y > 0.1 - 0.12 * (0.45 - cx) ? 1 : 0;
  if (!body) return 0.02;
  const lung = ((cx - 0.21) / 0.155) ** 2 + ((y - 0.5) / (0.36 - cx * 0.18)) ** 2 < 1;
  const heart = ((x - 0.56) / 0.13) ** 2 + ((y - 0.66) / 0.17) ** 2 < 1;
  const spine = cx < 0.045 ? 0.3 + 0.1 * Math.sin(y * 75) : 0;
  const ribPhase = (y + cx * cx * 1.5 - cx * 0.25) * 11;
  const rib = cx > 0.05 && cx < 0.37 && y > 0.14 && y < 0.84 ? Math.max(0, Math.sin(ribPhase * Math.PI)) ** 5 * 0.3 : 0;
  const collar = Math.abs(y - 0.13 - cx * 0.05) < 0.014 && cx > 0.05 ? 0.4 : 0;
  return Math.min(1, (lung ? 0.14 : 0.46) + (heart ? 0.4 : 0) + spine + rib + collar);
}

export function XRay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const random = seeded(14);
    const tissue = Array.from({length: COLS * ROWS}, (_, i) =>
      Math.min(1, Math.max(0, chest(((i % COLS) + 0.5) / COLS, (Math.floor(i / COLS) + 0.5) / ROWS) + (random() - 0.5) * 0.07)));
    const heat = {x: 0.57, y: 0.66};
    const rows = [...list.current!.children] as HTMLElement[];

    const {destroy} = mountStage(canvas, canvas, {
      frame(s) {
        const {ctx, pointer: p} = s, cw = s.w / COLS, ch = s.h / ROWS;
        // Left alone, the hot spot wanders over the lungs.
        const tx = p.inside ? p.x / s.w : s.still ? heat.x : 0.5 + 0.26 * Math.sin(s.time * 0.55);
        const ty = p.inside ? p.y / s.h : s.still ? heat.y : 0.5 + 0.24 * Math.sin(s.time * 0.83);
        const follow = s.still ? 1 : 1 - 0.9 ** s.dt;
        heat.x += (tx - heat.x) * follow;
        heat.y += (ty - heat.y) * follow;

        for (let i = 0; i < tissue.length; i++) {
          const col = i % COLS, row = Math.floor(i / COLS);
          const d2 = (((col + 0.5) / COLS - heat.x) / 0.15) ** 2 + (((row + 0.5) / ROWS - heat.y) / 0.14) ** 2;
          const h = Math.exp(-d2), size = 0.8 + h * 0.24;
          const x = (col + (1 - size) / 2) * cw, y = (row + (1 - size) / 2) * ch;
          ctx.globalAlpha = tissue[i];
          ctx.fillStyle = s.ink;
          ctx.fillRect(x, y, cw * size, ch * size);
          if (h > 0.04 && tissue[i] > 0.05) {
            ctx.globalAlpha = Math.min(0.95, h * 1.1);
            ctx.fillStyle = s.accent;
            ctx.fillRect(x, y, cw * size, ch * size);
          }
        }
        ctx.globalAlpha = 1;
        FINDINGS.forEach(([, fx, fy], i) => {
          const near = Math.exp(-(((fx - heat.x) / 0.17) ** 2 + ((fy - heat.y) / 0.17) ** 2));
          rows[i].style.setProperty('--level', near.toFixed(3));
        });
      },
    });
    return destroy;
  }, []);

  return (
    <VStack gap={3}>
      <VStack className="xray">
        <canvas ref={canvasRef} className="xray-film" role="img"
          aria-label="A pixel drawing of a chest X-ray with a heat spot that follows the cursor." />
        <ul ref={list} className="xray-list" aria-label="The 14 conditions CheXNet predicts">
          {FINDINGS.map(([name]) => <li key={name}>{name}</li>)}
        </ul>
      </VStack>
      <Text type="supporting" color="secondary">Illustration of a likelihood map, not model output.</Text>
    </VStack>
  );
}
