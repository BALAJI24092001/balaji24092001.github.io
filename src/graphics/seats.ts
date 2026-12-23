// The stadium: a bowl of rounded rectangles in two tiers, filled by rank from the pitch outwards.
const X = 0.62, Y = 0.3, CORNER = 0.32; // half the straight sides, and the innermost corner radius
const ROWS = 60, LOWER = 25, STEP = 0.0155;
const SECTORS = [7, 4, 3, 4, 7, 4, 3, 4]; // seat blocks along each side and corner, with an aisle between them
const CENTRES = [[X, Y], [X, -Y], [-X, -Y], [-X, Y]];

const reach = (row: number) => row * STEP + (row >= LOWER ? 0.06 : 0); // a walkway between the tiers
const height = (row: number) => (row < LOWER ? row * 0.0062 : LOWER * 0.0062 + 0.09 + (row - LOWER) * 0.0094);
const around = (row: number) => 4 * (X + Y) + 2 * Math.PI * (CORNER + reach(row));

// Sides 0, 2, 4, 6 are straight and 1, 3, 5, 7 are corners, clockwise from the far side.
function point(side: number, t: number, r: number): [number, number] {
  const k = side >> 1, corner = side % 2, [ax, ay] = CENTRES[(k + 3) % 4], [bx, by] = CENTRES[k];
  const f = corner ? 1 : t, angle = ((1 - k - corner * t) * Math.PI) / 2;
  return [ax + (bx - ax) * f + Math.cos(angle) * r, ay + (by - ay) * f + Math.sin(angle) * r];
}

// x, y, height and rank for every candidate. `rank` gets the middle of the far side.
export function seats(total: number, rank: number): Float32Array {
  const out = new Float32Array(total * 4);
  const lap = Array.from({length: ROWS}, (_, row) => around(row)).reduce((a, b) => a + b);
  let n = 0;
  for (let row = 0; row < ROWS; row++) {
    const r = CORNER + reach(row), length = around(row);
    const count = row === ROWS - 1 ? total - n : Math.round((total * length) / lap);
    const start = X - ((rank - 0.5) / count) * length;
    for (let i = 0; i < count; i++) {
      let s = (((start + ((i + 0.5) / count) * length) % length) + length) % length, side = 0;
      const long = () => (side % 2 ? (r * Math.PI) / 2 : side % 4 ? 2 * Y : 2 * X);
      while (side < 7 && s > long()) { s -= long(); side++; }
      const place = (s / long()) * SECTORS[side], block = Math.min(SECTORS[side] - 1, Math.floor(place));
      const [x, y] = point(side, (block + 0.06 + 0.88 * (place - block)) / SECTORS[side], r);
      out.set([x, y, height(row), ++n], (n - 1) * 4);
    }
  }
  return out;
}

export const ring = (row: number, inset = 0): [number, number, number][] =>
  Array.from({length: 8 * 12}, (_, i) => [...point(Math.floor(i / 12), (i % 12) / 12, CORNER + reach(row) - inset), height(row)]);
export const TOP = ROWS - 1;
