/** A tank that speeds up or spins, and the slope its liquid takes. A balance of volume checks the surface. */
import { LIQUIDS, rigidSurface, rigidSurfaceByVolume } from '@flux/subjects/mechanics/pressure-fields.js';
import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, INK, alpha, chart, clamp, line, range, rect, scene, shaft, shape } from './pic.js';

const LEN = 1; // tank length for straight motion (m)
const RADIUS = 0.3; // tank radius for a spin (m)
const H0 = 0.45; // rest depth (m)
const HEIGHT = 0.9; // wall height (m)
const { PI, abs, atan2, sign, sqrt } = Math;

function spec(state) {
  const f = LIQUIDS[state.fluid] || LIQUIDS.water;
  return { mode: state.mode, len: state.mode === 'spin' ? RADIUS : LEN, h0: H0, ax: state.ax, az: state.az, omega: state.omega, rho: f.rho };
}

export default defineLab({
  id: 'rigid-tank',
  exam: 'u2',
  title: 'Moving tank',
  hint: 'Drag the liquid’s edge up the wall. Read what motion that takes.',
  gapLimit: 1e-6,
  knobs: [
    { key: 'mode', label: 'Motion', options: [['linear', 'On a truck, 1 m long'], ['spin', 'On a turntable, 0.3 m radius']] },
    { key: 'fluid', label: 'Liquid', options: Object.entries(LIQUIDS).map(([id, f]) => [id, f.name]) },
    { key: 'ax', label: 'Forward acceleration (m/s²)', min: -6, max: 6, step: 0.1, when: (s) => s.mode !== 'spin' },
    { key: 'omega', label: 'Spin (rad/s)', min: 0, max: 10, step: 0.1, when: (s) => s.mode === 'spin' },
    { key: 'az', label: 'Upward acceleration (m/s²)', min: -3, max: 3, step: 0.1 },
  ],
  note: 'The liquid is 0.45 m deep at rest. The walls are 0.9 m tall.',
  scenarios: [
    { id: 'rest', name: 'At rest', fluid: 'water', mode: 'linear', ax: 0, az: 0, omega: 0 },
    { id: 'truck', name: 'Truck pulling away, 3 m/s²', fluid: 'water', mode: 'linear', ax: 3, az: 0, omega: 0 },
    { id: 'brake', name: 'Braking hard, 5 m/s²', fluid: 'water', mode: 'linear', ax: -5, az: 0, omega: 0 },
    { id: 'lift', name: 'Pulling away in a rising lift', fluid: 'water', mode: 'linear', ax: 3, az: 3, omega: 0 },
    { id: 'spin', name: 'Spinning at 4 rad/s', fluid: 'water', mode: 'spin', ax: 0, az: 0, omega: 4 },
  ],
  sweep: (s) => (s.mode === 'spin' ? { key: 'omega', lo: 0, hi: 10 } : { key: 'ax', lo: -6, hi: 6 }),
  compute(state) {
    const p = spec(state);
    const s = rigidSurface(p);
    const v = rigidSurfaceByVolume(p);
    const gap = Math.max(Math.abs(v.inner - s.inner), Math.abs(v.outer - s.outer)) / H0;
    const spills = Math.max(s.inner, s.outer) > HEIGHT;
    const dry = Math.min(s.inner, s.outer) < 0;
    return { ...s, rho: p.rho, len: p.len, mode: state.mode, back: s.inner, front: s.outer, gap, spills, dry, h0: H0 };
  },
  paint(B, s, c) {
    const [a, b] = B.split(0.58, 0.56);
    const spin = c.mode === 'spin';
    const [x0, x1] = spin ? [-RADIUS, RADIUS] : [0, LEN];
    const { ctx } = B;
    const S = scene(B, a, spin ? { x0: -0.42, x1: 0.42, y0: -0.16, y1: 1.02 } : { x0: -0.06, x1: 1.34, y0: -0.2, y1: 1.06 });
    const z = (x) => (B.blind ? H0 : clamp(c.z(spin ? abs(x) : x), 0, HEIGHT));
    const top = range(x0, x1, 60).map((x) => [x, z(x)]);
    if (spin) {
      rect(S, -0.34, -0.09, 0.34, -0.03, INK.metal, INK.wall);
      rect(S, -0.04, -0.16, 0.04, -0.09, INK.metal);
    } else {
      rect(S, -0.04, -0.09, 1.3, -0.03, INK.metal, INK.wall);
      shape(S, [[1.06, -0.03], [1.3, -0.03], [1.3, 0.26], [1.22, 0.48], [1.06, 0.48]], INK.metal, INK.wall);
      shape(S, [[1.15, 0.27], [1.27, 0.27], [1.21, 0.43], [1.15, 0.43]], alpha(C.blue, 0.25));
      for (const x of [0.18, 0.4, 1.16]) {
        ctx.fillStyle = '#26272c';
        ctx.strokeStyle = INK.wall;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(S.X(x), S.Y(-0.11), 0.07 * S.k, 0, 2 * PI);
        ctx.fill();
        ctx.stroke();
      }
    }
    shape(S, [[x0, 0], ...top, [x1, 0]], INK.water);
    if (!B.blind) for (const k of [0.1, 0.2, 0.3, 0.4]) line(S, top.map(([x, h]) => (h - k > 0.005 ? [x, h - k] : null)), { color: alpha(C.blue, 0.5), width: 1, dash: [4, 4] });
    line(S, top, { color: C.blue, width: 2.5 });
    line(S, [[x0, H0], [x1, H0]], { color: INK.ghost, width: 1, dash: [3, 5] });
    line(S, [[x0, HEIGHT], [x0, 0], [x1, 0], [x1, HEIGHT]], { color: C.text, width: 3 });
    const mid = (x0 + x1) / 2;
    if (spin) {
      line(S, [[0, -0.03], [0, 1]], { color: alpha(C.gold, 0.7), width: 1, dash: [6, 4] });
      B.say(S, `${fig(s.omega)} rad/s`, [0, 0.98], { color: C.gold, side: 'r' });
    } else {
      const px = 14 + 9 * abs(s.ax);
      if (abs(s.ax) > 0.05) shaft(ctx, S.X(mid) - (sign(s.ax) * px) / 2, S.Y(0.98), S.X(mid) + (sign(s.ax) * px) / 2, S.Y(0.98), C.gold, 3);
      B.say(S, abs(s.ax) > 0.05 ? `${fig(abs(s.ax))} m/s² ${s.ax > 0 ? 'forward' : 'backward'}` : 'steady', [mid, 0.98], { color: C.gold, side: 'b', d: 7 });
      if (!B.blind) {
        const d = atan2(-(9.81 + s.az), -s.ax);
        const len = B.small ? 30 : 56;
        shaft(ctx, S.X(mid), S.Y(z(mid)), S.X(mid) + len * Math.cos(d), S.Y(z(mid)) - len * Math.sin(d), C.red, 2.5);
        B.text('g − a', S.X(mid) + len * Math.cos(d), S.Y(z(mid)) - len * Math.sin(d), { color: C.red, side: 'r', within: a });
      }
    }
    B.bead(S.X(spin ? x1 : x0), S.Y(z(spin ? x1 : x0)), (x, y, st) => {
      const up = S.y(y) - H0;
      if (spin) st.omega = sqrt((Math.max(up, 0) * 4 * (9.81 + st.az)) / RADIUS ** 2);
      else st.ax = (up * 2 * (9.81 + st.az)) / LEN;
    });

    const p = (x) => Math.max(0, (c.rho * (9.81 + s.az) * c.z(spin ? abs(x) : x)) / 1000);
    const P = chart(B, b, { lo: x0, hi: x1, label: spin ? 'across the tank (m)' : 'back to front (m)', ticks: spin ? [-0.3, 0, 0.3] : [0, 0.5, 1] }, { lo: 0, hi: 12, label: 'pressure on the floor (kPa)' });
    if (B.blind) return;
    line(P, range(x0, x1, 60).map((x) => [x, p(x)]), { color: C.teal, width: 2.5 });
    line(P, [[x0, (c.rho * 9.81 * H0) / 1000], [x1, (c.rho * 9.81 * H0) / 1000]], { color: INK.ghost, width: 1, dash: [4, 4] });
    B.say(P, 'at rest', [x1, (c.rho * 9.81 * H0) / 1000], { color: C.muted, side: 'tl', d: 5, opt: true });
    const e = spin ? x1 : x0;
    B.say(P, `${fig(p(e))} kPa`, [e, p(e)], { color: C.teal, side: spin ? 'tl' : 'tr', bold: true });
  },
  law: () => [String.raw`\nabla p = \rho\,(\mathbf g - \mathbf a)`, String.raw`\tan\theta = \frac{a_x}{g + a_z},\qquad z = \frac{\omega^2 r^2}{2(g + a_z)} + C`],
  liveRows(state, c) {
    const rows = c.mode === 'spin'
      ? [kv('centre level', `${fig(c.inner)} m`), kv('rim level', `${fig(c.outer)} m`), kv('rim rise $\\omega^2R^2/4g_e$', `${fig(c.rise * 100)} cm`)]
      : [kv('tilt $\\theta$', `${fig(c.angle)}°`), kv('level at the back', `${fig(c.back)} m`), kv('level at the front', `${fig(c.front)} m`)];
    return [
      kv('effective gravity $g + a_z$', `${fig(c.ge)} m/s²`),
      ...rows,
      kv(c.mode === 'spin' ? 'floor pressure, centre' : 'floor pressure, back', `${fig(c.pInner / 1000)} kPa`),
      kv(c.mode === 'spin' ? 'floor pressure, rim' : 'floor pressure, front', `${fig(c.pOuter / 1000)} kPa`),
      kv('symmetry against volume balance', `${fig(c.gap * 100)}% of depth`),
    ].join('');
  },
  readout(state, c) {
    if (c.mode === 'spin') {
      return cells([
        ['centre drops', `${fig(c.rise * 100)} cm`],
        ['rim rises', `${fig(c.rise * 100)} cm`],
        ['floor, centre', `${fig(c.pInner / 1000)} kPa`],
        ['floor, rim', `${fig(c.pOuter / 1000)} kPa`],
      ]);
    }
    return cells([
      ['surface tilt', `${fig(c.angle)}°`],
      ['back wall level', `${fig(c.back)} m`],
      ['front wall level', `${fig(c.front)} m`],
      ['floor, back', `${fig(c.pInner / 1000)} kPa`],
    ]);
  },
  coach(state, c) {
    const leavesOut = String.raw`<b>What the model leaves out.</b> The liquid has settled and moves with the tank, so nothing shears. Sloshing while it settles, waves, and surface tension at the walls are not modelled.`;
    let title = 'The surface is square to g − a';
    let body = String.raw`Every isobar, the free surface included, lies square to the effective gravity $\mathbf g - \mathbf a$. Here that tilts the surface by ${fig(c.angle)}°.`;
    if (c.mode === 'spin') {
      title = 'A spinning liquid hollows out';
      body = String.raw`Pressure must rise outward to pull each parcel round the circle, so the surface climbs as $r^2$. The rim rises ${fig(c.rise * 100)} cm and the centre drops the same, because no liquid is added.`;
    } else if (state.ax > 0.05) {
      title = 'It piles at the back';
      body = String.raw`The tank speeds up forward, so the liquid needs a push forward. That push is higher pressure at the back: the surface climbs the back wall to ${fig(c.back)} m and drops at the front to ${fig(c.front)} m.`;
    } else if (state.ax < -0.05) {
      title = 'Braking piles it at the front';
      body = String.raw`Slowing down is acceleration backward, so the liquid needs a push backward: the surface climbs the front wall to ${fig(c.front)} m.`;
    } else if (Math.abs(state.ax) <= 0.05) {
      title = 'Level at rest, and in steady motion';
      body = String.raw`With no forward acceleration the surface is level, at rest or at any steady speed. Vertical acceleration changes the floor pressure, ${fig(c.pInner / 1000)} kPa, but not the level.`;
    }
    if (c.spills) body += ' At this rate the liquid would spill over the wall.';
    if (c.dry) body += ' At this rate the floor would show through.';
    return { title, body: `${body} ${leavesOut}` };
  },
});
