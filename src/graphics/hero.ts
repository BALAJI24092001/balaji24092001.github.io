// The hero: a name made of grains, invaders that circle the cursor, and the histogram their pixels fall into.
import {drawInvader, invaderPixels, mountStage, type Stage} from './stage.ts';
import {normal, pdf, seeded, summary} from './stats.ts';

const REACH = 95; // how far the cursor pushes grains
const Z_MAX = 3.6; // the histogram spans this many standard deviations each side
const SHIP_PX = 4;

interface Ship {
  x: number; y: number; angle: number; ring: number; kind: number;
  cooldown: number; flash: number; dead: number;
}
interface Bolt { x: number; y: number; vx: number; vy: number; target: Ship | null }
interface Falling { x: number; y: number; vx: number; vy: number; z: number; age: number }

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const between = (a: number, b: number) => a + Math.random() * (b - a);

interface Parts {
  canvas: HTMLCanvasElement; host: HTMLElement; word: HTMLElement; floor: HTMLElement;
  text: string; font: string;
  onSample: (s: {n: number; mean: number; sd: number}) => void;
}

export function mountHero({canvas, host, word, floor, text, font, onSample}: Parts) {
  let cell = 6, total = 0;
  let homeX = new Float32Array(), homeY = new Float32Array();
  let fromX = new Float32Array(), fromY = new Float32Array(), delay = new Float32Array();
  let x = new Float32Array(), y = new Float32Array(), vx = new Float32Array(), vy = new Float32Array();
  let intro = 0; // seconds since the grains started to fly; -1 once they have landed
  let ready = false, playing = true;

  const random = seeded(178);
  const samples = Array.from({length: 420}, () => normal(random));
  let counts = new Uint32Array(), shown = new Float32Array();
  let binW = 8, base = 0, floorH = 0, changed = true;

  let ships: Ship[] = [], bolts: Bolt[] = [], falling: Falling[] = [];
  let march = 0;

  const within = (el: HTMLElement) => {
    const a = el.getBoundingClientRect(), b = canvas.getBoundingClientRect();
    return {left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height};
  };
  const binOf = (z: number) => Math.min(counts.length - 1, Math.max(0, Math.floor(((z + Z_MAX) / (2 * Z_MAX)) * counts.length)));
  const topOf = (bin: number) => base - Math.round(shown[bin]) * binW;

  function layoutWord(s: Stage) {
    const box = within(word);
    cell = Math.max(2.5, Math.round(box.width / 230));
    const cols = Math.floor(box.width / cell), rows = Math.floor(box.height / cell);
    if (cols < 1 || rows < 1) return; // hidden, or not laid out yet
    const off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    const c = off.getContext('2d', {willReadFrequently: true})!;
    c.font = `800 100px ${font}`;
    const m = c.measureText(text);
    const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = Math.min(cols / inkW, rows / inkH);
    c.setTransform(k, 0, 0, k, m.actualBoundingBoxLeft * k, m.actualBoundingBoxAscent * k);
    c.fillText(text, 0, 0);
    const alpha = c.getImageData(0, 0, cols, rows).data;
    const hx: number[] = [], hy: number[] = [];
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++)
        if (alpha[(j * cols + i) * 4 + 3] > 120) { hx.push(box.left + i * cell); hy.push(box.top + j * cell); }

    total = hx.length;
    homeX = Float32Array.from(hx);
    homeY = Float32Array.from(hy);
    vx = new Float32Array(total);
    vy = new Float32Array(total);
    if (intro < 0 || s.still) {
      intro = -1;
      x = homeX.slice();
      y = homeY.slice();
      return;
    }
    // Start as a bell curve standing on the floor: every grain is a draw from N(0, 1), stacked by bin.
    const bins = Math.floor(s.w / cell), stack = new Uint16Array(bins), r = seeded(24);
    const z = Float32Array.from({length: total}, () => normal(r)).sort();
    fromX = new Float32Array(total);
    fromY = new Float32Array(total);
    delay = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      const bin = Math.min(bins - 1, Math.max(0, Math.floor(bins / 2 + z[i] * bins * 0.13)));
      fromX[i] = bin * cell;
      fromY[i] = base - ++stack[bin] * cell;
      delay[i] = (Math.abs(z[i]) / 3) * 0.35 + r() * 0.3;
    }
    x = fromX.slice();
    y = fromY.slice();
  }

  function layoutFloor(s: Stage) {
    const box = within(floor);
    base = box.top + box.height;
    floorH = box.height;
    binW = s.w < 700 ? 5 : s.w < 1600 ? 8 : 12;
    counts = new Uint32Array(Math.floor(s.w / binW));
    for (const z of samples) counts[binOf(z)]++;
    shown = new Float32Array(counts.length);
  }

  const shipCount = (w: number) => (w < 700 ? 3 : 6);
  function layoutShips(s: Stage) {
    const n = shipCount(s.w);
    ships = Array.from({length: n}, (_, i) => ({
      x: (s.w * (i + 1)) / (n + 1), y: -40 - i * 18, kind: i, ring: i % 2,
      angle: (Math.floor(i / 2) / Math.ceil(n / 2)) * Math.PI * 2 + (i % 2),
      cooldown: 1 + i * 0.4, flash: 0, dead: 0,
    }));
  }

  // Push every grain near a point outwards.
  function blast(bx: number, by: number, radius: number, power: number) {
    for (let i = 0; i < total; i++) {
      const dx = x[i] - bx, dy = y[i] - by, d = Math.hypot(dx, dy);
      if (d > radius) continue;
      const f = (power * (1 - d / radius)) / (d || 1);
      vx[i] += dx * f;
      vy[i] += dy * f;
    }
  }

  function stepGrains(s: Stage) {
    const {pointer: p, dt} = s;
    if (intro >= 0) {
      intro += dt / 60;
      let landed = true;
      for (let i = 0; i < total; i++) {
        const t = Math.min(1, Math.max(0, (intro - 0.45 - delay[i]) / 1.15));
        if (t < 1) landed = false;
        const e = ease(t), arc = Math.sin(Math.PI * t) * 46 * ((i % 7) - 3) * 0.3;
        x[i] = fromX[i] + (homeX[i] - fromX[i]) * e + arc;
        y[i] = fromY[i] + (homeY[i] - fromY[i]) * e;
      }
      if (landed) intro = -1;
      return;
    }
    const damp = 0.86 ** dt, near = REACH * REACH;
    const pushers = playing ? ships.filter((ship) => !ship.dead) : [];
    for (let i = 0; i < total; i++) {
      if (p.inside) {
        const dx = x[i] - p.x, dy = y[i] - p.y, d2 = dx * dx + dy * dy;
        if (d2 < near) {
          const d = Math.sqrt(d2) || 1, f = 1 - d / REACH;
          vx[i] += ((dx / d) * f * f * 3.4 + p.vx * f * 0.05) * dt;
          vy[i] += ((dy / d) * f * f * 3.4 + p.vy * f * 0.05) * dt;
        }
      }
      for (const ship of pushers) { // ships plough through the letters
        const dx = x[i] - ship.x, dy = y[i] - ship.y, d2 = dx * dx + dy * dy;
        if (d2 < 900) {
          const d = Math.sqrt(d2) || 1;
          vx[i] += (dx / d) * (1 - d / 30) * 2.2 * dt;
          vy[i] += (dy / d) * (1 - d / 30) * 2.2 * dt;
        }
      }
      vx[i] = (vx[i] + (homeX[i] - x[i]) * 0.045 * dt) * damp;
      vy[i] = (vy[i] + (homeY[i] - y[i]) * 0.045 * dt) * damp;
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
    }
  }

  function kill(ship: Ship, step: number) {
    ship.dead = 2.4;
    for (const [dx, dy] of invaderPixels(ship.kind, step))
      falling.push({x: ship.x + dx * SHIP_PX, y: ship.y + dy * SHIP_PX, vx: dx * between(0.6, 1.8), vy: dy * between(0.6, 1.8) - 3, z: normal(), age: 0});
    blast(ship.x, ship.y, 110, 9);
  }

  function stepGame(s: Stage) {
    const {dt, w, pointer: p} = s, sec = dt / 60, step = Math.floor(s.time * 2.5);
    const box = within(word);
    march = Math.sin(Math.floor(s.time * 2.5) * 0.16) * w * 0.07;
    ships.forEach((ship, i) => {
      if (ship.dead) {
        ship.dead = Math.max(0, ship.dead - sec);
        if (!ship.dead) { ship.x = between(0, w); ship.y = -30; }
        return;
      }
      let tx: number, ty: number;
      if (p.inside) { // two rings, turning against each other
        ship.angle += (ship.ring ? -0.012 : 0.018) * dt;
        const r = (ship.ring ? 215 : 140) * (w < 700 ? 0.6 : 1);
        tx = p.x + Math.cos(ship.angle) * r;
        ty = p.y + Math.sin(ship.angle) * r * 0.85;
      } else { // march in formation under the name, one step at a time
        tx = w / 2 + (i - (ships.length - 1) / 2) * Math.min(120, w / 5) + march;
        ty = box.top + box.height + 30;
      }
      const follow = 1 - (p.inside ? 0.925 : 0.94) ** dt;
      ship.x += (tx - ship.x) * follow;
      ship.y += (ty - ship.y) * follow;
      ship.flash = Math.max(0, ship.flash - sec);
      if (p.inside && intro < 0 && (ship.cooldown -= sec) < 0) {
        const dx = p.x - ship.x, dy = p.y - ship.y, d = Math.hypot(dx, dy) || 1;
        bolts.push({x: ship.x, y: ship.y, vx: (dx / d) * 7, vy: (dy / d) * 7, target: null});
        ship.cooldown = between(1.6, 2.9);
        ship.flash = 0.09;
      }
    });

    bolts = bolts.filter((b) => {
      if (b.target) { // yours: homes in on its invader
        if (b.target.dead) return false;
        const dx = b.target.x - b.x, dy = b.target.y - b.y, d = Math.hypot(dx, dy) || 1;
        b.vx = (dx / d) * 17;
        b.vy = (dy / d) * 17;
        if (d < 20) { kill(b.target, step); return false; }
      } else if (p.inside && Math.hypot(b.x - p.x, b.y - p.y) < 12) {
        blast(p.x, p.y, 150, 11);
        return false;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return b.x > -20 && b.y > -20 && b.x < w + 20 && b.y < s.h + 20;
    });
  }

  function stepSamples(s: Stage) {
    const {dt} = s;
    falling = falling.filter((f) => {
      const bin = binOf(f.z), tx = (bin + 0.5) * binW;
      f.age += dt / 60;
      f.vy += 0.28 * dt;
      f.vx *= 0.95 ** dt;
      f.x += f.vx * dt + (tx - f.x) * (1 - 0.93 ** (dt * Math.min(1, f.age * 1.4)));
      f.y += f.vy * dt;
      if (f.y < topOf(bin) - binW) return true;
      counts[bin]++;
      samples.push(f.z);
      changed = true;
      return false;
    });

    // Once a column would outgrow the floor, each pixel starts to stand for more than one sample.
    const rows = Math.floor(floorH / binW);
    const peak = Math.max(samples.length * expected(counts.length / 2), ...counts);
    const scale = Math.min(1, rows / peak);
    const settle = s.still ? 1 : 1 - 0.9 ** dt;
    for (let i = 0; i < counts.length; i++) shown[i] += (counts[i] * scale - shown[i]) * settle;
    if (changed) { changed = false; onSample(summary(samples)); }
    return scale;
  }
  const expected = (bin: number) => {
    const width = (2 * Z_MAX) / counts.length;
    return pdf(-Z_MAX + (bin + 0.5) * width) * width;
  };

  function draw(s: Stage, scale: number) {
    const {ctx} = s;
    // Histogram: red inside the middle 95%, ink in the tails, with the curve it should converge to.
    for (let i = 0; i < counts.length; i++) {
      const z = -Z_MAX + ((i + 0.5) * 2 * Z_MAX) / counts.length;
      ctx.fillStyle = Math.abs(z) < 1.96 ? s.accent : s.ink;
      for (let k = Math.round(shown[i]); k > 0; k--) ctx.fillRect(i * binW, base - k * binW, binW - 1, binW - 1);
    }
    ctx.strokeStyle = s.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < counts.length; i++) ctx.lineTo((i + 0.5) * binW, base - samples.length * expected(i) * scale * binW);
    ctx.stroke();

    // Grains at rest are ink; the ones being pushed around run red.
    const size = cell - (cell > 4 ? 1 : 0.5);
    ctx.fillStyle = s.ink;
    const hot: number[] = [];
    for (let i = 0; i < total; i++) {
      if (intro >= 0 ? y[i] > homeY[i] + 60 : Math.abs(x[i] - homeX[i]) + Math.abs(y[i] - homeY[i]) > 9) hot.push(i);
      else ctx.fillRect(x[i], y[i], size, size);
    }
    ctx.fillStyle = s.accent;
    for (const i of hot) ctx.fillRect(x[i], y[i], size, size);
    for (const f of falling) ctx.fillRect(f.x - binW / 2, f.y, binW - 1, binW - 1);
    if (!playing) return;

    const step = Math.floor(s.time * 2.5);
    for (const ship of ships) {
      if (ship.dead) continue;
      ctx.fillStyle = ship.flash ? s.ink : s.accent;
      drawInvader(ctx, ship.kind, step, ship.x, ship.y, SHIP_PX);
    }
    for (const b of bolts) {
      ctx.fillStyle = b.target ? s.ink : s.accent;
      for (let k = 0; k < 4; k++) ctx.fillRect(b.x - b.vx * k * 0.5 - 2, b.y - b.vy * k * 0.5 - 2, 4, 4);
    }
  }

  // Needs both the font and a measured canvas, and either can come first.
  function layout(s: Stage) {
    if (!ready || !s.w) return;
    layoutFloor(s);
    layoutWord(s);
    if (ships.length !== shipCount(s.w)) layoutShips(s);
  }

  const {stage, destroy} = mountStage(canvas, host, {
    resize: layout,
    frame(s) {
      if (!ready) return;
      stepGrains(s);
      if (playing) stepGame(s);
      draw(s, stepSamples(s));
    },
    press(s, event) {
      if (!playing || (event.target as Element).closest('a, button, label, input')) return;
      const alive = ships.filter((ship) => !ship.dead);
      const nearest = alive.sort((a, b) => Math.hypot(a.x - s.pointer.x, a.y - s.pointer.y) - Math.hypot(b.x - s.pointer.x, b.y - s.pointer.y))[0];
      if (nearest) bolts.push({x: s.pointer.x, y: s.pointer.y, vx: 0, vy: 0, target: nearest});
    },
  });

  let gone = false;
  document.fonts.load(`800 100px ${font}`).catch(() => {}).then(() => {
    if (gone) return;
    ready = true;
    layout(stage);
    stage.wake();
  });

  return {
    setPlaying(on: boolean) {
      playing = on;
      bolts = [];
      if (on && ready && stage.w) layoutShips(stage);
      stage.wake();
    },
    destroy() {
      gone = true;
      destroy();
    },
  };
}
