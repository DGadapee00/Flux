/** The disc from inside. The learner drags a gas cloud round the map and sees the speed a radio telescope reads. */
import { along, sightline } from '@flux/subjects/physics/galaxy-disc.js';
import { R0, V0 } from '@flux/subjects/physics/galaxy-units.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, disc, fits, graph, halves, inside, middle, path, ring, shaft, slim, spiral, words } from './sky.js';

const WIDE = 17;
const way = (v) => (Math.abs(v) < 0.5 ? 'neither way' : v > 0 ? 'away from us' : 'toward us');

export default makeLab({
  id: 'sightline', exam: 'u3', title: 'Listening along the disc',
  hint: 'Drag the gas cloud anywhere in the disc. The dashed line is where your radio dish points.',
  sliders: [
    { key: 'l', label: 'Direction from the center (degrees)', min: -180, max: 180, step: 1 },
    { key: 'd', label: 'Distance from us (kpc)', min: 0.2, max: 20, step: 0.1 },
  ],
  scenarios: [
    { id: 'near', name: 'A cloud inside our orbit', l: 30, d: 4 },
    { id: 'tangent', name: 'Where the line comes nearest the center', l: 30, d: 7.1 },
    { id: 'mirror', name: 'The other side of the center', l: -30, d: 4 },
    { id: 'outer', name: 'A cloud outside our orbit', l: 120, d: 6 },
    { id: 'center', name: 'Straight at the center', l: 0, d: 5 },
  ],
  tiny: 'Here every part of the disc goes round at 230 km/s on a circle. The Sun is 8.2 kpc out.',
  compute: sightline,
  gapLimit: 1e-9,
  predictions: [
    { id: 'sight-mirror', scenario: 'near', ask: 'This cloud moves away from us. Point the dish as far to the other side of the center, at the same distance. Does that cloud move away too?', apply(s) { s.l = -s.l; }, watch: [{ id: 'v', label: 'it moves away', get: (c) => c.v > 0 }], mode: 'bool', expect: { v: false }, why: 'The disc turns one way. On one side the inner clouds pull ahead of us and away. On the other they come up from behind, so they close in.' },
    { id: 'sight-twin', scenario: 'near', ask: 'Push the cloud straight back along the line, to where it is once more the same distance from the center. What happens to the speed the dish reads?', apply(s) { s.d = 2 * R0 * Math.cos(s.l * Math.PI / 180) - s.d; }, watch: [{ id: 'v', label: 'speed along the line', get: (c) => c.v }], expect: { v: 'same' }, why: 'The speed depends on the distance from the center and the direction. Two places on the line share both. One reading, two possible distances.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.54, 0.58);
    const mid = middle(left);
    const k = fits(left, 12) / WIDE;
    const sun = [mid[0], mid[1] + R0 * k];
    const at = (d) => { const a = s.l * Math.PI / 180; return [sun[0] + d * k * Math.sin(a), sun[1] - d * k * Math.cos(a)]; };
    inside(ctx, left, () => {
      spiral(ctx, ...mid, 15 * k, { way: -1, fade: 0.8 });
      ring(ctx, ...mid, R0 * k, alpha(C.text, 0.35), [3, 5], 1.2);
      disc(ctx, ...sun, 5, [255, 226, 130]);
      words(ctx, 'Sun', sun[0], sun[1] + 17, { edge: '#121316', within: left });
      if (blind || !slim(left)) words(ctx, 'center', mid[0], mid[1] - 14, { color: C.muted, edge: '#121316', within: left });
      if (blind) { shaft(ctx, sun[0] + 8, sun[1], sun[0] + 46, sun[1], alpha(C.green, 0.9)); return; }
      path(ctx, [sun, at(40)], alpha(C.yellow, 0.6), 1.5, [6, 5]);
      if (c.tangent && Math.abs(s.l) > 4) ring(ctx, ...at(c.tangent), 4, C.text, [], 1.5);
      if (c.other) ring(ctx, ...at(c.other), 7, alpha(C.yellow, 0.8), [3, 3], 1.5);
      const p = at(s.d);
      const q = 34 / V0;
      shaft(ctx, sun[0], sun[1], sun[0] + 34, sun[1], alpha(C.green, 0.9), 2);
      shaft(ctx, ...p, p[0] + c.its[0] * q, p[1] - c.its[1] * q, C.green, 2);
      const u = [Math.sin(s.l * Math.PI / 180), -Math.cos(s.l * Math.PI / 180)];
      const len = clamp(c.v * 0.3, -60, 60);
      shaft(ctx, ...p, p[0] + u[0] * len, p[1] + u[1] * len, c.v > 0 ? C.red : C.blue, 3);
      bead(ctx, ...p);
      words(ctx, `${amount(Math.abs(c.v)) === '0' ? 0 : Math.round(Math.abs(c.v))} km/s ${c.v > 0.5 ? 'away' : c.v < -0.5 ? 'closer' : ''}`.trim(), p[0], p[1] + (p[1] > mid[1] + R0 * k - 30 && p[1] < sun[1] + 40 ? -24 : 24), { bold: true, color: C.yellow, edge: '#121316', within: left });
    });
    if (blind) return [];
    const ds = Array.from({ length: 200 }, (_, i) => 0.05 + i * 0.1);
    const vs = ds.map((d) => along(s.l, d));
    const P = graph(B, right, { lo: 0, hi: 20 }, { lo: -260, hi: 260 }, { xLabel: slim(right) ? 'kpc from us' : 'distance from us, kpc', yLabel: slim(right) ? 'km/s' : 'speed away, km/s', xFmt: (v) => (v % 5 ? '' : String(v)), yFmt: (v) => (v % 100 ? '' : String(v).replace('-', '−')), pad: slim(right) ? { left: 38 } : {} });
    line(P, [[0, 0], [20, 0]], { color: alpha(C.text, 0.5), width: 1.2 });
    line(P, ds.map((d, i) => [d, vs[i]]), { color: C.text, width: 2.6 });
    line(P, [[0, c.v], [20, c.v]], { color: alpha(C.yellow, 0.6), width: 1.4, dash: [5, 5] });
    if (c.other) ring(ctx, P.X(c.other), P.Y(c.v), 6, C.yellow, [3, 3], 1.5);
    dot(P, s.d, c.v, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    return [
      { id: 'dot', x: P.X(s.d), y: P.Y(c.v), r: 30, move(st, x) { st.d = clamp(20 * (x - P.box.x0) / (P.box.x1 - P.box.x0), 0.2, 20); } },
      { id: 'cloud', x: at(s.d)[0], y: at(s.d)[1], r: 36, move(st, x, y) { const [a, b] = [x - sun[0], sun[1] - y]; if (Math.hypot(a, b) < 4) return; st.l = clamp(Math.round(Math.atan2(a, b) * 180 / Math.PI), -180, 180); st.d = clamp(Math.hypot(a, b) / k, 0.2, 20); } },
    ];
  },
  law: () => [String.raw`v = V\left(\frac{R_0}{R}-1\right)\sin\ell`, String.raw`R^2 = R_0^2+d^2-2R_0d\cos\ell`],
  liveRows: (s, c) => kv('Speed along the line', `${amount(Math.abs(c.v) < 0.005 ? 0 : Math.abs(c.v))} km/s, ${way(c.v)}`) + kv('Cloud to center', `${amount(c.R)} kpc`) + kv('The line arrives at', `${c.freq.toFixed(3)} MHz`) + (c.top ? kv('Most extreme speed on this line', `${amount(Math.abs(c.top))} km/s`) : '') + (c.other ? kv('Same speed also at', `${amount(c.other)} kpc`) : ''),
  readout: (s, c) => cells([['Direction', `${s.l}°`.replace('-', '−')], ['To the center', `${amount(c.R)} kpc`], ['Speed', `${Math.round(Math.abs(c.v))} km/s`], ['Line at', `${c.freq.toFixed(2)} MHz`]]),
  coach(s, c) {
    if (Math.abs(s.l) < 2 || Math.abs(s.l) > 178) return { title: 'Everything moves sideways', body: 'Toward the center, every cloud goes across your line of sight. The dish reads zero at any distance. This is the one direction the radio line cannot map.' };
    if (c.tangent && Math.abs(s.d - c.tangent) < 0.3) return { title: 'The corner of the line', body: 'Here the line comes closest to the center, and the gas moves straight along it. No other cloud on the line reads a higher speed. So the highest reading gives the speed of the disc at this radius.' };
    if (c.other) return { title: 'One speed, two places', body: `Clouds at ${amount(s.d)} and ${amount(c.other)} kpc read the same. You need another clue, such as how wide the cloud looks.` };
    return { title: 'Out past our orbit', body: 'Outside our circle each reading fits one distance. Clouds out there take longer to go round, so we leave them behind or catch them up.' };
  },
});
