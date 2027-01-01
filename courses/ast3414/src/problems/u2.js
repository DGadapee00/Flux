/** Unit 2 bank: growing and curved space. `second` finds each number another way. */
import { C_KMS, LY_PER_PC, STANDARD, comoving, comovingCheck, hubbleTime, simpson, triangleCheck } from '@flux/subjects/physics/cosmos.js';
import { choice, inUnit, known, n3, num, pick, r3, range } from './kit.js';

const base = inUnit('u2');
const GLY = LY_PER_PC / 1000;
const { sqrt, sin, sinh, acos, cos, PI, log, round } = Math;
const DEG = 180 / PI;
/** Redshift, flight time (billion years) and distance now (billion light-years) in the standard model. */
const SEEN = { half: [0.5, 5.2, 6.35], one: [1, 7.94, 11.1], two: [2, 10.5, 17.3], six: [6, 12.9, 27.5], rec: [14.44, 13.5, 33.9] };
const seen = choice(['half', 'A galaxy at z = 0.5'], ['one', 'A galaxy at z = 1'], ['two', 'A quasar at z = 2'], ['six', 'A quasar at z = 6'], ['rec', 'A galaxy at z = 14.44']);
const LINES = { lya: ['hydrogen’s ultraviolet line', 121.6], ha: ['hydrogen’s red line', 656.3], o3: ['oxygen’s green line', 500.7] };
const line = choice(['lya', LINES.lya[0]], ['ha', LINES.ha[0]], ['o3', LINES.o3[0]]);

