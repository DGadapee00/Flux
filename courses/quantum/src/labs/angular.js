/** A state that turns. Its total and one component are sharp. Its direction is not. */
import { nearAxis, theta, turnByIntegral } from '@flux/subjects/physics/qm-three.js';
import { begin } from './diagram.js';
import { C, alpha, bead, clamp, cut, f3, grips, halves, makeLab, pc, shaft, stroke, tight, words } from './kit.js';
import { ball, sphereIn, trail } from './sphere.js';

const grip = grips();
const R = Math.PI / 180;
const SLIDERS = [
  { key: 'l', label: 'Total turning ℓ', min: 0, max: 4, step: 1 },
  { key: 'm', label: 'Turning about z, m', min: -4, max: 4, step: 1 },
  { key: 'cone', label: 'Half-angle of the cones, degrees', min: 5, max: 90, step: 1 },
];
const long = (l) => Math.sqrt(l * (l + 1));
const signed = (m) => (m > 0 ? `+${m}` : m < 0 ? `−${-m}` : '0');
export default makeLab({
  id: 'angular', exam: 'u5', title: 'How an electron turns',
  hint: 'Drag the tip of the arrow to another line. Drag the yellow rings to open the cones.',
  sliders: SLIDERS,
  tidy: (s) => { s.l = clamp(Math.round(s.l), 0, 4); s.m = clamp(Math.round(s.m), -s.l, s.l); },
  scenarios: [
    { id: 'base', name: 'ℓ = 1, m = 0', l: 1, m: 0, cone: 45 },
    { id: 'belt', name: 'ℓ = 1, m = 1', l: 1, m: 1, cone: 45 },
    { id: 'two', name: 'ℓ = 2, m = 1', l: 2, m: 1, cone: 30 },
    { id: 'four', name: 'ℓ = 4, m = 4', l: 4, m: 4, cone: 60 },
    { id: 'none', name: 'ℓ = 0', l: 0, m: 0, cone: 60 },
  ],
  compute(s) {
    const m = clamp(s.m, -s.l, s.l);
    return { L: long(s.l), L2: s.l * (s.l + 1), m, count: 2 * s.l + 1, tilt: s.l ? Math.acos(m / long(s.l)) / R : null, P: nearAxis(s.l, m, s.cone * R), side: Math.sqrt((s.l * (s.l + 1) - m * m) / 2), gap: 0 };
  },
  verify(s, c) {
    const t = turnByIntegral(s.l, c.m);
    const f = theta(s.l, c.m);
    let P = 0;
    for (let i = 0; i < 20000; i++) { const a = ((i + 0.5) / 20000) * s.cone * R; P += f(a) ** 2 * Math.sin(a) * ((s.cone * R) / 20000); }
    return Math.max(Math.abs(t.norm - 1), Math.abs(t.L2 - c.L2) / Math.max(1, c.L2), Math.abs(4 * Math.PI * P - c.P));
  },
  grip,
  predictions: [
    { id: 'angular-belt', scenario: 'base', ask: 'The cones reach 45° from the axis. Now give the electron m = 1 in place of m = 0. What happens to the chance of finding it inside the cones?', apply(s) { s.m = 1; }, watch: [{ id: 'P', label: 'The chance', get: (c) => c.P }], mode: 'dir', expect: { P: 'smaller' }, why: 'With m = 0 the density goes as cos²θ, most at the poles. With m = 1 it goes as sin²θ, and the electron keeps near the equator.' },
    { id: 'angular-long', scenario: 'base', ask: 'Raise ℓ from 1 to 3. By what factor does the length of the angular momentum grow?', apply(s) { s.l = 3; }, watch: [{ id: 'L', label: 'The length', get: (c) => c.L }], mode: 'factor', factors: [2, 2.45, 3, 6], expect: { L: 2.45 }, why: 'The length is √(ℓ(ℓ+1)) ħ. That is √12 against √2, a factor √6 = 2.45.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.52);
    const V = sphereIn(cut(left, 6, small ? 8 : 22, 6, small ? 6 : 10));
    if (!blind) {
      const f = theta(s.l, s.m);
      let top = 0;
      for (let i = 0; i <= 180; i++) top = Math.max(top, f(i * R) ** 2);
      const q = 4;
      ctx.save();
      ctx.beginPath(); ctx.arc(V.cx, V.cy, V.r, 0, 2 * Math.PI); ctx.clip();
      for (let x = -q * Math.ceil(V.r / q); x < V.r; x += q) for (let y = -q * Math.ceil(V.r / q); y < V.r; y += q) {
        const d = V.back(V.cx + x + q / 2, V.cy + y + q / 2);
        ctx.fillStyle = alpha(C.teal, 0.05 + 0.8 * (f(Math.acos(clamp(d[2], -1, 1))) ** 2 / top));
        ctx.fillRect(Math.round(V.cx + x), Math.round(V.cy + y), q, q);
      }
      ctx.restore();
    }
    ball(ctx, V, { names: ['z', ''] });
    const t = s.cone * R;
    for (const way of [1, -1]) trail(ctx, V, Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * 2 * Math.PI; return [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), way * Math.cos(t)]; }), C.yellow, 2);
    const g = (35 + 38) * R;
    const [bx, by] = V.at([Math.sin(t) * Math.cos(g), Math.sin(t) * Math.sin(g), Math.cos(t)]);
    bead(ctx, bx, by);
    const open = { x: bx, y: by, r: 34, move: (st, x, y) => { const v = V.back(x, y); st.cone = Math.round(clamp(Math.acos(clamp(Math.abs(v[2]), 0, 1)) / R, 5, 90)); } };
    grip.put(open);
    if (blind) return;
    const Q = cut(right, small ? 26 : 50, small ? 12 : 20, small ? 20 : 40, small ? 24 : 34);
    const k = Math.min((Q.y1 - Q.y0) / 9.2, (Q.x1 - Q.x0) / 5.6);
    const [ox, oy] = [(Q.x0 + Q.x1) / 2 - 2.1 * k, (Q.y0 + Q.y1) / 2];
    shaft(ctx, ox, oy + 4.5 * k, ox, oy - 4.6 * k, alpha(C.text, 0.6), 1.3);
    words(ctx, small ? 'Lz, ħ' : 'Lz, in ħ', ox + 8, oy - 4.5 * k - 8, { align: 'left', color: C.text });
    for (let m = -s.l; m <= s.l; m++) {
      stroke(ctx, [[ox, oy - m * k], [ox + Math.sqrt(Math.max(0, c.L2 - m * m)) * k, oy - m * k]], alpha(C.text, 0.35), { width: 1, dash: [3, 3] });
      words(ctx, signed(m), ox - 6, oy - m * k, { align: 'right', color: m === s.m ? C.yellow : C.muted });
    }
    if (s.l) {
      stroke(ctx, Array.from({ length: 61 }, (_, i) => { const a = (i / 60) * Math.PI; return [ox + c.L * k * Math.sin(a), oy - c.L * k * Math.cos(a)]; }), alpha(C.blue, 0.5), { width: 1.4 });
      const tip = [ox + Math.sqrt(c.L2 - s.m * s.m) * k, oy - s.m * k];
      shaft(ctx, ox, oy, ...tip, C.blue, 3);
      bead(ctx, ...tip, 6);
      grip.list.push({ x: tip[0], y: tip[1], r: 60, move: (st, x, y) => {
        const far = Math.hypot(x - ox, y - oy) / k;
        let best = 1;
        for (let l = 1; l <= 4; l++) if (Math.abs(long(l) - far) < Math.abs(long(best) - far)) best = l;
        st.l = best; st.m = clamp(Math.round((oy - y) / k), -best, best);
      } });
    } else words(ctx, 'no turning', ox + 14, oy, { align: 'left', color: C.blue });
    if (!small) words(ctx, 'The arrow is the angular momentum, not the electron', (right.x0 + right.x1) / 2, right.y1 - 12, { color: C.muted });
  },
  law: () => [String.raw`\hat L^2Y=\ell(\ell+1)\hbar^2\,Y,\quad \hat L_zY=m\hbar\,Y`, String.raw`m=-\ell,\dots,\ell`],
  live: (s, c) => [['Length of L', `${f3(c.L)} ħ`], ['Along z', `${signed(s.m)} ħ`], ['Values m can take', String(c.count)], ['Angle from z', c.tilt === null ? 'none' : `${f3(c.tilt)}°`], ['Chance inside the cones', pc(c.P)]],
  coach(s) {
    if (s.l === 0) return { title: 'No turning at all', body: 'The density is the same in every direction. A planet with no angular momentum would fall in. An electron spreads out round the nucleus and stays.' };
    if (s.l === s.m) return { title: 'As upright as it gets', body: 'Even at m = ℓ the arrow leans. If it lay along z, both sideways parts would be zero and sharp, and the rules of Unit 4 do not allow that.' };
    return { title: 'A cone, not an arrow', body: 'The length and the z part are sharp. The two sideways parts are not. Any direction on the cone fits, and the electron has none of them in particular.' };
  },
});
