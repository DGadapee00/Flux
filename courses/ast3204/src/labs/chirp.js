/** Two dead stars spiral together. The learner drags the clock toward the end, and the pitch climbs. */
import { chirp, pitch, pitchAtTouch, timeLeft } from '@flux/subjects/physics/binaries.js';
import { C, alpha, amount, bead, begin, cells, chart, clamp, curve, halves, kv, makeLab, near, power, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'logLeft', label: 'Time left (seconds)', min: -2.5, max: 2.5, step: 0.01, log: true },
  { key: 'M1', label: 'First mass (Suns)', min: 1.2, max: 60, step: 0.01 },
  { key: 'M2', label: 'Second mass (Suns)', min: 1.2, max: 60, step: 0.01 },
];
const STAR_KM = 12;
const secs = (t) => (t >= 1 ? `${amount(t)} s` : `${amount(t * 1000)} ms`);
const km = (x) => `${Number(x.toPrecision(3)).toLocaleString('en-US')} km`;
let P = null;

export default makeLab({
  id: 'chirp', exam: 'u10', title: 'The last turns',
  hint: 'Drag the yellow bead toward the end.',
  gapLimit: 1e-3,
  sliders: SLIDERS,
  scenarios: [
    { id: 'holes', name: 'Two black holes, GW150914', M1: 36, M2: 30, logLeft: -0.7 },
    { id: 'stars', name: 'Two neutron stars, GW170817', M1: 1.46, M2: 1.27, logLeft: 2 },
    { id: 'mixed', name: 'A black hole and a neutron star', M1: 10, M2: 1.4, logLeft: 1 },
  ],
  extra: { turn: 0 },
  moves: (dt, s) => { const c = chirp(s); s.turn = (s.turn + dt * (0.15 + 1.1 * Math.sqrt(c.f / c.top))) % 1; s.logLeft -= dt * 0.25; if (10 ** s.logLeft < 0.6 * timeLeft(s.M1, s.M2, c.top)) s.logLeft = 2.4; s.logLeft = Math.max(-2.5, s.logLeft); if (s.logLeft <= -2.5) s.logLeft = 2.4; },
  tip: 'The turning is slowed down a great deal. The formula stops where the two are about to touch.',
  compute: chirp,
  hand: {
    near: (s, x, y) => !!P && near(x, y, P.X(P.left), P.Y(P.now)),
    move(s, x) { s.logLeft = clamp(Math.log10(P.X.invert(x)), -2.5, 2.5); },
  },
  predictions: [
    { id: 'chirp-pitch', scenario: 'stars', ask: 'The two neutron stars are 100 seconds from the end. Go to 1 second before it. What happens to the pitch of the waves?', apply(s) { s.logLeft = 0; }, watch: [{ id: 'f', label: 'the pitch', get: (c) => c.f }], expect: { f: 'bigger' }, why: 'The waves carry energy away, so the two fall closer and turn faster. Faster turning makes stronger waves. The pitch runs upward: a chirp.' },
    { id: 'chirp-mass', scenario: 'stars', ask: 'Both pairs are 1 second from the end. Swap the neutron stars for black holes of 36 and 30 Suns. What happens to the pitch?', apply(s) { s.logLeft = 0; s.M1 = 36; s.M2 = 30; }, watch: [{ id: 'f', label: 'the pitch', get: (c) => c.f }], expect: { f: 'smaller' }, why: 'Heavy pairs lose energy so fast that they are still far apart one second before the end. Far apart means slow turns and a low pitch.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.46);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const cx = (left.x0 + left.x1) / 2; const cy = (left.y0 + left.y1) / 2;
    const room = Math.min(w, h - 44) / 2 - 4;
    const apart = blind ? 1 : c.km;
    const far = Math.max(s.M1, s.M2) / c.M; // the lighter one goes out this far
    const radii = [s.M1, s.M2].map((M, i) => (M > 3 ? c.holes[i] : STAR_KM));
    const k = Math.min(room / (far * apart + (blind ? 0.1 : Math.min(...radii))), room / (0.55 * apart));
    const th = 2 * Math.PI * s.turn;
    const at = [[(s.M2 / c.M) * apart, 0], [-(s.M1 / c.M) * apart, 0]].map(([r]) => [cx + r * k * Math.cos(th), cy - r * k * Math.sin(th)]);
    ctx.strokeStyle = alpha(C.muted, 0.5); ctx.lineWidth = 1; for (const r of [s.M2, s.M1]) { ctx.beginPath(); ctx.arc(cx, cy, (r / c.M) * apart * k, 0, 2 * Math.PI); ctx.stroke(); }
    [s.M1, s.M2].forEach((M, i) => {
      const r = Math.max(5, blind ? 7 : radii[i] * k); const hole = M > 3;
      ctx.fillStyle = hole ? '#000' : C.blue; ctx.beginPath(); ctx.arc(at[i][0], at[i][1], r, 0, 2 * Math.PI); ctx.fill();
      if (hole) { ctx.strokeStyle = C.orange || C.yellow; ctx.lineWidth = 2; ctx.stroke(); }
    });
    words(ctx, `${amount(s.M1)} and ${amount(s.M2)} Suns`, cx, left.y0 + 8, { color: C.text, bold: true });
    words(ctx, blind ? 'how fast do they turn?' : `${km(c.km)} apart`, cx, left.y1 - 6, { color: C.muted });
    if (blind) { P = null; return; }
    const end = timeLeft(s.M1, s.M2, c.top);
    P = chart(B, right, { lo: 400, hi: 1e-3, log: true, ticks: [[100, '100'], [1, '1'], [0.01, '0.01']], label: 'Seconds left' }, { lo: 3, hi: 3000, log: true, ticks: [[10, '10'], [100, '100'], [1000, power(3)]], label: 'Pitch, hertz' }, { left: 42, right: 14, top: 38, bottom: 42 });
    ctx.fillStyle = alpha(C.teal, 0.12); ctx.fillRect(P.box.x0, P.Y(3000), P.box.x1 - P.box.x0, P.Y(20) - P.Y(3000));
    words(ctx, 'people can hear this', P.box.x0 + 6, P.box.y0 + 10, { color: C.teal, align: 'left' });
    trace(P, curve((t) => pitch(s.M1, s.M2, t), 400, end, 60, true).filter(([, f]) => f >= 3), { color: C.blue, width: 2.5 });
    P.left = c.left; P.now = clamp(c.f, 3, 3000);
    bead(P, c.left, P.now);
  },
  law: () => [String.raw`f=\frac1\pi\left(\frac{5}{256\,t}\right)^{3/8}\left(\frac{G\mathcal M}{c^3}\right)^{-5/8}`, String.raw`\mathcal M=\frac{(M_1M_2)^{3/5}}{(M_1+M_2)^{1/5}}`],
  liveRows: (s, c) => kv('Chirp mass', `${amount(c.pace)} Suns`) + kv('Time left', secs(c.left)) + kv('Pitch of the waves', `${amount(c.f)} Hz`) + kv('Distance apart', km(c.km)) + kv('Speed of one round the other', `${amount(100 * c.speed)}% of light’s`),
  readout: (s, c) => cells([['Time left', secs(c.left)], ['Pitch', `${amount(c.f)} Hz`], ['Apart', km(c.km)], ['Speed', `${amount(100 * c.speed)}% of light’s`]]),
  coach(s, c) {
    if (c.ended) return { title: 'About to touch', body: 'They circle at 41% of the speed of light. Past this point the simple rule fails, and only full calculations with Einstein’s equations follow the crash.' };
    if (c.f < 20) return { title: 'Too low to catch', body: 'Below about 20 hertz the trembling of the ground drowns the waves. The detectors wait for the last moments.' };
    return { title: 'The pitch is climbing', body: 'Waves come twice in each turn. From how fast the pitch climbs, we read the chirp mass.' };
  },
});
