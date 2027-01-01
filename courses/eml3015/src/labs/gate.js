/** Gate: the force of a still liquid on a flat gate, and where it acts. Slices of the gate check the closed form. */
import { LIQUIDS, gateForce, gateForceSlices } from '@flux/subjects/mechanics/pressure-fields.js';
import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, INK, alpha, arrow, chart, dot, line, measure, range, scene, shape, surface } from './pic.js';

const { PI, atan2, cos, hypot, sin } = Math;

export default defineLab({
  id: 'gate',
  exam: 'u2',
  title: 'Gate',
  hint: 'Drag the top of the gate up or down. Drag its foot to tilt it.',
  gapLimit: 1e-6,
  knobs: [
    { key: 'fluid', label: 'Liquid', options: Object.entries(LIQUIDS).map(([id, f]) => [id, f.name]) },
    { key: 'd', label: 'Depth of the top edge (m)', min: 0, max: 10, step: 0.1 },
    { key: 'L', label: 'Length of the gate (m)', min: 0.5, max: 5, step: 0.1 },
    { key: 'theta', label: 'Angle from level (°)', min: 20, max: 90, step: 1 },
    { key: 'b', label: 'Width (m)', min: 0.5, max: 5, step: 0.1 },
  ],
  scenarios: [
    { id: 'surface', name: 'Vertical gate at the surface', fluid: 'water', d: 0, L: 2, b: 1, theta: 90 },
    { id: 'deep', name: 'The same gate 8 m down', fluid: 'water', d: 8, L: 2, b: 1, theta: 90 },
    { id: 'sloped', name: 'Sloped gate, 45°', fluid: 'water', d: 1, L: 2, b: 1, theta: 45 },
    { id: 'lock', name: 'Seawater lock gate', fluid: 'seawater', d: 0, L: 4, b: 3, theta: 90 },
  ],
  sweep: () => ({ key: 'd', lo: 0, hi: 10 }),
  compute(state) {
    const f = LIQUIDS[state.fluid] || LIQUIDS.water;
    const spec = { rho: f.rho, d: state.d, L: state.L, b: state.b, theta: state.theta };
    const g = gateForce(spec);
    const n = gateForceSlices(spec);
    const gap = Math.max(Math.abs(n.F - g.F) / g.F, Math.abs(n.ycp - g.ycp) / state.L, Math.abs(n.hold - g.hold) / g.hold);
    const pTop = f.rho * 9.81 * state.d;
    const pBot = f.rho * 9.81 * (state.d + state.L * g.s);
    return { fluid: f, rho: f.rho, ...g, pTop, pBot, depthC: g.hc, depthCp: g.hcp, Fnum: n.F, gap };
  },
  paint(B, s, c) {
    const [a, b] = B.split(0.58, 0.6);
    const th = (s.theta * PI) / 180;
    const T = [0, -s.d];
    const F = [s.L * cos(th), -s.d - s.L * sin(th)];
    // The view is as deep as the gate needs, in steps, so it holds still during a drag.
    const deep = [3.2, 5.5, 8.5, 12, 15.5].find((v) => v >= s.d + s.L * 1.02) ?? 15.5;
    const wide = deep * 1.15;
    const S = scene(B, a, { x0: -0.42 * deep, x1: wide - 0.42 * deep, y0: -deep * 1.06, y1: deep * 0.1 });
    const right = S.x(a.x1 - 4);
    const floor = S.y(a.y1 - 4);
    shape(S, [[0, 0], T, F, [F[0], floor], [right, floor], [right, 0]], INK.water);
    shape(S, [T, F, [F[0], floor], [S.x(a.x0 + 4), floor], [S.x(a.x0 + 4), deep * 0.08], [0, deep * 0.08]], INK.earth);
    shape(S, [T, F, [F[0] - deep * 0.4, F[1]], [-deep * 0.4, T[1]]], '#17181c');
    surface(S, 0, right, 0, { mark: right * 0.75 });
    line(S, [T, F], { color: C.gold, width: 6 });
    const into = atan2(-cos(th), -sin(th));
    const long = B.small ? 46 : 84;
    const along = (y) => [(y - c.yTop) * cos(th), T[1] - (y - c.yTop) * sin(th)];
    measure(S, [right * 0.93, 0], [right * 0.93, T[1]], s.d > deep * 0.08 ? `${fig(s.d)} m` : '', { side: 'l' });
    B.say(S, `${fig(s.L)} m long`, [F[0] / 2, (T[1] + F[1]) / 2], { color: C.gold, side: 'l', d: 12 });
    if (!B.blind) {
      for (const u of range(0, 1, 9)) {
        const p = s.d + u * s.L * sin(th);
        arrow(S, [u * F[0], T[1] + u * (F[1] - T[1])], into, (long * p) / (s.d + s.L * sin(th)), alpha(C.teal, 0.8), { width: 1.5, into: true });
      }
      const end = arrow(S, along(c.ycp), into, long * 1.15, C.red, { width: 3.5, into: true });
      dot(S, along(c.yc), { color: C.text });
      B.text(`${fig(c.F / 1000)} kN`, end[2], end[3], { color: C.red, side: 'r', bold: true, within: a });
      B.say(S, 'centroid', along(c.yc), { color: C.text, side: 'l', d: 10, opt: true });
    }
    B.bead(S.X(0), S.Y(T[1]), (x, y, st) => { st.d = -S.y(y); });
    B.bead(S.X(F[0]), S.Y(F[1]), (x, y, st) => {
      const [dx, dy] = [S.x(x), -S.y(y) - st.d];
      st.theta = (atan2(Math.max(dy, 0.01), Math.max(dx, 0)) * 180) / PI;
      st.L = hypot(dx, dy);
    });

    const at = (d) => gateForce({ rho: c.rho, d, L: s.L, b: s.b, theta: s.theta }).offset * 100;
    const P = chart(B, b, { lo: 0, hi: 10, label: 'depth of the top edge (m)' }, { lo: 0, hi: (s.L * 100) / 6 * 1.15, label: 'force below centroid (cm)' });
    if (B.blind) return;
    line(P, range(0, 10, 80).map((d) => [d, at(d)]), { color: C.red, width: 2.5 });
    dot(P, [s.d, c.offset * 100]);
    B.say(P, `${fig(c.offset * 100)} cm`, [s.d, c.offset * 100], { color: C.pink, side: 'tr', bold: true });
  },
  law: () => [String.raw`F = \rho g\,h_c A`, String.raw`y_{cp} = y_c + \frac{I_{xc}}{y_c A},\quad I_{xc} = \frac{bL^3}{12}`],
  liveRows(state, c) {
    return [
      kv('density $\\rho$', `${fig(c.rho)} kg/m³`),
      kv('area $A = bL$', `${fig(c.A)} m²`),
      kv('pressure at the top edge', `${fig(c.pTop / 1000)} kPa`),
      kv('pressure at the bottom edge', `${fig(c.pBot / 1000)} kPa`),
      kv('centroid depth $h_c$', `${fig(c.hc)} m`),
      kv('$F$ acts below the centroid by', `${fig(c.offset * 100)} cm`),
      kv('closed form against slices', `${fig(c.gap * 100)}%`),
    ].join('');
  },
  readout(state, c) {
    return cells([
      ['force $F$', `${fig(c.F / 1000)} kN`],
      ['centroid depth', `${fig(c.hc)} m`],
      ['$F$ acts at depth', `${fig(c.hcp)} m`],
      ['force to hold it', `${fig(c.hold / 1000)} kN`],
    ]);
  },
  coach(state, c) {
    const leavesOut = String.raw`<b>What the model leaves out.</b> The liquid is still and its density uniform. The gate's own weight, the hinge's friction and the seals are not counted, and the air pushes equally on both faces.`;
    let title = 'The force acts below the centroid';
    let body = String.raw`The pressure grows with depth, so the lower half of the gate carries more of the load. The resultant ${fig(c.F / 1000)} kN acts ${fig(c.offset * 100)} cm below the centroid, measured along the gate.`;
    if (state.d === 0 && state.theta === 90) {
      title = 'Two thirds of the way down';
      body = String.raw`With its top edge at the surface, the pressure on the gate rises from zero in a triangle, and the force acts two thirds of the way down: at ${fig(c.hcp)} m, where the centroid is at ${fig(c.hc)} m.`;
    } else if (c.offset < 0.02 * state.L) {
      title = 'Deep down the pressure is nearly even';
      body = String.raw`At this depth the pressure changes little from the top edge (${fig(c.pTop / 1000)} kPa) to the bottom (${fig(c.pBot / 1000)} kPa), so the force acts only ${fig(c.offset * 100)} cm below the centroid.`;
    } else if (state.theta < 80) {
      title = 'A sloped gate sees less depth';
      body = String.raw`Laid back at ${fig(state.theta)}°, the same length of gate spans less depth. Its centroid is at ${fig(c.hc)} m, and the force is ${fig(c.F / 1000)} kN.`;
    }
    return { title, body: `${body} ${leavesOut}` };
  },
});
