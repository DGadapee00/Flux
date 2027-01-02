/** The Bloch sphere, seen from a little above. x points toward you and left, y right, z up. */
import { C, alpha, shaft, stroke, words } from './kit.js';

const [az, el] = [(35 * Math.PI) / 180, (18 * Math.PI) / 180];
const RIGHT = [-Math.sin(az), Math.cos(az), 0];
const UP = [-Math.sin(el) * Math.cos(az), -Math.sin(el) * Math.sin(az), Math.cos(el)];
const OUT = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A view centered in a box. `at` gives pixels and depth. `back` turns pixels into a direction. */
export function sphereIn(box) {
  const r = Math.min(box.x1 - box.x0, box.y1 - box.y0) / 2 - 20;
  const [cx, cy] = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
  const at = (v, s = 1) => [cx + r * s * dot(v, RIGHT), cy - r * s * dot(v, UP), dot(v, OUT)];
  const back = (x, y, deep = 1) => {
    let [u, v] = [(x - cx) / r, (cy - y) / r];
    const d = Math.hypot(u, v);
    if (d > 1) { u /= d; v /= d; }
    const w = (deep < 0 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - u * u - v * v));
    return [0, 1, 2].map((i) => u * RIGHT[i] + v * UP[i] + w * OUT[i]);
  };
  return { r, cx, cy, at, back };
}
const ring = (f) => Array.from({ length: 97 }, (_, i) => f((i / 96) * 2 * Math.PI));
/** Draws a path on the sphere, faint where it runs behind. */
export function trail(ctx, V, pts, color, width = 2) {
  let run = [];
  let front = null;
  const flush = () => { if (run.length > 1) stroke(ctx, run, front ? color : alpha(color, 0.32), { width }); };
  for (const p of pts) {
    const [x, y, d] = V.at(p);
    const f = d >= 0;
    if (front !== null && f !== front) { run.push([x, y]); flush(); run = []; }
    front = f;
    run.push([x, y]);
  }
  flush();
}
export function ball(ctx, V, { names = ['+', '−'] } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(V.cx, V.cy, V.r, 0, 2 * Math.PI);
  ctx.fillStyle = alpha(C.blue, 0.07);
  ctx.fill();
  ctx.strokeStyle = alpha(C.text, 0.5);
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();
  trail(ctx, V, ring((a) => [Math.cos(a), Math.sin(a), 0]), alpha(C.text, 0.5), 1);
  for (const [v, name] of [[[1, 0, 0], 'x'], [[0, 1, 0], 'y'], [[0, 0, 1], names[0]], [[0, 0, -1], names[1]]]) {
    const [x, y] = V.at(v);
    stroke(ctx, [[V.cx, V.cy], [x, y]], alpha(C.text, 0.3), { width: 1 });
    const [lx, ly] = V.at(v, 1 + 13 / V.r);
    words(ctx, name, lx, ly, { color: C.text });
  }
}
export function pointer(ctx, V, v, color, width = 3, s = 1) { const [x, y] = V.at(v, s); shaft(ctx, V.cx, V.cy, x, y, color, width); return V.at(v, s); }
