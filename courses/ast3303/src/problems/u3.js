/** Unit 3 bank: the turning disc. `second` finds each number another way. */
import { along, armAngle, haloIn, lap, radiusAt, speedAt, starsIn } from '@flux/subjects/physics/galaxy-disc.js';
import { G_KPC, MYR_PER, bisect, simpson } from '@flux/subjects/physics/galaxy-units.js';
import { choice, inUnit, n3, num, pick, range, say } from './kit.js';

const base = inUnit('u3');
const { sqrt, PI, sin, cos, tan, atan, abs } = Math;
const G = 4.3e-6;
const RAD = PI / 180;
const GSAY = 'Take G = $4.30\\times10^{-6}$ kpc (km/s)² per Sun.';
const KSAY = 'One kpc at 1 km/s takes 978 million years.';
const round = (V, R) => (2 * PI * R * 978) / V;

export const U3 = [
  base('1', '3.1', 'circle', {
    title: 'Mass outside the orbit', kind: 'conceptual',
    vars: { who: choice(['add', 'A round shell of a billion Suns is added far outside a star’s orbit'], ['spread', 'The mass inside a star’s orbit is puffed out. It stays round and stays inside the orbit'], ['in', 'A cloud of a billion Suns settles from far outside to well inside a star’s orbit']) }, at: { who: 'add' },
    text: (T) => `${T.who}. Treat everything as round. What happens to the speed the star needs to stay on its circle?`,
    parts: [pick('a', 'the speed', [
      ['same', 'It stays the same', 'For a round galaxy only the total mass inside the orbit counts.'],
      ['up', 'It goes up', 'More mass inside needs more speed.'],
      ['down', 'It goes down', 'That takes less mass inside the orbit.'],
    ], ($) => ($.who === 'in' ? 'up' : 'same'))],
    hints: ['Ask one question: did the mass inside the circle change?', 'V² = GM(R)/R.'],
    steps: ($) => [{ add: 'The shell lies outside. Its pulls on the star cancel, so nothing changes.', spread: 'The mass inside is the same and still round. So the pull at the orbit is the same.', in: 'Now there is more mass inside the orbit, so the pull and the speed go up.' }[$.who]],
  }),
  base('2', '3.1', 'circle', {
    title: 'Weigh a galaxy with one cloud', level: 1,
    vars: { V: range(120, 280, 20, 'km/s'), R: range(6, 24, 3, 'kpc') }, at: { V: 180, R: 15 },
    text: (T) => `A cloud goes round another galaxy at ${T.V} km/s, ${T.R} kpc from its center. How many Suns are inside its orbit? How long is a lap, in million years? ${GSAY} ${KSAY}`,
    parts: [
      num('M', ($) => ($.V ** 2 * $.R) / G, 'Suns', { label: 'mass inside', traps: [[($) => ($.V * $.R) / G, 'The speed is squared.'], [($) => $.V ** 2 / ($.R * G), 'Multiply by R. A wider orbit at the same speed needs more mass.']] }),
      num('t', ($) => round($.V, $.R), 'million years', { label: 'one lap', traps: [[($) => ($.R * 978) / $.V, 'That is the time to go one radius. A lap is 2πR.']] }),
    ],
    hints: ['M = V²R/G.', 'Time = distance round ÷ speed.'],
    steps: ($) => [String.raw`$M = ${$.V}^2\times${$.R}/(4.30\times10^{-6}) = ${n3(($.V ** 2 * $.R) / G)}$ Suns`, String.raw`$t = 2\pi\times${$.R}\times978/${$.V} = ${n3(round($.V, $.R))}$ million years`],
    second: ($) => { const t = lap($.R, $.V); const w = (2 * PI) / t; return { t, M: (w * MYR_PER) ** 2 * $.R ** 3 / G_KPC }; },
  }),
  base('3', '3.1', 'circle', {
    title: 'Who gets round first?', kind: 'conceptual',
    vars: { kind: choice(['flat', 'a spiral galaxy with a flat rotation curve'], ['sun', 'the Solar System']) }, at: { kind: 'flat' },
    text: (T) => `In ${T.kind}, body B orbits twice as far out as body A. How do their laps compare?`,
    parts: [pick('a', 'the lap of B is', [
      ['two', 'Twice as long', 'That is what equal speeds give: twice the way round.'],
      ['more', 'Longer than twice', 'B has farther to go and also moves more slowly.'],
      ['same', 'The same', 'That happens when a thing turns as one piece, like a wheel.'],
    ], ($) => ($.kind === 'flat' ? 'two' : 'more'))],
    hints: ['Compare the way round, then the speeds.', 'Round one central mass, speed falls as 1/√R.'],
    steps: ($) => [$.kind === 'flat' ? 'The speeds are equal and the way round is twice as long. So the lap takes twice as long.' : String.raw`The way is twice as long and the speed is lower by $\sqrt2$. The lap takes $2\sqrt2 = 2.83$ times as long.`],
  }),
  base('4', '3.1', 'circle', {
    title: 'Counting galactic years', level: 1,
    vars: { age: choice([4.6, 'The Sun is 4.6 billion years old'], [0.23, 'The first dinosaurs lived about 0.23 billion years ago'], [0.066, 'The last large dinosaurs died 0.066 billion years ago'], [3.5, 'Life on Earth is at least 3.5 billion years old']) }, at: { age: 4.6 },
    text: (T) => `${T.age}. The Sun goes round the center at 230 km/s on a circle of 8.2 kpc. ${KSAY} How many million years is one lap? How many laps has the Sun made in that time?`,
    parts: [
      num('t', () => round(230, 8.2), 'million years', { label: 'one lap', traps: [[() => (8.2 * 978) / 230, 'That is the time to go one radius. A lap is 2πR.'], [() => (2 * PI * 8.2 * 978 * 230), 'Divide by the speed.']] }),
      num('n', ($) => ($.age * 1000) / round(230, 8.2), 'laps', { label: 'laps' }),
    ],
    hints: ['The way round is 2π × 8.2 kpc.', 'Put the age in million years before you divide.'],
    steps: ($) => [String.raw`$t = 2\pi\times8.2\times978/230 = ${n3(round(230, 8.2))}$ million years`, String.raw`$${$.age * 1000}/${n3(round(230, 8.2))} = ${n3(($.age * 1000) / round(230, 8.2))}$ laps`],
    second: ($) => { const perMyr = 230 / (8.2 * MYR_PER) / (2 * PI); return { t: 1 / perMyr, n: $.age * 1000 * perMyr }; },
  }),
  base('5', '3.2', 'dark', {
    title: 'Past the last star', kind: 'conceptual', level: 2,
    text: () => 'Radio astronomers follow cold hydrogen out to twice the radius where the stars of a galaxy end. The speed stays the same all the way. What does that say about the mass inside each circle?',
    parts: [pick('a', 'the mass inside', [
      ['grow', 'It keeps growing in step with the radius, past the end of the starlight', 'M = V²R/G. With V fixed, twice the radius holds twice the mass.'],
      ['stop', 'It stopped growing where the stars stopped', 'Then the speed would fall as 1/√R beyond that point.'],
      ['thin', 'It falls, because the disc thins out', 'The mass inside a larger circle cannot be less than inside a smaller one.'],
      ['gas', 'It is all hydrogen, and we have seen it', 'The hydrogen can be weighed from its radio light. It is far too little.'],
    ], 'grow')],
    hints: ['Put a constant V into M = V²R/G.', 'What would a curve look like if the mass had run out?'],
    steps: () => [String.raw`$M(R) = V^2R/G\propto R$ when $V$ is constant.`, 'So there is mass out where there is no starlight.'],
  }),
  base('6', '3.2', 'dark', {
    title: 'What we see against what it takes', level: 2,
    vars: { Ms: choice([2e10, '20'], [4e10, '40'], [6e10, '60'], [8e10, '80']), V: range(180, 260, 20, 'km/s'), R: range(15, 30, 5, 'kpc') }, at: { Ms: 4e10, V: 200, R: 20 },
    valid: ($) => 1 - $.Ms / (($.V ** 2 * $.R) / G) > 0.35,
    text: (T) => `The stars and gas of a spiral add up to ${T.Ms} billion Suns. Hydrogen ${T.R} kpc out goes round at ${T.V} km/s. How fast would it go if stars and gas were all there is? What percent of the mass inside its orbit is dark? ${GSAY}`,
    parts: [
      num('V', ($) => sqrt((G * $.Ms) / $.R), 'km/s', { label: 'speed from what we see', traps: [[($) => (G * $.Ms) / $.R, 'That is V². Take the root.']] }),
      num('f', ($) => 100 * (1 - ($.Ms * G) / ($.V ** 2 * $.R)), 'percent', { label: 'dark share', traps: [[($) => (100 * ($.Ms * G)) / ($.V ** 2 * $.R), 'That is the share we can see. The rest is dark.'], [($) => 100 * (1 - sqrt((G * $.Ms) / $.R) / $.V), 'Mass goes as the square of the speed. Compare masses.']] }),
    ],
    hints: ['V = √(GM/R) with the seen mass.', 'The full mass comes from the measured speed: V²R/G.'],
    steps: ($) => [String.raw`Seen mass alone: $\sqrt{4.30\times10^{-6}\times${n3($.Ms)}/${$.R}} = ${n3(sqrt((G * $.Ms) / $.R))}$ km/s`, String.raw`Full mass: $${$.V}^2\times${$.R}/(4.30\times10^{-6}) = ${n3(($.V ** 2 * $.R) / G)}$ Suns`, String.raw`Dark share: $1-${n3($.Ms)}/${n3(($.V ** 2 * $.R) / G)} = ${n3(1 - ($.Ms * G) / ($.V ** 2 * $.R))}$`],
    second: ($) => { const v = bisect((x) => (x * x * $.R) / G_KPC - $.Ms, 1, 1000, 100); return { V: v, f: 100 * (1 - (v / $.V) ** 2) }; },
  }),
  base('7', '3.2', 'dark', {
    title: 'A ring of almost nothing', level: 3,
    vars: { V: range(160, 260, 20, 'km/s'), a: range(10, 20, 5, 'kpc'), k: choice([1.5, 'one and a half times'], [2, 'twice'], [3, 'three times']), L: choice([5e9, '5'], [1e10, '10'], [2e10, '20']) },
    derive: ($) => ({ b: $.a * $.k }), at: { V: 220, a: 15, k: 2, L: 1e10 },
    text: (T, $) => `A spiral turns at ${T.V} km/s both at ${T.a} kpc and at ${n3($.b)} kpc. How much mass lies between those two distances? The starlight from between them is that of ${T.L} billion Suns. How many Suns of mass is that for each Sun of light? ${GSAY}`,
    parts: [
      num('M', ($) => ($.V ** 2 * $.a * ($.k - 1)) / G, 'Suns', { label: 'mass between', traps: [[($) => ($.V ** 2 * $.a * $.k) / G, 'That is all the mass inside the outer circle. Take off what is inside the inner one.'], [($) => ($.V * $.a * ($.k - 1)) / G, 'The speed is squared.']] }),
      num('x', ($) => ($.V ** 2 * $.a * ($.k - 1)) / G / $.L, 'Suns of mass for each Sun of light', { label: 'mass for light' }),
    ],
    hints: ['Find the mass inside each circle, then subtract.', 'Divide mass by light. A mix of ordinary stars gives a few.'],
    steps: ($) => { const M = ($.V ** 2 * $.a * ($.k - 1)) / G; return [String.raw`$M = \frac{V^2}{G}(R_2-R_1) = \frac{${$.V}^2\times${n3($.a * ($.k - 1))}}{4.30\times10^{-6}} = ${n3(M)}$ Suns`, String.raw`$${n3(M)}/${n3($.L)} = ${n3(M / $.L)}$`, 'A mix of ordinary stars gives a few Suns of mass for each Sun of light. This is more, so most of it is not stars.']; },
    second: ($) => { const M = simpson((r) => (4 * PI * r * r * $.V ** 2) / (4 * PI * G_KPC * r * r), $.a, $.a * $.k, 50); return { M, x: M / $.L }; },
  }),
  base('8', '3.2', 'dark', {
    title: 'Add a halo', level: 3, lab: 'spin',
    vars: { R: range(6, 18, 3, 'kpc'), h: choice([0.5, 'a'], [1, 'b'], [1.5, 'c'], [0.3, 'd']), st: choice([0.5, 'a'], [1, 'b'], [1.5, 'c']) }, at: { R: 12, h: 0.5, st: 1 },
    text: (T, $) => `A galaxy has ${say(starsIn($.R, $.st) / 1e9)} billion Suns of stars and gas inside ${T.R} kpc, and ${say(haloIn($.R, $.h) / 1e9)} billion Suns of dark matter. Treat both as round. How fast does a star at ${T.R} kpc go round? What percent of the mass inside its orbit is dark? ${GSAY}`,
    parts: [
      num('V', ($) => sqrt((G_KPC * (starsIn($.R, $.st) + haloIn($.R, $.h))) / $.R), 'km/s', { label: 'speed', traps: [[($) => sqrt((G * starsIn($.R, $.st)) / $.R) + sqrt((G * haloIn($.R, $.h)) / $.R), 'Speeds do not add. Add the masses, then take the root.'], [($) => sqrt((G * starsIn($.R, $.st)) / $.R), 'The dark matter pulls too.']] }),
      num('f', ($) => (100 * haloIn($.R, $.h)) / (starsIn($.R, $.st) + haloIn($.R, $.h)), 'percent', { label: 'dark share', traps: [[($) => (100 * haloIn($.R, $.h)) / starsIn($.R, $.st), 'Divide by all the mass, not by the stars alone.']] }),
    ],
    hints: ['Gravity adds up by mass.', 'V² = G(M₁ + M₂)/R. So V² adds, and V does not.'],
    steps: ($) => { const [a, b] = [starsIn($.R, $.st), haloIn($.R, $.h)]; return [String.raw`Total: $${n3(a + b)}$ Suns`, String.raw`$V = \sqrt{4.30\times10^{-6}\times${n3(a + b)}/${$.R}} = ${n3(sqrt((G * (a + b)) / $.R))}$ km/s`, String.raw`Dark: $${n3(b)}/${n3(a + b)} = ${n3(b / (a + b))}$`]; },
    sim: { scenario: 'sun', setup(s, $) { s.R = $.R; s.halo = $.h; s.stars = $.st; }, read: (c) => ({ V: c.V, f: 100 * c.dark }) },
    variety: 'Some versions are mostly stars and some mostly dark.',
    second: ($) => { const [a, b] = [speedAt($.R, $.st, 0), speedAt($.R, 0, $.h)]; const v2 = a * a + b * b; return { V: sqrt(v2), f: (100 * b * b) / v2 }; },
  }),
  base('9', '3.3', 'radial', {
    title: 'What will the dish read?', level: 2, lab: 'sightline',
    vars: { l: choice([20, '20'], [40, '40'], [60, '60'], [110, '110'], [150, '150']), d: range(2, 9, 1, 'kpc') }, at: { l: 40, d: 5 },
    valid: ($) => abs(along($.l, $.d)) > 12,
    text: (T) => `A gas cloud lies ${T.d} kpc away, in the disc, ${T.l}° from the center on the side the Sun is moving toward. The Sun is 8.2 kpc from the center. Everything goes round at 230 km/s. How far is the cloud from the center? What speed away from us does a radio dish read? Give it a minus sign if the cloud comes closer.`,
    parts: [
      num('R', ($) => radiusAt($.l, $.d), 'kpc', { label: 'cloud to center', traps: [[($) => abs(8.2 - $.d), 'That holds only straight toward the center. Use the triangle.']] }),
      num('v', ($) => along($.l, $.d), 'km/s', { label: 'speed away', traps: [[($) => 230 * (8.2 / radiusAt($.l, $.d)) * sin($.l * RAD), 'That is the cloud’s share. We are moving too: take off V sin ℓ.'], [($) => 230 * (8.2 / radiusAt($.l, $.d) - 1), 'Times sin ℓ: only the part along the line counts.']] }),
    ],
    hints: ['R² = R₀² + d² − 2R₀d cos ℓ.', 'v = V(R₀/R − 1) sin ℓ. Outside our orbit the bracket is negative.'],
    steps: ($) => { const R = radiusAt($.l, $.d); return [String.raw`$R^2 = 8.2^2+${$.d}^2-2\times8.2\times${$.d}\cos${$.l}^\circ = ${n3(R * R)}$, so $R = ${n3(R)}$ kpc`, String.raw`$v = 230\left(\frac{8.2}{${n3(R)}}-1\right)\sin${$.l}^\circ = ${n3(along($.l, $.d))}$ km/s`]; },
    sim: { scenario: 'near', setup(s, $) { s.l = $.l; s.d = $.d; }, read: (c) => ({ R: c.R, v: c.v }) },
    variety: 'Clouds fall inside and outside our orbit, so the sign changes.',
    // Let both go round for a moment and measure how the gap between them grows.
    second: ($) => { const R = radiusAt($.l, $.d); const a = Math.atan2($.d * sin($.l * RAD), 8.2 - $.d * cos($.l * RAD)); const gap = (t) => { const [p, q] = [(230 * t) / 8.2, a + (230 * t) / R]; return Math.hypot(R * cos(q) - 8.2 * cos(p), R * sin(q) - 8.2 * sin(p)); }; const e = 1e-5; return { R: Math.hypot($.d * sin($.l * RAD), 8.2 - $.d * cos($.l * RAD)), v: (gap(e) - gap(-e)) / (2 * e) }; },
  }),
  base('10', '3.3', 'radial', {
    title: 'Red or blue?', kind: 'conceptual', level: 2,
    vars: { where: choice(['inahead', 'closer to the center than we are, on the side we are moving toward'], ['inbehind', 'closer to the center than we are, on the side we are moving away from'], ['outahead', 'farther from the center than we are, ahead of us on the side we are moving toward']) }, at: { where: 'inahead' },
    text: (T) => `All gas in the disc goes round at the same speed in km/s. A cloud on the near side of the disc is ${T.where}. Does the gap between us grow or shrink?`,
    parts: [pick('a', 'the gap', [
      ['grow', 'It grows: the line is shifted to the red', 'The cloud pulls away from us.'],
      ['shrink', 'It shrinks: the line is shifted to the blue', 'One of us is catching up with the other.'],
      ['none', 'It stays the same', 'That happens at our own distance from the center, or straight toward it.'],
    ], ($) => ($.where === 'inahead' ? 'grow' : 'shrink'))],
    hints: ['At equal speeds, the one on the smaller circle gets round first.', 'Decide who is ahead. Then decide who is gaining.'],
    steps: ($) => [{ inahead: 'The inner cloud turns through its circle faster, and it is ahead. It draws away.', inbehind: 'The inner cloud is behind us and turns faster. It catches up, so the gap shrinks.', outahead: 'The outer cloud is ahead and turns more slowly. We catch it up, so the gap shrinks.' }[$.where]],
  }),
  base('11', '3.3', 'radial', {
    title: 'The inner curve from one direction', level: 3,
    vars: { l: choice([20, '20'], [30, '30'], [40, '40'], [50, '50'], [60, '60']), x: range(-12, 12, 6) },
    derive: ($) => ({ top: Math.round(230 * (1 - sin($.l * RAD)) + $.x) }), at: { l: 40, x: -12 },
    text: (T, $) => `You point a dish ${T.l}° from the center, along the disc, and look at all the hydrogen on that line. The highest speed away from us is ${$.top} km/s. The Sun is 8.2 kpc out and goes at 230 km/s. How far from the center is the gas with that speed? How fast does it go round?`,
    parts: [
      num('R', ($) => 8.2 * sin($.l * RAD), 'kpc', { label: 'its distance from the center', traps: [[($) => 8.2 * cos($.l * RAD), 'That is its distance from us. The closest point to the center is R₀ sin ℓ.']] }),
      num('V', ($) => $.top + 230 * sin($.l * RAD), 'km/s', { label: 'its speed', traps: [[($) => $.top, 'That is the speed against us. Add our own motion along the line.'], [($) => $.top + 230, 'Only part of our motion is along the line: 230 sin ℓ.']] }),
    ],
    hints: ['The highest speed comes from where the line passes closest to the center.', 'There the gas moves straight along the line. Add back the Sun’s part, V₀ sin ℓ.'],
    steps: ($) => [String.raw`$R = 8.2\sin${$.l}^\circ = ${n3(8.2 * sin($.l * RAD))}$ kpc`, String.raw`$V = ${$.top}+230\sin${$.l}^\circ = ${n3($.top + 230 * sin($.l * RAD))}$ km/s`, 'Repeat this for many directions and you have the rotation curve inside our orbit.'],
    second: ($) => { let R = 99; for (let d = 0; d < 9; d += 0.0005) R = Math.min(R, radiusAt($.l, d)); return { R, V: $.top + along($.l, 1e-9) + (230 * R) / 8.2 }; },
  }),
  base('12', '3.3', 'radial', {
    title: 'Near or far?', level: 3,
    vars: { l: choice([20, '20'], [30, '30'], [40, '40']), R: range(5.5, 7.5, 0.5, 'kpc'), w: choice(['wide', 'looks wide, far wider than clouds of its kind do at the center’s distance'], ['small', 'looks small, smaller than clouds of its kind do at the center’s distance']) }, at: { l: 40, R: 6, w: 'wide' },
    text: (T) => `A cloud’s speed shows that it is ${T.R} kpc from the center. It lies ${T.l}° from the center along the disc. The Sun is 8.2 kpc out. Find the two distances from us that fit. The cloud ${T.w}. Which distance do you choose?`,
    parts: [
      num('n', ($) => 8.2 * cos($.l * RAD) - sqrt($.R ** 2 - (8.2 * sin($.l * RAD)) ** 2), 'kpc', { label: 'near distance', traps: [[($) => 8.2 - $.R, 'That holds only in the direction of the center.']] }),
      num('f', ($) => 8.2 * cos($.l * RAD) + sqrt($.R ** 2 - (8.2 * sin($.l * RAD)) ** 2), 'kpc', { label: 'far distance', traps: [[($) => 8.2 + $.R, 'That holds only in the direction of the center.']] }),
      pick('a', 'you choose', [['near', 'The near one', 'For one kind of cloud, looking larger means being closer.'], ['far', 'The far one', 'For one kind of cloud, looking smaller means being farther.']], ($) => ($.w === 'wide' ? 'near' : 'far')),
    ],
    hints: ['R² = R₀² + d² − 2R₀d cos ℓ is a quadratic in d.', 'Halfway between the two lies the corner of the line, at R₀ cos ℓ.'],
    steps: ($) => { const [b, q] = [8.2 * cos($.l * RAD), sqrt($.R ** 2 - (8.2 * sin($.l * RAD)) ** 2)]; return [String.raw`The corner: $8.2\cos${$.l}^\circ = ${n3(b)}$ kpc from us, and $8.2\sin${$.l}^\circ = ${n3(8.2 * sin($.l * RAD))}$ kpc from the center`, String.raw`Half the gap: $\sqrt{${$.R}^2-${n3(8.2 * sin($.l * RAD))}^2} = ${n3(q)}$ kpc`, String.raw`$d = ${n3(b)}\mp${n3(q)}$: ${n3(b - q)} or ${n3(b + q)} kpc`, $.w === 'wide' ? 'It looks wide, so take the near one.' : 'It looks small, so take the far one.']; },
    second: ($) => { const c = 8.2 * cos($.l * RAD); const f = (d) => radiusAt($.l, d) - $.R; return { n: bisect(f, 0, c, 80), f: bisect(f, c, 30, 80) }; },
  }),
  base('13', '3.3', 'radial', {
    title: 'Down one line of sight', kind: 'conceptual',
    text: () => 'You point a radio dish straight at the center of the Galaxy. Clouds lie at many distances along that line, all on circles. What do their speeds tell you about where they are?',
    parts: [pick('a', 'the speeds', [
      ['none', 'Nothing, because all of them read zero', 'Every cloud on that line crosses it at a right angle.'],
      ['order', 'The fastest is nearest the center', 'They do go round quickly, but across your line of sight.'],
      ['far', 'The far ones read the highest speed', 'Beyond the center they also move across the line.'],
    ], 'none')],
    hints: ['Draw a circle round the center, and mark where your line cuts it.', 'Which way does a cloud move at that point?'],
    steps: () => [String.raw`$\sin\ell = 0$, so $v = 0$ for every $R$. The map of the disc has a blank wedge there, and another straight behind us.`],
  }),
  base('14', '3.4', 'winding', {
    title: 'Winding up', level: 2, lab: 'arms',
    vars: { i0: choice([15, '15'], [25, '25'], [35, '35']), t: range(300, 2000, 100, 'million years') }, at: { i0: 25, t: 500 },
    text: (T) => `Arms are painted on a disc that turns at 230 km/s everywhere. They start with a pitch of ${T.i0}°. After ${T.t} million years, how many laps has the Sun made, at 8.2 kpc? What is the pitch of the arms there, in degrees? ${KSAY}`,
    parts: [
      num('n', ($) => (230 * $.t) / (978 * 8.2) / (2 * PI), 'laps', { label: 'laps', traps: [[($) => (230 * $.t) / (978 * 8.2), 'That is the angle in radians. A lap is 2π of them.']] }),
      num('i', ($) => atan(1 / (1 / tan($.i0 * RAD) + (230 * $.t) / (978 * 8.2))) / RAD, 'degrees', { label: 'pitch', tol: 0.03, traps: [[($) => $.i0 / (1 + (230 * $.t) / (978 * 8.2)), 'The pitch itself does not go down in step. Work with the cotangent.'], [($) => atan((978 * 8.2) / (230 * $.t)) / RAD, 'Add the cotangent the arms began with.']] }),
    ],
    hints: ['The angle turned is Vt/R, in radians. Use 978 for the units.', 'cot i = cot i₀ + Vt/R.'],
    steps: ($) => { const a = (230 * $.t) / (978 * 8.2); const c = 1 / tan($.i0 * RAD); return [String.raw`$Vt/R = 230\times${$.t}/(978\times8.2) = ${n3(a)}$ radians, or ${n3(a / (2 * PI))} laps`, String.raw`$\cot i = ${n3(c)}+${n3(a)} = ${n3(c + a)}$`, String.raw`$i = ${n3(atan(1 / (c + a)) / RAD)}^\circ$`]; },
    sim: { scenario: 'start', setup(s, $) { s.t = $.t; s.i0 = $.i0; }, read: (c) => ({ n: c.turns, i: c.pitch }) },
    variety: 'Loose and tight starts end nearly alike.',
    second: ($) => { const e = 1e-4; const slope = -(armAngle($.i0, $.t, 8.2 * (1 + e)) - armAngle($.i0, $.t, 8.2 * (1 - e))) / (2 * e); return { n: $.t / lap(8.2, 230), i: atan(1 / slope) / RAD }; },
  }),
  base('15', '3.4', 'winding', {
    title: 'The jam on the highway', kind: 'conceptual',
    text: () => 'In a traffic jam the crowd creeps along while cars drive into the back of it and out of the front. What is the same about a spiral arm, if it is a density wave?',
    parts: [pick('a', 'what is the same', [
      ['pass', 'Stars and gas pass through the arm, which has its own speed', 'The crowd lasts. Its members change.'],
      ['stuck', 'Stars that enter the arm stay in it', 'Cars leave the front of the jam. Stars leave the arm.'],
      ['slow', 'The arm is at rest and the disc turns past it', 'The jam moves too. The pattern turns at its own steady rate.'],
      ['hit', 'Stars run into each other there', 'Stars are much too far apart for that, even in an arm.'],
    ], 'pass')],
    hints: ['Follow one car. Then follow the jam.', 'Is the arm a set of stars or a place?'],
    steps: () => ['Follow one star: it comes into the arm, slows a little in the crowd, and leaves. Follow the arm: it keeps its shape and turns at one rate.'],
  }),
  base('16', '3.4', 'winding', {
    title: 'Keeping step', level: 2,
    variety: 'Inside the matching circle the star is faster. Outside it the arm is.',
    vars: { V: range(180, 260, 20, 'km/s'), op: choice([20, '20'], [25, '25'], [40, '40'], [50, '50']), at: choice([0.5, 'half'], [2, 'twice'], [0.7, '0.7 times'], [1.5, 'one and a half times']) }, at: { V: 220, op: 20, at: 0.5 },
    text: (T) => `A spiral has a flat rotation curve at ${T.V} km/s. Its pattern turns at ${T.op} km/s for each kpc. At what radius do stars keep step with the arms? A star orbits at ${T.at} that radius. Does it overtake the arms, or do they overtake it?`,
    parts: [
      num('R', ($) => $.V / $.op, 'kpc', { label: 'in step at', traps: [[($) => $.op / $.V, 'Turn it over: R = V/Ω.'], [($) => $.V / ($.op * 2 * PI), 'Both rates are in km/s per kpc. No 2π is needed.']] }),
      pick('a', 'at the star', [['star', 'The star overtakes the arms', 'Inside the matching radius V/R is larger than the pattern’s rate.'], ['arm', 'The arms overtake the star', 'Outside the matching radius V/R is smaller than the pattern’s rate.']], ($) => ($.at < 1 ? 'star' : 'arm')),
    ],
    hints: ['Set V/R equal to the pattern’s rate.', 'Closer in, V/R is larger.'],
    steps: ($) => [String.raw`$R = ${$.V}/${$.op} = ${n3($.V / $.op)}$ kpc`, String.raw`The star turns at $${$.V}/${n3(($.V / $.op) * $.at)} = ${n3($.op / $.at)}$ km/s per kpc, and the arms at $${$.op}$.`],
    second: ($) => ({ R: bisect((r) => lap(r, $.V) - (2 * PI * MYR_PER) / $.op, 0.1, 100, 100) }),
  }),
  base('17', '3.4', 'winding', {
    title: 'How often do we cross an arm?', level: 3,
    vars: { op: choice([18, '18'], [20, '20'], [22, '22'], [35, '35']), m: choice([2, 'two'], [4, 'four']) }, at: { op: 20, m: 2 },
    text: (T) => `The Sun goes round at 230 km/s, 8.2 kpc from the center. Suppose the Galaxy has ${T.m} arms, evenly spaced, and the pattern turns at ${T.op} km/s per kpc. How much faster or slower than the pattern does the Sun turn, in km/s per kpc? Give a positive number. How many million years pass between one arm and the next? One kpc at 1 km/s takes 978 million years.`,
    parts: [
      num('d', ($) => abs(230 / 8.2 - $.op), 'km/s per kpc', { label: 'difference', traps: [[() => 230 / 8.2, 'That is the Sun’s own rate. Compare it with the pattern.']] }),
      num('t', ($) => ((2 * PI) / $.m) * (978 / abs(230 / 8.2 - $.op)), 'million years', { label: 'arm to arm', tol: 0.03, traps: [[($) => (2 * PI * 978) / abs(230 / 8.2 - $.op), 'That is a full turn against the pattern. The next arm comes sooner.'], [($) => ((2 * PI) / $.m) * (978 / (230 / 8.2)), 'Use the difference of the two rates: the arms move too.']] }),
    ],
    hints: ['The Sun’s rate is V/R.', 'Arms are 2π/m apart in angle.', 'Time = angle ÷ difference of rates, times 978.'],
    steps: ($) => { const W = 230 / 8.2; const d = abs(W - $.op); return [String.raw`Sun: $230/8.2 = ${n3(W)}$ km/s per kpc`, String.raw`Difference: $${n3(d)}$`, String.raw`$t = \frac{2\pi/${$.m}}{${n3(d)}}\times978 = ${n3(((2 * PI) / $.m) * (978 / d))}$ million years`]; },
    second: ($) => { const [a, b] = [1 / lap(8.2, 230), $.op / (2 * PI * MYR_PER)]; return { d: abs(a - b) * 2 * PI * MYR_PER, t: 1 / ($.m * abs(a - b)) }; },
  }),
  base('18', '3.4', 'winding', {
    title: 'Blue arms', kind: 'conceptual',
    text: () => 'Photographs show blue arms on a yellower disc. Yet there are nearly as many stars between the arms as in them. Why are the arms blue?',
    parts: [pick('a', 'the reason', [
      ['short', 'Blue stars are born in the squeezed gas of an arm and die before they travel far', 'They live a few million years. A lap takes hundreds of millions.'],
      ['move', 'Blue stars are heavy, so they sink into the arms', 'All stars orbit alike, whatever they weigh.'],
      ['shift', 'The arms come toward us, which shifts their light to the blue', 'Half of the disc comes closer and half recedes. The color of both arms is the same.'],
      ['dust', 'Dust between the arms turns the light yellow', 'Dust gathers in the arms, and it would redden them.'],
    ], 'short')],
    hints: ['How long does a blue star live, and how long is a lap?', 'Where does gas get squeezed?'],
    steps: () => ['A star that lives 5 million years covers a fortieth of a lap or less. So where you see blue stars, stars have only now formed.'],
  }),
  base('19', '3.4', 'winding', {
    title: 'How far from its birthplace?', level: 2,
    vars: { R: range(4, 7, 1, 'kpc'), t: choice([3, '3'], [5, '5'], [10, '10'], [100, '100']) }, at: { R: 5, t: 5 },
    text: (T) => `A star forms in a spiral arm, ${T.R} kpc from the center. The disc turns at 230 km/s. The arms turn as one piece, at 25 km/s for each kpc. The star lives ${T.t} million years. How fast does it pull ahead of the arm, in km/s? How far ahead is it when it dies, in parsecs? One pc at 1 km/s takes 0.978 million years.`,
    parts: [
      num('v', ($) => 230 - 25 * $.R, 'km/s', { label: 'speed past the arm', traps: [[() => 230, 'The arm moves too, at 25R.'], [() => 230 - 25, 'The arm’s speed here is 25 times R.']] }),
      num('d', ($) => ((230 - 25 * $.R) * $.t) / 0.978, 'pc', { label: 'distance ahead', traps: [[($) => (230 * $.t) / 0.978, 'That is how far it goes in all. The arm follows it.']] }),
    ],
    hints: ['The arm moves at 25 × R at this distance.', 'Distance = speed × time ÷ 0.978.'],
    steps: ($) => [String.raw`Arm: $25\times${$.R} = ${25 * $.R}$ km/s. The star gains $${230 - 25 * $.R}$ km/s.`, String.raw`$${230 - 25 * $.R}\times${$.t}/0.978 = ${n3(((230 - 25 * $.R) * $.t) / 0.978)}$ pc`, $.t <= 5 ? 'An arm is some hundreds of parsecs wide, so the star dies in it or close to it.' : 'This star gets clear of the arm. Long-lived stars end up everywhere.'],
    second: ($) => { const w = (230 / $.R - 25) / (1000 * MYR_PER) * 1000; return { v: w * $.R * MYR_PER, d: w * $.t * $.R * 1000 }; },
  }),
  base('20', '3.5', 'dark', {
    title: 'Ruling things out', kind: 'conceptual', level: 2,
    vars: { what: choice(['dust', 'dust'], ['hot', 'hot gas at a few million kelvin'], ['cold', 'cold atomic hydrogen']) }, at: { what: 'dust' },
    text: (T) => `Someone says that the dark halo is ${T.what}, enough of it to outweigh the stars. What speaks against it most directly?`,
    parts: [pick('a', 'the evidence', [
      ['dust', 'We would see distant galaxies dimmed and reddened, and the halo would glow in the infrared', 'That much dust would hide the sky.'],
      ['hot', 'The halo would shine brightly in X-rays', 'Gas at millions of degrees gives X-rays. We see some, far too little.'],
      ['cold', 'The halo would shine at 21 cm', 'Radio dishes weigh it by that line. There is far too little.'],
      ['time', 'The Galaxy is not old enough to have any', 'It is old enough to have dust, cold gas and hot gas. It has some of each, far too little.'],
    ], ($) => $.what)],
    hints: ['Each kind of ordinary matter gives itself away somewhere in the spectrum.', 'Recall Unit 2: how do we see each of them?'],
    steps: ($) => [{ dust: 'Dust blocks starlight and glows in the infrared. The sky away from the disc is clear.', hot: 'Hot gas shines in X-rays.', cold: 'Cold atomic hydrogen shines at 21 cm.' }[$.what], 'So the halo is none of the matter we know how to look for.'],
  }),
  base('21', '3.5', 'dark', {
    title: 'Thin, but everywhere', level: 2,
    vars: { r: range(10, 100, 10, 'pc') }, at: { r: 50 },
    variety: 'The sphere grows until its dark matter outweighs a small cluster.',
    text: (T) => `Near the Sun there is 0.0088 Suns of dark matter in each cubic parsec, and about 0.10 Suns of stars and gas. How many Suns of dark matter are within ${T.r} pc of us? What percent of all the mass there is dark?`,
    parts: [
      num('M', ($) => 0.0088 * (4 / 3) * PI * $.r ** 3, 'Suns', { label: 'dark matter', traps: [[($) => 0.0088 * PI * $.r ** 2, 'Use the volume of a ball, (4/3)πr³.'], [($) => 0.1 * (4 / 3) * PI * $.r ** 3, 'That is the stars and gas.']] }),
      num('p', () => (100 * 0.0088) / 0.1088, 'percent', { label: 'dark share', traps: [[() => 8.8, 'Divide by all the mass: dark and ordinary together.']] }),
    ],
    hints: ['Mass = density × volume.', 'Share = dark ÷ (dark + ordinary). The volume cancels.'],
    steps: ($) => [String.raw`Volume: $\frac43\pi\times${$.r}^3 = ${n3((4 / 3) * PI * $.r ** 3)}$ pc³`, String.raw`Dark matter: $${n3(0.0088 * (4 / 3) * PI * $.r ** 3)}$ Suns`, String.raw`Share: $0.0088/0.1088 = 0.081$`, 'In the thin disc, ordinary matter wins. The halo is round and fills far more space, so over the whole Galaxy dark matter wins.'],
    second: ($) => { const M = simpson((x) => 4 * PI * x * x * 0.0088, 0, $.r, 20); return { M, p: (100 * M) / (M + simpson((x) => 4 * PI * x * x * 0.1, 0, $.r, 20)) }; },
  }),
  base('22', '3.5', 'dark', {
    title: 'What the Bullet Cluster shows', kind: 'conceptual', level: 2,
    text: () => 'Two clusters of galaxies passed through each other. Most of their ordinary matter was hot gas, and it stayed in the middle. The bending of light shows most of the mass off to the two sides, with the galaxies. Why is that hard to explain by changing the law of gravity alone?',
    parts: [pick('a', 'because', [
      ['place', 'A new law would still center the bending on the ordinary matter, which is in the middle', 'Most simple changes make the seen matter pull harder. They do not move the pull to an empty place.'],
      ['weak', 'The gas is too hot to have gravity', 'Hot gas has mass and pulls like anything else.'],
      ['light', 'Light is not bent by gravity', 'It is. That is how the mass was mapped.'],
      ['gal', 'The galaxies hold most of the ordinary matter', 'The gas outweighs the stars in a cluster.'],
    ], 'place')],
    hints: ['Where is most of the ordinary matter now? Where is most of the pull?', 'Would a stronger pull from the gas move the bending to the sides?'],
    steps: () => ['The gas was slowed by the other cluster’s gas. Something else, with most of the mass, went on without slowing. Matter that hardly touches anything does that.'],
  }),
];
