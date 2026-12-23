import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useRef} from 'react';
import {ring, seats, TOP} from './seats.ts';
import {mountStage, trace, type Spot} from './stage.ts';

const FAR = 5.2, SIN = 0.66, COS = 0.751; // camera distance, and its height above the pitch as an angle

// The same camera as place() below. The crowd stands up under the cursor and in a wave that travels round.
const VERTEX = `
attribute vec4 seat;
uniform vec4 view, hand;
uniform vec2 scale;
varying vec4 tint;
vec3 place(vec3 p) {
  float c = cos(view.w), s = sin(view.w), x = p.x * c - p.y * s, y = p.x * s + p.y * c;
  float zoom = view.z / (${FAR} + y * ${COS} - p.z * ${SIN});
  return vec3(view.x * 0.5 + x * zoom, view.y * 0.56 - (p.z * ${COS} + y * ${SIN}) * zoom, zoom);
}
void main() {
  float luck = fract(sin(seat.w * 12.9898) * 43758.5453);
  vec2 off = (place(seat.xyz).xy - hand.xy) / (view.x * 0.085);
  float wave = pow(max(0.0, cos(atan(seat.y * 1.3, seat.x) + hand.w * 0.8)), 60.0);
  float up = max(hand.z * exp(-dot(off, off)), wave * scale.y);
  float flash = step(0.9996, fract(luck + hand.w * 0.0033)) * scale.y;
  vec3 at = place(seat.xyz + vec3(0.0, 0.0, up * (0.05 + 0.05 * luck)));
  gl_Position = vec4(at.x / view.x * 2.0 - 1.0, 1.0 - at.y / view.y * 2.0, 0.0, 1.0);
  gl_PointSize = max(1.0, at.z * 0.0105 * (1.0 + up * 0.7) + flash * 5.0) * scale.x;
  float ahead = step(seat.w, RANK - 0.5);
  float light = max(max(mix(0.16, 0.56, luck * luck) + up * 0.55, ahead), flash);
  tint = vec4(vec3(0.9, 0.93, 1.0) * min(1.0, light), 1.0);
}`;
const FRAGMENT = `
precision mediump float;
varying vec4 tint;
void main() { gl_FragColor = tint * smoothstep(0.5, 0.36, distance(gl_PointCoord, vec2(0.5))); }`;

// Draws the crowd on its own canvas with WebGL, because 75,000 moving seats are too many for a 2D one.
function crowd(all: Float32Array, rank: number) {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl');
  if (!gl) return null; // the pitch, the stands' outline and the red seat still show
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX.replace('RANK', rank.toFixed(1))], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
  const seat = gl.getAttribLocation(program, 'seat');
  gl.enableVertexAttribArray(seat);
  gl.vertexAttribPointer(seat, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const [view, hand, scale] = ['view', 'hand', 'scale'].map((name) => gl.getUniformLocation(program, name));
  return {
    canvas,
    draw(v: number[], h: number[], dpr: number, moving: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4fv(view, v);
      gl.uniform4fv(hand, h);
      gl.uniform2f(scale, dpr, moving);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, all.length / 4);
    },
    free: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

// One seat per candidate, best rank nearest the pitch. Drag to walk around it.
export function Stadium({rank, total}: {rank: number; total: number}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, all = seats(total, rank), people = crowd(all, rank);
    const mine = all.subarray((rank - 1) * 4, rank * 4);
    const pitch = ring(0, 0.05), tiers = [ring(0), ring(TOP)];
    let yaw = 0.35, spin = 0, held = 0, attention = 0;
    const {destroy} = mountStage(canvas, canvas, {
      resize() {
        if (people) { people.canvas.width = canvas.width; people.canvas.height = canvas.height; }
      },
      frame(s) {
        const {ctx, pointer: p, w, h} = s, zoom = Math.min(w / 4.45, h / 2.3) * FAR;
        spin = p.down ? (p.x - held) * 0.004 : spin * 0.94 ** s.dt;
        held = p.x;
        yaw += spin + (p.inside || s.still ? 0 : 0.0011 * s.dt);
        attention += ((p.inside ? 1 : 0) - attention) * (s.still ? 1 : 1 - 0.88 ** s.dt);
        const place = (x: number, y: number, z: number): Spot => {
          const c = Math.cos(yaw), n = Math.sin(yaw), dx = x * c - y * n, dy = x * n + y * c;
          const k = zoom / (FAR + dy * COS - z * SIN);
          return [w / 2 + dx * k, h * 0.56 - (z * COS + dy * SIN) * k];
        };
        const line = (points: [number, number, number][]) => { trace(ctx, points.map((q) => place(...q))); ctx.stroke(); };

        ctx.strokeStyle = s.soft;
        ctx.lineWidth = 1.5;
        line(pitch);
        line([[0, 0.57, 0], [0, -0.57, 0]]);
        line(Array.from({length: 40}, (_, i) => [0.16 * Math.cos(i * 0.157), 0.16 * Math.sin(i * 0.157), 0]));
        for (const side of [-1, 1]) line([[side * 0.89, 0.2, 0], [side * 0.68, 0.2, 0], [side * 0.68, -0.2, 0], [side * 0.89, -0.2, 0]]);
        tiers.forEach(line);
        if (people) {
          people.draw([w, h, zoom, yaw], [p.x, p.y, attention, s.time], canvas.width / w, s.still ? 0 : 1);
          ctx.drawImage(people.canvas, 0, 0, w, h);
        }

        const [x, y] = place(mine[0], mine[1], mine[2]), pole = h * 0.2;
        const pulse = s.still ? 0 : (s.time * 0.7) % 1;
        ctx.strokeStyle = ctx.fillStyle = s.accent;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 1 - pulse;
        ctx.beginPath();
        ctx.ellipse(x, y, 6 + pulse * 30, (6 + pulse * 30) * SIN, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - 1, y - pole, 2, pole);
        ctx.font = `600 18px ${getComputedStyle(canvas).fontFamily}`;
        const label = `Rank ${rank}`, wide = ctx.measureText(label).width + 20;
        ctx.fillRect(x - 1, y - pole - 30, wide, 30);
        ctx.fillStyle = s.ink;
        ctx.fillText(label, x + 9, y - pole - 9);
      },
    });
    return () => { destroy(); people?.free(); };
  }, [rank, total]);

  return (
    <VStack className="stage">
      <canvas ref={ref} className="stadium" role="img"
        aria-label={`A stadium with ${total.toLocaleString('en-IN')} seats, one per candidate, filled by rank from the pitch outwards. Rank ${rank} is in the front row, marked in red.`} />
    </VStack>
  );
}
