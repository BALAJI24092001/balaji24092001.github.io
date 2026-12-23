// The math behind the graphics.
export const pdf = (z: number) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);

// Abramowitz & Stegun 26.2.17, absolute error below 7.5e-8.
export function cdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = pdf(z) * t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - tail : tail;
}

export const normal = (random: () => number = Math.random) =>
  Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

export function seeded(seed: number): () => number { // mulberry32
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function summary(values: readonly number[]): {n: number; mean: number; sd: number} {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / (n || 1);
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  return {n, mean, sd};
}

// Two decimals with a real minus sign.
export const signed = (n: number) => n.toFixed(2).replace('-', '−').replace('−0.00', '0.00');

// 95% confidence interval for a mean. The t quantile uses the Cornish-Fisher series, good from 5 values up.
export function interval(values: readonly number[]): {mid: number; half: number} {
  const {n, mean, sd} = summary(values), z = 1.959964, v = n - 1;
  const t = z + (z ** 3 + z) / (4 * v) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * v * v);
  return {mid: mean, half: (t * sd) / Math.sqrt(n)};
}

// Least-squares line through [x, y] points.
export function fitLine(points: readonly (readonly [number, number])[]): {slope: number; at: (x: number) => number} {
  const mx = summary(points.map((p) => p[0])).mean, my = summary(points.map((p) => p[1])).mean;
  let xy = 0, xx = 0;
  for (const [x, y] of points) { xy += (x - mx) * (y - my); xx += (x - mx) ** 2; }
  const slope = xy / xx;
  return {slope, at: (x) => my + slope * (x - mx)};
}

// One small step for a patient who can leave for either of two outcomes: 0 stays, 1 or 2 is the outcome.
// `first` and `second` are hazards and `luck` is uniform on 0 to 1.
export function fork(first: number, second: number, step: number, luck: number): 0 | 1 | 2 {
  const any = 1 - Math.exp(-(first + second) * step);
  return luck >= any ? 0 : luck < (any * first) / (first + second) ? 1 : 2;
}
