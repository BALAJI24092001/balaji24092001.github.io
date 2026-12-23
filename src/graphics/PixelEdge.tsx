import {useEffect, useRef} from 'react';
import {mountStage} from './stage.ts';
import {cdf, seeded} from './stats.ts';

// Where two colours meet, the screen above breaks into pixels. Each row keeps a pixel with the probability
// given by a normal CDF, and scrolling shifts the mean, so nothing is left once the new screen is in place.
export function PixelEdge({from}: {from: 'paper' | 'ink' | 'red'}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const CELL = 14, luck = Array.from({length: 2003}, seeded(7));
    const {destroy} = mountStage(canvas, canvas, {
      frame(s) {
        const travel = 1 - canvas.getBoundingClientRect().top / innerHeight;
        if (s.still || travel > 0.88) return;
        const cols = Math.ceil(s.w / CELL), rows = Math.ceil(s.h / CELL);
        const mean = rows * (1.25 - travel * 2.2);
        s.ctx.fillStyle = s.ink;
        for (let j = 0; j < rows; j++) {
          const p = cdf((mean - j - 0.5) / (rows * 0.22));
          for (let i = 0; i < cols; i++) {
            const size = Math.min(1, Math.max(0, (p - luck[(i * 53 + j * 211) % luck.length]) * 5)) * (CELL + 0.5);
            if (size > 1) s.ctx.fillRect(i * CELL + (CELL - size) / 2, j * CELL + (CELL - size) / 2, size, size);
          }
        }
      },
    });
    return destroy;
  }, []);
  return <canvas ref={ref} className={`pixel-edge from-${from}`} aria-hidden="true" />;
}
