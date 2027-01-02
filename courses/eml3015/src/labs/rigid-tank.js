import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, arrow, label, line, poly, sceneIn, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { LIQUIDS, rigidSurface, rigidSurfaceByVolume } from '@flux/subjects/mechanics/pressure-fields.js';

/**
 * Accelerating tank: liquid moving as one body under straight acceleration or steady spin.
 * Drag the water surface handle to tilt (ax) or hollow out the vortex (omega).
 */
const LEN = 1;
const RADIUS = 0.3;
const H0 = 0.45;
const HEIGHT = 0.9;

const SCENARIOS = [
  { id: 'rest', name: 'At rest', mode: 'linear', fluid: 'water', ax: 0, az: 0, omega: 0 },
  { id: 'truck', name: 'Truck pulling away, 3 m/s²', mode: 'linear', fluid: 'water', ax: 3, az: 0, omega: 0 },
  { id: 'brake', name: 'Braking hard, 5 m/s²', mode: 'linear', fluid: 'water', ax: -5, az: 0, omega: 0 },
  { id: 'lift', name: 'Pulling away in a rising lift', mode: 'linear', fluid: 'water', ax: 3, az: 3, omega: 0 },
  { id: 'spin', name: 'Spinning at 4 rad/s', mode: 'spin', fluid: 'water', ax: 0, az: 0, omega: 4 },
];

function spec(state) {
  const f = LIQUIDS[state.fluid] || LIQUIDS.water;
  return { mode: state.mode, len: state.mode === 'spin' ? RADIUS : LEN, h0: H0, ax: state.ax, az: state.az, omega: state.omega, rho: f.rho };
}