export const U2 = [
  base('1', '2.1', 'scale', {
    title: 'How small was it?',
    vars: { line, z: range(0.5, 9, 0.5) },
    derive: ($) => ({ sent: LINES[$.line][1] }),
    text: (T, $) => `A galaxy has a redshift of ${$.z}. What was the scale factor when its light left? At what wavelength does ${T.line}, sent at ${$.sent} nm, arrive?`,
    parts: [
      num('a', ($) => 1 / (1 + $.z), '', { label: 'scale factor then (now = 1)', traps: [[($) => 1 / $.z, 'Use 1 + z, not z.'], [($) => 1 + $.z, 'Distances were smaller then, so a is less than 1.']] }),
      num('l', ($) => $.sent * (1 + $.z), 'nm', { label: 'arrives at', traps: [[($) => $.sent * $.z, 'That is how much longer it got. Add the length it started with.']] }),
    ],
    hints: ['The wave stretched by the same factor as space.', '1 + z = 1/a, and the wavelength grows by 1 + z.'],
    steps: ($) => [String.raw`$a = 1/(1+${$.z}) = ${n3(1 / (1 + $.z))}$`, String.raw`$\lambda = ${$.sent}\times${1 + $.z} = ${n3($.sent * (1 + $.z))}$ nm`],
    second: ($) => { const l = $.sent + $.sent * $.z; return { l, a: $.sent / l }; },
    cases: known({ line: 'lya', z: 4 }, { a: 0.2, l: 608 }),
  }),
  base('2', '2.1', 'scale', {
    title: 'What stays the same?', kind: 'conceptual',
    vars: { what: choice(['chi', 'the comoving distance between two far galaxies'], ['d', 'the distance between two far galaxies'], ['me', 'the size of an atom']) },
    text: (T) => `While the universe doubled its size, what happened to ${T.what}?`,
    parts: [pick('a', 'the change', [
      ['fixed', 'It stayed the same, because it is measured on the grid', 'Right for comoving distance. The grid squares grow, and the count of squares does not.'],
      ['double', 'It doubled', 'Right for the distance between far galaxies, which ride on the grid.'],
      ['held', 'It stayed the same, because a force holds it together', 'Right for an atom. Electric forces set its size, and the expansion does not change them.'],
    ], ($) => ({ chi: 'fixed', d: 'double', me: 'held' })[$.what])],
    hints: ['Is the thing held together by something, or does it ride on the grid?', 'd = aχ. Which of the three symbols does the question ask about?'],
    steps: ($) => [{ chi: 'Comoving distance is the distance with the growth divided out. It does not change.', d: 'd = aχ. The scale factor doubled and the place on the grid did not change, so d doubled.', me: 'An atom is held by electric forces. It does not ride on the grid.' }[$.what]],
    cases: known({ what: 'd' }, { a: 'double' }),
  }),
  base('3', '2.1', 'scale', {
    title: 'The rate, from two snapshots', level: 2,
    vars: { a1: range(0.4, 0.9, 0.05), pct: range(2, 9, 0.5, '%'), dt: range(0.1, 0.4, 0.05, 'billion years'), ask: choice(['then', 'at that time']) },
    valid: ($) => { const H = ($.pct / 100 / $.dt) * 977.79; return H > 75 && H < 400; },
    text: (T, $) => `When the scale factor was ${$.a1}, all far distances grew by ${$.pct}% in ${$.dt} billion years. What was the expansion rate H ${T.ask}, in km/s per Mpc? One Mpc is 3.086 × $10^{19}$ km, and a billion years is 3.156 × $10^{16}$ s.`,
    parts: [num('H', ($) => ($.pct / 100 / $.dt) * 977.79, 'km/s per Mpc', { label: 'H then', traps: [[($) => ($.pct / 100 / $.dt) * 977.79 * $.a1, 'The percentage is already a growth compared with the size at that time. Do not multiply by a.'], [($) => ($.pct / $.dt) * 977.79, 'Turn the percentage into a share first.'], [($) => (($.pct / 100 / $.dt) * 977.79) / $.a1, 'The percentage is already (change in a)/a. Dividing by a again counts it twice.']] })],
    hints: ['H is the growth of a, as a share of a, in each second.', 'H = (pct/100)/Δt in 1/s. Multiply by the km in a Mpc.'],
    steps: ($) => [String.raw`$H = \frac{${$.pct / 100}}{${$.dt}\times3.156\times10^{16}} = ${n3($.pct / 100 / ($.dt * 3.156e16))}$ per second`, String.raw`$\times3.086\times10^{19} = ${n3(($.pct / 100 / $.dt) * 977.79)}$ km/s per Mpc`, 'The size a at that time was not needed. H compares the growth with the size itself.'],
    second: ($) => { const a2 = $.a1 * (1 + $.pct / 100); const gap = 100; return { H: (((a2 - $.a1) / $.a1) * gap * 3.0856776e19) / ($.dt * 3.15576e16) / gap }; },
    cases: known({ a1: 0.5, pct: 4, dt: 0.2, ask: 'then' }, { H: 195.6 }),
  }),
  base('4', '2.1', 'scale', {
    title: 'What does the stretching?', kind: 'conceptual', level: 2,
    text: () => 'Light leaves a far galaxy with a wavelength of 500 nm and arrives with 1000 nm. Where did the stretch happen?',
    parts: [pick('a', 'the place', [
      ['way', 'All along the way, a little at each moment, as space grew', 'Yes. Two crests keep their places on the grid, so the length between them follows the scale factor.'],
      ['start', 'At the galaxy, because it was moving when it sent the light', 'That is an ordinary Doppler shift. It is part of the story for private motions only.'],
      ['dust', 'In clouds on the way, which take energy from the light', 'Clouds can dim light and redden its color. They cannot move every line by the same factor.'],
      ['here', 'In our telescope', 'The telescope only measures.'],
    ], 'way')],
    hints: ['Think of two crests, one behind the other, on a grid that grows.', 'In the lab, drag the bead slowly and watch the three waves.'],
    steps: () => ['On the grid the crests stay the same distance apart. The real length between them is that distance times a, so it grew from the first moment to the last.'],
    cases: known({}, { a: 'way' }),
  }),
  base('5', '2.2', 'light-path', {
    title: 'Then, now and in between',
    vars: { seen },
    derive: ($) => { const [z, t, d] = SEEN[$.seen]; return { z, t, d }; },
    text: (T, $) => `${T.seen} is ${$.d} billion light-years away now. Its light flew for ${$.t} billion years. How far away was it when the light left? By how much did the distance grow during the flight?`,
    parts: [
      num('then', ($) => $.d / (1 + $.z), 'billion light-years', { label: 'distance then', traps: [[($) => $.d / $.z, 'Divide by 1 + z.'], [($) => $.d - $.t, 'The flight distance is not the amount the gap grew. Use the scale factor.']] }),
      num('g', ($) => $.d - $.d / (1 + $.z), 'billion light-years', { label: 'growth of the distance', traps: [[($) => $.t, 'That is how far the light flew. Subtract the two distances.']] }),
    ],
    hints: ['All far distances grew by the same factor, 1 + z.', 'Distance then = distance now ÷ (1 + z).'],
    steps: ($) => [String.raw`Then: $${$.d}/${r3(1 + $.z)} = ${n3($.d / (1 + $.z))}$ billion light-years`, String.raw`Growth: $${$.d} - ${n3($.d / (1 + $.z))} = ${n3($.d - $.d / (1 + $.z))}$ billion light-years`],
    second: ($) => { const g = ($.d * $.z) / (1 + $.z); return { g, then: $.d - g }; },
    cases: known({ seen: 'two' }, { then: 5.767, g: 11.53 }),
  }),
  base('6', '2.2', 'light-path', {
    title: 'Thirteen billion light-years?', kind: 'conceptual',
    text: () => 'The universe is 13.8 billion years old. Which sentence about the farthest light we can receive is right?',
    parts: [pick('a', 'the right sentence', [
      ['more', 'Its source is now more than 13.8 billion light-years away, because space grew behind the light', 'Yes. In the standard model it is about 46 billion light-years.'],
      ['equal', 'Its source is 13.8 billion light-years away, because light covers one light-year in a year', 'That is how far the light flew. The source has been carried off since.'],
      ['less', 'Its source is now nearer than 13.8 billion light-years', 'It was nearer when the light left. It is not now.'],
      ['edge', 'Its source is at the edge of the universe', 'It is at the edge of what we can see. Someone there sees just as far again.'],
    ], 'more')],
    hints: ['The light flew for at most 13.8 billion years. What did the road behind it do meanwhile?', 'Compare the two distances in the lab for the farthest galaxy.'],
    steps: () => ['The ground already covered kept growing. So the distance now is larger than the distance flown, and the distance then was smaller.'],
    cases: known({}, { a: 'more' }),
  }),
  base('7', '2.2', 'light-path', {
    title: 'Faster than light', level: 2, lab: 'stretch',
    vars: { seen },
    derive: ($) => { const z = SEEN[$.seen][0]; return { z, d: comoving(z, STANDARD) }; },
    text: (T, $) => `${T.seen} is ${Math.round($.d).toLocaleString('en-US')} Mpc away now. With H₀ = 67.7 km/s per Mpc, how many times the speed of light is the rate at which its distance grows now?`,
    parts: [
      num('k', ($) => (67.7 * $.d) / C_KMS, 'times light’s speed', { label: 'speed now', traps: [[($) => $.z, 'v = cz is good only for small z. Use the distance and Hubble’s law.'], [($) => C_KMS / (67.7 * $.d), 'That is upside down.']] }),
      pick('a', 'is a speed above 1 allowed here?', [['yes', 'Yes. Nothing passes light in its own neighborhood. The gap between far places may grow at any rate', 'Right. The limit is about things passing each other.'], ['no', 'No. Nothing may ever exceed the speed of light', 'The limit is for motion past something near you. Growing space carries no message past a light ray.']], 'yes'),
    ],
    hints: ['Use v = H₀d with the distance now.', 'Then divide by 299,792 km/s.'],
    steps: ($) => [String.raw`$v = 67.7\times${round($.d)} = ${n3(67.7 * $.d)}$ km/s`, String.raw`$v/c = ${n3((67.7 * $.d) / C_KMS)}$`],
    second: ($) => ({ k: comovingCheck($.z, STANDARD) / (C_KMS / 67.7) }),
    sim: { scenario: 'one', setup(s, $) { s.logS = Math.log10(1 + $.z); }, read: (c) => ({ k: c.speedNow }) },
    cases: known({ seen: 'rec' }, { k: 2.342, a: 'yes' }),
  }),
  base('8', '2.2', 'light-path', {
    title: 'Light in a universe with a simple history', level: 3,
    vars: { a: range(0.1, 0.6, 0.05), kind: choice(['coast', 'a = t/t₀, a universe that coasts'], ['dust', 'a = (t/t₀)^(2/3), a universe of matter alone']), t0: range(9, 15, 0.5, 'billion years') },
    derive: ($) => ({ chi: $.kind === 'coast' ? -$.t0 * log($.a) : 3 * $.t0 * (1 - sqrt($.a)), t1: $.kind === 'coast' ? $.t0 * $.a : $.t0 * $.a ** 1.5 }),
    text: (T, $) => `Suppose the scale factor had been ${T.kind}, and the universe is ${$.t0} billion years old. Light arrives from a galaxy that sent it when a was ${$.a}. How long was the light on its way? How far away is the galaxy now?`,
    parts: [
      num('t', ($) => $.t0 - $.t1, 'billion years', { label: 'time of flight', traps: [[($) => $.t1, 'That is when it left, counted from the start.']] }),
      num('d', ($) => $.chi, 'billion light-years', { label: 'distance now', traps: [[($) => $.t0 - $.t1, 'That is the distance flown. Each step must be divided by the size of space at that time.'], [($) => $.chi * $.a, 'That is the distance then.']] }),
    ],
    hints: ['First find the time at which a had that value.', 'The distance now is the integral of c dt/a(t), from then to now.', 'For the coasting case it gives a logarithm. For matter, the integral of t^(−2/3) is 3t^(1/3).'],
    steps: ($) => ($.kind === 'coast'
      ? [String.raw`$t_1 = ${$.a}\times${$.t0} = ${n3($.t1)}$, so the flight took $${n3($.t0 - $.t1)}$ billion years`, String.raw`$d = \int c\,\frac{t_0}{t}\,dt = c\,t_0\ln\frac{t_0}{t_1} = ${$.t0}\times\ln(1/${$.a})$`, String.raw`$= ${n3($.chi)}$ billion light-years`]
      : [String.raw`$t_1 = ${$.a}^{3/2}\times${$.t0} = ${n3($.t1)}$, so the flight took $${n3($.t0 - $.t1)}$ billion years`, String.raw`$d = \int c\,(t_0/t)^{2/3}dt = 3ct_0\left[1-(t_1/t_0)^{1/3}\right]$`, String.raw`$= 3\times${$.t0}\times(1-\sqrt{${$.a}}) = ${n3($.chi)}$ billion light-years`]),
    second: ($) => ({ t: simpson(($.kind === 'coast') ? () => $.t0 : (a) => 1.5 * $.t0 * sqrt(a), $.a, 1, 200), d: simpson((t) => ($.kind === 'coast' ? $.t0 / t : ($.t0 / t) ** (2 / 3)), $.t1, $.t0, 2000) }),
    cases: known({ a: 0.25, kind: 'dust', t0: 12 }, { t: 10.5, d: 18 }),
  }),
  base('9', '2.2', 'light-path', {
    title: 'Two galaxies, one old light', kind: 'conceptual', level: 2,
    vars: { far: choice(['six', 'z = 6'], ['rec', 'z = 14.44']) },
    text: (T) => `Galaxy P has z = 1. Galaxy Q has ${T.far}. In the standard model, which of them was nearer to us when it sent the light that we see now?`,
    parts: [pick('a', 'the nearer one then', [
      ['Q', 'Q. Space was so small then that everything was close, and its light has been crossing growing space ever since', 'Yes. Divide each distance now by its 1 + z and compare.'],
      ['P', 'P, because its redshift is smaller', 'P is nearer now. Then is a different matter.'],
      ['same', 'They were equally near', 'Work out distance now ÷ (1 + z) for both.'],
    ], 'Q')],
    hints: ['Distance then = distance now ÷ (1 + z).', 'At z = 1 the distance now is 11.1 billion light-years. At z = 6 it is 27.5, and at 14.44 it is 33.9.'],
    steps: ($) => [String.raw`P: $11.1/2 = 5.5$ billion light-years.`, $.far === 'six' ? String.raw`Q: $27.5/7 = 3.9$ billion light-years.` : String.raw`Q: $33.9/15.44 = 2.2$ billion light-years.`, 'The one that looks farthest back was closer when it sent its light.'],
    cases: known({ far: 'six' }, { a: 'Q' }),
  }),
  base('10', '2.3', 'curvature', {
    title: 'Add the angles', lab: 'triangle',
    vars: { shape: choice(['ball', 'a ball of radius 1'], ['saddle', 'a saddle surface with curvature −1']), s: range(0.5, 1.5, 0.1) },
    derive: ($) => ({ K: $.shape === 'ball' ? 1 : -1, A: triangleCheck($.shape === 'ball' ? 1 : -1, $.s).area }),
    text: (T, $) => `On ${T.shape}, a triangle with equal sides has an area of ${r3($.A)}. What is the sum of its angles, in degrees? How large is each angle?`,
    parts: [
      num('sum', ($) => 180 + $.K * Number(r3($.A)) * DEG, 'degrees', { label: 'sum of the angles', tol: 0.01, traps: [[($) => 180 - $.K * $.A * DEG, 'Wrong way. A ball gives more than 180°, a saddle less.'], [($) => 180 + $.K * $.A, 'K times the area is in radians. Turn it into degrees.']] }),
      num('each', ($) => (180 + $.K * Number(r3($.A)) * DEG) / 3, 'degrees', { label: 'each angle', tol: 0.01 }),
    ],
    hints: ['The sum differs from π by the curvature times the area.', 'sum = 180° ± area × 57.3°.'],
    steps: ($) => [String.raw`$K A = ${$.K}\times${r3($.A)}$ rad $= ${n3($.K * Number(r3($.A)) * DEG)}^\circ$`, String.raw`Sum: $180${$.K > 0 ? '+' : ''}${n3($.K * Number(r3($.A)) * DEG)} = ${n3(180 + $.K * Number(r3($.A)) * DEG)}$ degrees, or $${n3((180 + $.K * Number(r3($.A)) * DEG) / 3)}$ each`],
    // The law of cosines on each surface gives the angle from the side alone.
    second: ($) => { const c = $.K > 0 ? cos($.s) : Math.cosh($.s); const each = acos(c / (1 + c)) * DEG; return { each, sum: 3 * each }; },
    sim: { scenario: 'ball', setup(s, $) { s.K = $.K; s.s = $.s; }, read: (c) => ({ sum: c.sum, each: c.angle }) },
    cases: known({ shape: 'ball', s: 1 }, { sum: 208.4, each: 69.47 }),
  }),
  base('11', '2.3', 'curvature', {
    title: 'From inside the surface', kind: 'conceptual',
    vars: { who: choice(['fat', 'finds 183°'], ['thin', 'finds 176°'], ['small', 'finds 180.0° for a garden-sized triangle, to the limit of the instrument']) },
    text: (T) => `A careful surveyor adds the angles of a triangle and ${T.who}. What can they conclude?`,
    parts: [pick('a', 'the conclusion', [
      ['ball', 'The space is curved like a ball', 'Right when the sum is more than 180°.'],
      ['saddle', 'The space is curved like a saddle', 'Right when the sum is less than 180°.'],
      ['cannot', 'Only that any curvature is too gentle to show in a triangle this small', 'Right for the garden. Ours would give the same on a ball as large as the Earth.'],
      ['flat', 'The space is exactly flat', 'No measurement can show “exactly”. A larger triangle might tell a different story.'],
    ], ($) => ({ fat: 'ball', thin: 'saddle', small: 'cannot' })[$.who])],
    hints: ['Compare with 180°.', 'The difference grows with the area. What does a small triangle tell you?'],
    steps: () => ['The sum is 180° plus curvature times area. More than 180° means positive curvature and less means negative. A small area hides both.'],
    cases: known({ who: 'small' }, { a: 'cannot' }),
  }),
  base('12', '2.3', 'curvature', {
    title: 'The size of a world, from a triangle', level: 3,
    vars: { where: choice(['moon', 'an airless moon'], ['planet', 'a small planet']), L: range(200, 800, 20, 'km'), e: range(0.5, 4, 0.1, 'degrees') },
    derive: ($) => { const A = (sqrt(3) / 4) * $.L ** 2; return { A, R: sqrt(A / ($.e / DEG)) }; },
    valid: ($) => $.R / $.L > 2 && ($.where === 'moon' ? $.R > 400 && $.R < 1900 : $.R > 1900 && $.R < 4500),
    text: (T, $) => `On ${T.where} three beacons stand ${$.L} km from each other. The angles of the triangle add to ${(180 + $.e).toFixed(1)} degrees. The triangle is small enough that the flat formula gives its area well. Find the area and the radius of the world.`,
    parts: [
      num('A', ($) => $.A, 'km²', { label: 'area', traps: [[($) => $.L ** 2 / 2, 'The height of this triangle is √3/2 of the side.']] }),
      num('R', ($) => $.R, 'km', { label: 'radius', tol: 0.03, traps: [[($) => sqrt($.A / $.e), 'The extra angle must be in radians.'], [($) => $.A / ($.e / DEG), 'That is R². Take the square root.']] }),
    ],
    hints: ['An equal-sided triangle has area (√3/4)L².', 'Extra angle in radians = area ÷ R².'],
    steps: ($) => [String.raw`$A = \frac{\sqrt3}{4}\times${$.L}^2 = ${n3($.A)}$ km²`.replace('km²', 'square kilometres'), String.raw`Extra: $${$.e}^\circ = ${n3($.e / DEG)}$ rad`, String.raw`$R = \sqrt{${n3($.A)}/${n3($.e / DEG)}} = ${n3($.R)}$ km`],
    // Put the radius back: the law of cosines on a ball must return the same extra angle to within the flat-area error.
    second: ($) => { const f = (R) => { const c = cos($.L / R); return 3 * acos(c / (1 + c)) - PI - $.e / DEG; }; let [lo, hi] = [$.L, 50 * $.L]; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } const R = lo; return { A: $.L * $.L * sin(PI / 3) / 2, R }; },
    loose: { R: 0.02 }, // the flat-area formula is good to this much here
    cases: known({ where: 'moon', L: 400, e: 1.5 }, { A: 69282, R: 1626.8 }),
  }),
  base('13', '2.4', 'metric', {
    title: 'The way round a circle',
    vars: { shape: choice(['ball', 'like a ball'], ['saddle', 'like a saddle']), x: range(0.3, 1.5, 0.1), R: range(2, 12, 1, 'm') },
    derive: ($) => ({ r: $.x * $.R, f: $.shape === 'ball' ? sin : sinh }),
    text: (T, $) => `A surface is curved ${T.shape} with radius ${$.R} m. You draw a circle by walking with a rope ${r3($.r)} m long, fixed at one end. How long is the way round? How long would it be on flat ground?`,
    parts: [
      num('c', ($) => 2 * PI * $.R * $.f($.x), 'm', { label: 'way round', traps: [[($) => 2 * PI * $.f($.x), 'Multiply by the radius of curvature, R.'], [($) => 2 * PI * $.R * ($.shape === 'ball' ? sinh : sin)($.x), 'A ball uses sin, a saddle sinh.']] }),
      num('f', ($) => 2 * PI * $.r, 'm', { label: 'on flat ground' }),
    ],
    hints: ['The metric says an arc at distance χ is S(χ) times its angle.', 'S = R sin(χ/R) on a ball and R sinh(χ/R) on a saddle. The full angle is 2π.'],
    steps: ($) => [String.raw`$\chi/R = ${r3($.r)}/${$.R} = ${n3($.x)}$`, String.raw`$2\pi R\,${$.shape === 'ball' ? '\\sin' : '\\sinh'}${n3($.x)} = ${n3(2 * PI * $.R * $.f($.x))}$ m`, String.raw`Flat: $2\pi\times${r3($.r)} = ${n3(2 * PI * $.r)}$ m`],
    // Walk outward: the way round grows at the rate cos or cosh of the distance.
    second: ($) => ({ c: 2 * PI * simpson((u) => ($.shape === 'ball' ? cos : Math.cosh)(u / $.R), 0, $.r, 200), f: 2 * PI * $.r }),
    cases: known({ shape: 'ball', x: 1, R: 5 }, { c: 26.44, f: 31.42 }),
  }),
  base('14', '2.4', 'metric', {
    title: 'The smallest allowed ball', level: 2,
    vars: { ok: range(0.001, 0.02, 0.001), side: choice(['closed', 'like a ball'], ['open', 'like a saddle']) },
    derive: ($) => ({ R: hubbleTime(67.7) / sqrt($.ok) }),
    text: (T, $) => `A survey finds that the curvature share |Ω_k| is no more than ${$.ok}. If space is curved ${T.side}, what is its radius of curvature at least, in billions of light-years? The Hubble distance c/H₀ is 14.44 billion light-years. How many times farther is that than the observable edge, 46 billion light-years away?`.replace('|Ω_k|', '$|\\Omega_k|$'),
    parts: [
      num('R', ($) => $.R, 'billion light-years', { label: 'radius of curvature', traps: [[($) => 14.44 * sqrt($.ok), 'A smaller share means a larger radius. Divide by the root.'], [($) => 14.44 / $.ok, 'Take the square root of the share.']] }),
      num('k', ($) => $.R / 46, 'times', { label: 'compared with the observable edge' }),
    ],
    hints: ['R = (c/H₀)/√|Ω_k|.'.replace('|Ω_k|', 'share'), 'Then divide by 46.'],
    steps: ($) => [String.raw`$R = 14.44/\sqrt{${$.ok}} = ${n3($.R)}$ billion light-years`, String.raw`$${n3($.R)}/46 = ${n3($.R / 46)}$`],
    second: ($) => { const K = $.ok * (67.7 / C_KMS) ** 2; const R = (1 / sqrt(K)) * GLY; return { R, k: R / 46 }; },
    cases: known({ ok: 0.004, side: 'closed' }, { R: 228.4, k: 4.965 }),
  }),
  base('15', '2.4', 'metric', {
    title: 'What may the rule depend on?', kind: 'conceptual', level: 2,
    vars: { bad: choice(['place', 'a scale factor that is larger near the Virgo Cluster than elsewhere'], ['dir', 'a scale factor that grows faster toward the north than toward the east']) },
    text: (T) => `Someone proposes ${T.bad}. Which part of the cosmological principle does that break?`,
    parts: [pick('a', 'the broken part', [
      ['homo', 'That every place is alike', 'Right for a special place. The sky would look different from other galaxies.'],
      ['iso', 'That every direction is alike', 'Right for a special direction. The redshifts of galaxies would follow it, and the microwave sky would show it.'],
      ['none', 'None of it', 'The principle allows a to depend on time and on nothing else.'],
    ], ($) => ({ place: 'homo', dir: 'iso' })[$.bad])],
    hints: ['The principle has two halves: about places and about directions.', 'Is the proposal about where you are, or about which way you look?'],
    steps: () => ['On large scales we see the same in every direction. That is measured. That every place is alike is a well-tested assumption. Together they leave a(t) free to depend on time only.'],
    cases: known({ bad: 'dir' }, { a: 'iso' }),
  }),
  base('16', '2.4', 'metric', {
    title: 'A distance from the metric', level: 3,
    vars: { chi: range(1000, 4000, 100, 'Mpc'), ang: range(0.5, 5, 0.5, 'degrees'), dx: range(20, 200, 10, 'Mpc'), a: choice([1, 'now'], [0.5, 'when a was 0.5'], [0.25, 'when a was 0.25']) },
    derive: ($) => { const across = ($.chi * $.ang) / DEG; return { across, l: $.a * sqrt(across ** 2 + $.dx ** 2) }; },
    text: (T, $) => `Space is flat. Two galaxy clusters are ${$.ang} degrees apart on the sky. One has a comoving distance of ${$.chi} Mpc, and the other is ${$.dx} Mpc farther. How far apart across the line of sight are they on the grid? What was the real distance between them ${T.a}?`,
    parts: [
      num('x', ($) => $.across, 'Mpc', { label: 'across, comoving', tol: 0.03, traps: [[($) => $.chi * $.ang, 'The angle must be in radians.']] }),
      num('l', ($) => $.l, 'Mpc', { label: 'real distance', tol: 0.04, traps: [[($) => $.a * ($.across + $.dx), 'The two sides are at a right angle. Use Pythagoras.'], [($) => ($.a === 1 ? NaN : sqrt($.across ** 2 + $.dx ** 2)), 'That is the grid distance. Multiply by the scale factor.']] }),
    ],
    hints: ['In flat space S(χ) = χ. So the side across is χ times the angle in radians.', 'Then Pythagoras on the grid, and last multiply by a.'],
    steps: ($) => [String.raw`Across: $${$.chi}\times${n3($.ang / DEG)} = ${n3($.across)}$ Mpc`, String.raw`On the grid: $\sqrt{${n3($.across)}^2+${$.dx}^2} = ${n3($.l / $.a)}$ Mpc`, String.raw`Times $a = ${$.a}$: $${n3($.l)}$ Mpc`],
    // Place both in x, y and measure.
    second: ($) => { const t = $.ang / DEG; const far = $.chi + $.dx; const raw = Math.hypot(far * cos(t) - $.chi, far * sin(t)); return { x: 2 * $.chi * sin(t / 2), l: $.a * raw }; },
    loose: { l: 0.06 }, // Pythagoras treats the two as near each other
    cases: known({ chi: 2000, ang: 2, dx: 50, a: 0.5 }, { x: 69.81, l: 42.94 }),
  }),
  base('17', '2.1', 'scale', {
    title: 'Crowded long ago', level: 2,
    vars: { what: choice(['gal', 'galaxies, which keep their number'], ['atoms', 'atoms, which keep their number']), z: range(1, 9, 1), n: range(2, 9, 1) },
    derive: ($) => ({ u: $.what === 'gal' ? 'in each 1000 Mpc³' : 'in each 10 m³' }),
    text: (T, $) => `Today there are ${$.n} ${$.what === 'gal' ? 'large galaxies' : 'atoms'} ${$.u} on average. Think of ${T.what}. By what factor were they more crowded at z = ${$.z}? How many were ${$.u} then?`,
    parts: [
      num('f', ($) => (1 + $.z) ** 3, 'times', { label: 'more crowded by', traps: [[($) => 1 + $.z, 'That is for one direction. A box shrinks in three.'], [($) => $.z ** 3, 'Use 1 + z.']] }),
      num('m', ($) => $.n * (1 + $.z) ** 3, '', { label: 'number in that volume' }),
    ],
    hints: ['Each side of a box was smaller by 1 + z.', 'A volume has three sides.'],
    steps: ($) => [String.raw`$(1+${$.z})^3 = ${(1 + $.z) ** 3}$`, String.raw`$${$.n}\times${(1 + $.z) ** 3} = ${$.n * (1 + $.z) ** 3}$`],
    second: ($) => { const a = 1 / (1 + $.z); const box = a * a * a; return { f: 1 / box, m: $.n / box }; },
    cases: known({ what: 'atoms', z: 3, n: 3 }, { f: 64, m: 192 }),
  }),
  base('18', '2.2', 'light-path', {
    title: 'A message you can never answer', level: 3,
    vars: { H: range(55, 75, 1, 'km/s per Mpc'), d: range(5, 30, 1), ask: choice(['in', 'light sent today toward it']) },
    derive: ($) => ({ DH: hubbleTime($.H) }),
    valid: ($) => Math.abs($.d - $.DH) > 1.2,
    text: (T, $) => `Suppose dark energy takes over at once, so that H keeps the value ${$.H} km/s per Mpc for ever. Then a grows as $e^{Ht}$. What is the farthest that ${T.ask.replace(' toward it', '')} can ever get on the grid, in billions of light-years? Can it reach a galaxy that is ${$.d} billion light-years away now?`,
    parts: [
      num('h', ($) => $.DH, 'billion light-years', { label: 'farthest reach', traps: [[($) => $.H / 978, 'That is upside down. c/H is the distance.'], [($) => $.DH * 2, 'Do the integral of e^(−Ht) from now to for ever. It gives 1/H.']] }),
      pick('a', 'can it arrive?', [['yes', 'Yes', 'The galaxy is nearer than c/H, so the light gains on it.'], ['no', 'No, not in any time', 'The galaxy is beyond c/H. The gap in front of the light grows faster than the light closes it.']], ($) => ($.d < $.DH ? 'yes' : 'no')),
    ],
    hints: ['On the grid light covers c dt/a in each moment.', 'Integrate c e^(−Ht) dt from 0 to ever. Turn 1/H into years with 978/H.'],
    steps: ($) => [String.raw`$\chi = \int_0^\infty c\,e^{-Ht}dt = c/H$`, String.raw`$1/H = 978/${$.H} = ${n3($.DH)}$ billion years, so $\chi = ${n3($.DH)}$ billion light-years`, $.d < $.DH ? `${$.d} is less than that, so the light gets there in the end.` : `${$.d} is more than that. The galaxy is already out of reach, though we can still see its old light.`],
    second: ($) => ({ h: simpson((t) => Math.exp(-t / $.DH), 0, 40 * $.DH, 4000) }),
    cases: known({ H: 65, d: 20, ask: 'in' }, { h: 15.04, a: 'no' }),
  }),
];