export default flatLab({
  id: 'rigid-tank',
  exam: 'u2',
  title: 'Accelerating tank',
  hint: 'Drag the gold handle on the water surface to change acceleration or spin speed.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  selects: [
    { key: 'mode', label: 'Motion', options: [['linear', 'Straight line'], ['spin', 'Spin about the axis']] },
    { key: 'fluid', label: 'Liquid', options: Object.values(LIQUIDS).map((f) => [f.id, f.name]) },
  ],
  sliders: [
    { key: 'ax', label: 'forward aₓ (m/s²)', min: -5, max: 5, step: 0.1 },
    { key: 'az', label: 'upward a_z (m/s²)', min: -3, max: 3, step: 0.1 },
    { key: 'omega', label: 'spin ω (rad/s)', min: 0, max: 10, step: 0.1 },
  ],
  tiny: 'Tank 1 m long (linear) or 0.3 m radius (spin). Liquid 0.45 m deep at rest. Drag the surface handle.',
  sweep: (state) => (state.mode === 'spin' ? { key: 'omega', lo: 0, hi: 10 } : { key: 'ax', lo: -5, hi: 5 }),
  compute(state) {
    const p = spec(state);
    const s = rigidSurface(p);
    const v = rigidSurfaceByVolume(p);
    const gap = Math.max(Math.abs(v.inner - s.inner), Math.abs(v.outer - s.outer)) / H0;
    return { ...s, rho: p.rho, len: p.len, mode: state.mode, back: s.inner, front: s.outer, gap, spills: Math.max(s.inner, s.outer) > HEIGHT, dry: Math.min(s.inner, s.outer) < 0, h0: H0 };
  },
  draw(B, state, c, { blind, hold }) {
    const spin = state.mode === 'spin';
    const xHalf = spin ? RADIUS : LEN / 2;
    const S = sceneIn(B, B.free, { x0: -xHalf * 1.38, x1: xHalf * 1.38, y0: -0.14, y1: HEIGHT * 1.2 }, 22);

    // Tank walls
    seg(S, [-xHalf, HEIGHT], [-xHalf, 0], { color: C.text, width: 2.5 });
    seg(S, [-xHalf, 0], [xHalf, 0], { color: C.text, width: 2.5 });
    seg(S, [xHalf, 0], [xHalf, HEIGHT], { color: C.text, width: 2.5 });
    // Rest depth dashed
    seg(S, [-xHalf, H0], [xHalf, H0], { color: alpha(C.muted, 0.5), width: 1, dash: [4, 4] });

    if (!blind) {
      const pts = [];
      const N = 40;
      for (let i = 0; i <= N; i++) {
        const x = -xHalf + (2 * xHalf * i) / N;
        const z = spin ? c.inner + ((c.outer - c.inner) * (x * x)) / (RADIUS * RADIUS) : c.inner + ((c.outer - c.inner) * (x + xHalf)) / LEN;
        pts.push([x, clamp(z, 0, HEIGHT * 1.05)]);
      }
      poly(S, [[-xHalf, 0], ...pts, [xHalf, 0]], { fill: alpha(C.blue, 0.28), stroke: null });
      line(S, pts, { color: C.blue, width: 2.5 });

      const hxVal = spin ? xHalf * 0.92 : -xHalf * 0.92;
      const hzVal = clamp(spin ? c.inner + (c.outer - c.inner) * 0.85 : c.inner + (c.outer - c.inner) * 0.04, 0.05, HEIGHT);
      const hx = S.X(hxVal);
      const hy = S.Y(hzVal);
      drawHandle(S.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px, py) => {
        const zTarget = clamp(S.Y.invert(py), 0.05, HEIGHT);
        if (st.mode === 'spin') {
          const dZ = Math.max(0, (zTarget - H0) * 2);
          st.omega = Math.round(clamp(Math.sqrt((2 * 9.81 * dZ) / (RADIUS * RADIUS)), 0, 10) / 0.1) * 0.1;
        } else {
          const slope = (zTarget - H0) / (LEN / 2);
          st.ax = Math.round(clamp(slope * (9.81 + st.az), -5, 5) / 0.1) * 0.1;
        }
      });

      if (spin) {
        seg(S, [0, 0], [0, HEIGHT * 1.02], { color: alpha(C.gold, 0.5), width: 1, dash: [3, 3] });
        label(S, `ω = ${fig(state.omega)} rad/s`, [0, HEIGHT * 1.06], { color: C.gold });
        label(S, `dip ${fig(c.rise * 100)} cm`, [xHalf * 0.55, H0 + 0.08], { color: C.blue });
      } else {
        label(S, `tilt ${fig(c.angle)}°`, [0, HEIGHT * 1.03], { color: C.gold });
        if (Math.abs(state.ax) > 0.1) {
          arrow(S, [-0.15, -0.08], [state.ax > 0 ? 0.2 : -0.2, -0.08], { color: C.gold, width: 2 });
        }
      }
    } else {
      label(S, spin ? `ω = ${fig(state.omega)} rad/s` : `aₓ = ${fig(state.ax)} m/s²`, [0, H0 + 0.1], { color: alpha(C.text, 0.7) });
    }
  },
  law() {
    return [String.raw`\nabla p = \rho(\mathbf{g} - \mathbf{a})`, String.raw`\tan\theta = \frac{a_x}{g + a_z}, \quad z(r) = z_0 + \frac{\omega^2 r^2}{2g}`];
  },
  liveRows(s, c) {
    return cells([
      ['mode', s.mode],
      ['tilt / rise', s.mode === 'spin' ? `${fig(c.rise * 100)} cm` : `${fig(c.angle)}°`],
      ['back / axis', `${fig(c.inner)} m`],
      ['front / rim', `${fig(c.outer)} m`],
      ['p_max', `${fig(Math.max(c.pInner, c.pOuter) / 1000)} kPa`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Surface tilt', s.mode === 'spin' ? 'paraboloid' : `${fig(c.angle)}°`),
      kv('Back / centre depth', `${fig(c.inner)} m`),
      kv('Front / rim depth', `${fig(c.outer)} m`),
      kv('Bottom pressure (back / centre)', `${fig(c.pInner / 1000)} kPa`),
      kv('Bottom pressure (front / rim)', `${fig(c.pOuter / 1000)} kPa`),
      kv('Spills over 0.9 m wall?', c.spills ? 'yes' : 'no'),
      kv('Symmetry vs volume integral gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: s.mode === 'spin' ? 'Solid-body rotation' : 'Linear acceleration',
      body: s.mode === 'spin'
        ? `Centripetal push raises pressure outward as ½ρω²r², hollowing the free surface into a paraboloid with dip ${fig(c.rise * 100)} cm.`
        : `The surface tilts back at tan θ = aₓ/(g + a_z), giving θ = ${fig(c.angle)}° so higher pressure at the back accelerates the fluid forward.`,
    };
  },
});
