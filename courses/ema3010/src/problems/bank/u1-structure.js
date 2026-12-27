/**
 * Unit 1 bank, chapters 1.3 (packing), 1.4 (planes and directions) and 1.5 (X-rays): the problems added with the
 * rebuilt unit. See u1.js for the first ten.
 */
import { CENTRES, NA, STRUCTURES, crystal, plane, planeByVectors } from '@flux/subjects/matsci/crystal.js';
import { LAMBDA, extraPathByRays, peaksClosed } from '@flux/subjects/matsci/xrd.js';
import { choice, kase, num, problem, range, sym } from '../kit.js';

const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
const base = (ch, topics, principles, lab) => ({ exam: 'u1', ch, topics, principles, ...(lab ? { lab, src: 'Flux, written for its lab' } : { src: 'Flux' }) });
const PACK = ['1.3', ['crystal'], ['packing']];
const PLANE = ['1.4', ['planes'], ['planes']];
const XRAY = ['1.5', ['diffraction'], ['diffraction']];
const { PI, abs, acos, asin, hypot, sin, sqrt } = Math;
const deg = (x) => (x * 180) / PI;
const digits = (s) => s.split('').map(Number);
const FULL = { sc: 'simple cubic', bcc: 'body-centred cubic', fcc: 'face-centred cubic' };
/** The shortest distance between two atoms of the lattice, found by listing neighbours. */
const nearest = (st) => { let d = 9; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const b of CENTRES[st]) { const q = hypot(x + b[0], y + b[1], z + b[2]); if (q > 0 && q < d) d = q; } return d; };
const root = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };

/** Radius (nm), molar mass, measured density and structure, for telling a structure from a density. */
const UNKNOWN = {
  fe: { R: 0.1241, A: 55.85, rho: 7.87, st: 'bcc' }, cu: { R: 0.1278, A: 63.55, rho: 8.96, st: 'fcc' }, al: { R: 0.1431, A: 26.98, rho: 2.7, st: 'fcc' },
  w: { R: 0.1371, A: 183.84, rho: 19.25, st: 'bcc' }, ag: { R: 0.1445, A: 107.87, rho: 10.49, st: 'fcc' }, cr: { R: 0.1249, A: 52, rho: 7.19, st: 'bcc' },
};
const UN = Object.entries(UNKNOWN).map(([k, m]) => [k, `R = ${m.R} nm, molar mass ${m.A} g/mol and measured density ${m.rho} g/cm³`]);
const asBcc = ($) => crystal({ structure: 'bcc', R: UNKNOWN[$.metal].R, A: UNKNOWN[$.metal].A }).density;

const CUT = { 210: 'a₁ at ½ and a₂ at 1, and never meets a₃', 201: 'a₁ at ½ and a₃ at 1, and never meets a₂', 310: 'a₁ at ⅓ and a₂ at 1, and never meets a₃', 211: 'a₁ at ½, a₂ at 1 and a₃ at 1', 311: 'a₁ at ⅓, a₂ at 1 and a₃ at 1', 321: 'a₁ at ⅓, a₂ at ½ and a₃ at 1' };
const hkl = (s) => `(${digits(s).join(' ')})`;
const dOf = ($) => plane({ structure: 'sc', a: $.a, h: digits($.hkl)[0], k: digits($.hkl)[1], l: digits($.hkl)[2] }).d;
const SHEET = { f111: ['fcc', '111'], f100: ['fcc', '100'], f110: ['fcc', '110'], b110: ['bcc', '110'], b100: ['bcc', '100'] };
const sheet = ($) => { const [structure, p] = SHEET[$.c]; const [h, k, l] = digits(p); return { structure, a: $.a, h, k, l }; };
const cover = ($, n) => 100 * n * PI * ($.a / STRUCTURES[SHEET[$.c][0]].aOfR(1)) ** 2;
const PAIRS = { '100-111': '[1 0 0] and [1 1 1]', '110-111': '[1 1 0] and [1 1 1]', '100-110': '[1 0 0] and [1 1 0]', '110-101': '[1 1 0] and [1 0 1]', '100-210': '[1 0 0] and [2 1 0]' };
const vecs = ($) => $.c.split('-').map(digits);
const between = ($) => { const [u, v] = vecs($); return deg(acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (hypot(...u) * hypot(...v)))); };

/** The first two peaks of each metal, to a tenth of a degree, as a detector would give them. */
const TWO = Object.fromEntries(Object.entries({ cu: ['fcc', 0.3615], al: ['fcc', 0.4049], ag: ['fcc', 0.4086], fe: ['bcc', 0.2866], w: ['bcc', 0.3165], cr: ['bcc', 0.2885] }).map(([k, [struct, a]]) => [k, { struct, tt: peaksClosed({ struct, a }).slice(0, 2).map((p) => Number(p.tt.toFixed(1))) }]));
const half = (tt) => (tt * PI) / 360;
const ratio = ($) => (sin(half(TWO[$.metal].tt[1])) / sin(half(TWO[$.metal].tt[0]))) ** 2;
const FIRST = { sc: 1, bcc: 2, fcc: 3 };
const firstPeak = (st, a) => 2 * deg(asin((LAMBDA * sqrt(FIRST[st])) / (2 * a)));

export default [
  problem({
    id: 'u1.19.identify', title: 'Which cell has this density?', ...base(...PACK),
    vars: { metal: choice(...UN) },
    text: (T) => `An unlabelled metal has ${T.metal}. Take its atoms as touching hard spheres, with N_A = 6.022 × 10²³ /mol. What would its density be if it were body-centred cubic, in g/cm³? Which cubic structure does it have?`,
    parts: [
      num('b', asBcc, 'g/cm³', { label: 'density if BCC', traps: [[($) => asBcc($) / 2, 'A body-centred cell holds 2 atoms: eight eighths and the one inside.'], [($) => (2 * UNKNOWN[$.metal].A) / ((2 * UNKNOWN[$.metal].R * 1e-7) ** 3 * NA), 'a = 2R is simple cubic. In BCC the atoms touch along the body diagonal.']] }),
      pick('st', 'its structure', [
        ['sc', 'simple cubic', 'Simple cubic fills 52% of space, so it would be about a quarter lighter than BCC.'],
        ['bcc', 'body-centred cubic', 'Then the density you worked out would match the measured one.'],
        ['fcc', 'face-centred cubic', 'FCC fills 74% against 68%, so it is about 9% denser than BCC.'],
      ], ($) => UNKNOWN[$.metal].st),
    ],
    level: 3,
    hints: ['Find a from √3 a = 4R, in cm, then ρ = NA/(a³N_A).', 'Compare with the measured density. Is it equal, or about 9% higher?', 'With the same atoms, density goes as the fraction of space filled: 0.52, 0.68, 0.74.'],
    steps: ($, sig) => { const m = UNKNOWN[$.metal]; return [`a = 4(${m.R})/√3 = ${sig(STRUCTURES.bcc.aOfR(m.R))} nm. With 2 atoms in it, ρ = ${sig(asBcc($))} g/cm³.`, m.st === 'bcc' ? `That matches the measured ${m.rho}, so the metal is BCC.` : `The measured ${m.rho} is ${sig(m.rho / asBcc($))} times that. FCC over BCC is 0.740/0.680 = 1.09, so the metal is FCC.`]; },
    second: ($) => { const m = UNKNOWN[$.metal]; const solid = m.A / ((4 / 3) * PI * (m.R * 1e-7) ** 3 * NA); const fill = { sc: PI / 6, bcc: (PI * sqrt(3)) / 8, fcc: PI / sqrt(18) }; return { b: fill.bcc * solid, st: Object.keys(fill).sort((p, q) => abs(fill[p] * solid - m.rho) - abs(fill[q] * solid - m.rho))[0] }; },
    cases: [kase('silver', { metal: 'ag' }, { b: 9.636, st: 'fcc' })],
  }),

  problem({
    id: 'u1.20.radius', title: 'The atom from the cell', ...base(...PACK),
    vars: { st: choice(['bcc', 'body-centred cubic'], ['fcc', 'face-centred cubic'], ['sc', 'simple cubic']), a: range(0.28, 0.42, 0.005, 'nm') },
    text: (T) => `X-rays give a ${T.st} metal a cell edge of ${T.a} nm. How large is one atom’s radius, in nm, if neighbours touch?`,
    parts: [num('R', ($) => $.a / STRUCTURES[$.st].aOfR(1), 'nm', { label: 'R', traps: [[($) => (2 * $.a) / STRUCTURES[$.st].aOfR(1), 'That is the distance between two centres. The radius is half of it.'], [($) => $.a / STRUCTURES[$.st === 'fcc' ? 'bcc' : 'fcc'].aOfR(1), 'That is another cubic cell. Find the line along which atoms touch in this one.']] })],
    level: 1,
    hints: ['Which line do the atoms touch along: an edge, a face diagonal or the body diagonal?', 'An edge holds 2 radii. Either diagonal holds 4.'],
    steps: ($, sig) => [{ sc: `They touch along an edge: a = 2R.`, bcc: '4R = √3 a.', fcc: '4R = √2 a.' }[$.st], `R = ${sig($.a / STRUCTURES[$.st].aOfR(1))} nm.`],
    second: ($) => ({ R: (nearest($.st) * $.a) / 2 }),
    cases: [kase('iron', { st: 'bcc', a: 0.285 }, { R: 0.1234 })],
  }),

  problem({
    id: 'u1.21.iron', title: 'Iron changes its packing', ...base(...PACK),
    vars: { way: choice(['up', 'heated past 912 °C, where it changes from BCC to FCC'], ['down', 'cooled past 912 °C, where it changes from FCC to BCC']), V: range(20, 200, 10, 'cm³') },
    text: (T) => `A piece of iron of ${T.V} cm³ is ${T.way}. If the atoms were hard balls of one size, by how many cm³ would the piece change, and which way?`,
    parts: [
      num('dV', ($) => { const f = (PI * sqrt(3)) / 8 / (PI / sqrt(18)); return $.V * abs($.way === 'up' ? f - 1 : 1 / f - 1); }, 'cm³', { label: 'change', tol: 0.03, traps: [[($) => $.V * 0.06, 'The volume is not the filled share. It is the atoms’ own volume divided by that share, so take the ratio of the two shares.'], [($) => $.V, 'That is the whole piece. Find the new volume and take the difference.']] }),
      pick('dir', 'the piece', [
        ['shrinks', 'shrinks', 'FCC packs the same atoms tighter, so going to FCC shrinks the piece.'],
        ['swells', 'swells', 'BCC leaves more room between the same atoms, so going to BCC swells the piece.'],
      ], ($) => ($.way === 'up' ? 'shrinks' : 'swells')),
    ],
    level: 2,
    hints: ['The atoms fill the same volume before and after. Only the gaps change.', 'New volume ÷ old volume = old filled share ÷ new filled share. The shares are 0.680 for BCC and 0.740 for FCC.'],
    steps: ($, sig) => [$.way === 'up' ? String.raw`$V' = ${$.V}\times\dfrac{0.680}{0.740} = ${sig(($.V * 0.68017) / 0.74048)}$ cm³` : String.raw`$V' = ${$.V}\times\dfrac{0.740}{0.680} = ${sig(($.V * 0.74048) / 0.68017)}$ cm³`, 'Real iron changes by about 1%. Its atoms sit a little further from their twelve neighbours in FCC than from their eight in BCC, which takes back most of the change.'],
    second: ($) => { const per = (st) => crystal({ structure: st, R: 1, A: 1 }).V / STRUCTURES[st].N; const [from, to] = $.way === 'up' ? ['bcc', 'fcc'] : ['fcc', 'bcc']; const V = ($.V * per(to)) / per(from); return { dV: abs(V - $.V), dir: V > $.V ? 'swells' : 'shrinks' }; },
    cases: [kase('heated', { way: 'up', V: 100 }, { dV: 8.144, dir: 'shrinks' })],
  }),

  problem({
    id: 'u1.22.indices', title: 'Name the plane', ...base(...PLANE),
    vars: { c: choice(...Object.entries(CUT)) },
    text: (T) => `A plane in a cubic crystal meets the cell axis ${T.c}. The distances are in cell edges. What are its Miller indices h, k and l?`,
    parts: ['h', 'k', 'l'].map((id, i) => num(id, ($) => digits($.c)[i], '', { label: id, tol: 1e-6, abs: 1e-6, ...(i ? {} : { traps: [[($) => 1 / digits($.c)[0], 'That is where the plane meets the axis. The index is one over it.'], [() => 1, 'Take one over each distance first. If you clear the fractions before that, the order of the indices is turned round.']] }) })),
    level: 1,
    hints: ['Each index is one over the distance at which the plane meets that axis.', 'A plane that never meets an axis meets it “at infinity”. One over that is 0.'],
    steps: ($) => [`One over each distance, with 0 for “never”: ${hkl($.c)}.`],
    // The normal to three points on the plane, or to two and a direction it runs along, scaled to reach 1 at the first one.
    second: ($) => {
      const at = digits($.c).map((n) => (n ? 1 / n : null));
      const e = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0)));
      const pts = at.map((x, i) => (x === null ? null : e[i].map((v) => v * x)));
      const p0 = pts.find(Boolean);
      const dirs = at.map((x, i) => (x === null ? e[i] : pts[i].map((v, j) => v - p0[j]))).filter((v) => hypot(...v) > 0);
      const [u, v] = dirs;
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const s = n[0] * p0[0] + n[1] * p0[1] + n[2] * p0[2];
      return { h: n[0] / s, k: n[1] / s, l: n[2] / s };
    },
    cases: [kase('the notes’ kind', { c: '210' }, { h: 2, k: 1, l: 0 })],
  }),

  problem({
    id: 'u1.23.spacing', title: 'How far apart are the layers?', ...base(...PLANE, 'crystal'),
    vars: { hkl: choice(...['111', '110', '200', '211', '310'].map((s) => [s, hkl(s)])), a: range(0.28, 0.42, 0.005, 'nm') },
    text: (T) => `A cubic metal has a cell edge of ${T.a} nm. How far apart are its ${T.hkl} planes, in nm?`,
    parts: [num('d', dOf, 'nm', { label: 'd', traps: [[($) => $.a / digits($.hkl).reduce((s, v) => s + v * v, 0), 'Take the square root of h² + k² + l².'], [($) => $.a * sqrt(digits($.hkl).reduce((s, v) => s + v * v, 0)), 'Divide by the root. These layers are closer together than a cell edge.']] })],
    level: 1,
    hints: ['d = a/√(h² + k² + l²).', 'Square each index, add them, and take the root.'],
    steps: ($, sig) => [String.raw`$d = \dfrac{${$.a}}{\sqrt{${digits($.hkl).reduce((s, v) => s + v * v, 0)}}} = ${sig(dOf($))}$ nm`],
    second: ($) => { const [h, k, l] = digits($.hkl); return { d: planeByVectors({ structure: 'sc', a: $.a, h, k, l }).d }; },
    sim: { scenario: 'p111', setup(s, $) { const [h, k, l] = digits($.hkl); Object.assign(s, { h, k, l, slide: 1 }); }, read: (c, s, $) => ({ d: (c.plane.d / c.a) * $.a }) },
    cases: [kase('copper (111)', { hkl: '111', a: 0.36 }, { d: 0.2078 })],
  }),

  problem({
    id: 'u1.24.closest', title: 'The most crowded plane', kind: 'conceptual', ...base(...PLANE),
    vars: { st: choice(['fcc', 'face-centred cubic, like copper'], ['bcc', 'body-centred cubic, like iron'], ['sc', 'simple cubic, like polonium']) },
    text: (T) => `A metal is ${T.st}. On which of these planes do its atoms sit closest together, with the most atoms on each square nanometre?`,
    parts: [pick('p', 'the plane', [
      ['100', '(1 0 0), a face of the cell', 'Atoms on it form squares. That is the closest only in simple cubic, where cell edges are the shortest steps.'],
      ['110', '(1 1 0), through two opposite edges', 'It holds two body diagonals of the cell. Atoms touch along those only in BCC.'],
      ['111', '(1 1 1), through three corners', 'It holds three face diagonals. Atoms touch along all three in FCC, so each has six neighbours in the plane.'],
    ], ($) => ({ fcc: '111', bcc: '110', sc: '100' })[$.st])],
    level: 2,
    hints: ['A plane is crowded when it holds the directions along which atoms touch.', 'Atoms touch along cell edges in simple cubic, body diagonals in BCC and face diagonals in FCC. Which plane holds the most of those?'],
    steps: ($) => [{ fcc: '(1 1 1) holds three face diagonals, so every atom touches six others in it.', bcc: '(1 1 0) holds two body diagonals, the only directions along which atoms touch.', sc: '(1 0 0) holds two cell edges, the shortest steps in simple cubic.' }[$.st]],
    second: ($) => ({ p: ['100', '110', '111'].map((p) => { const [h, k, l] = digits(p); return [p, planeByVectors({ structure: $.st, a: 1, h, k, l }).perArea]; }).sort((x, y) => y[1] - x[1])[0][0] }),
    cases: [kase('copper', { st: 'fcc' }, { p: '111' })],
  }),

  problem({
    id: 'u1.25.sheet', title: 'Atoms on a plane', ...base(...PLANE, 'crystal'),
    vars: { c: choice(['f111', 'the (1 1 1) planes of a face-centred cubic metal'], ['f100', 'the (1 0 0) planes of a face-centred cubic metal'], ['f110', 'the (1 1 0) planes of a face-centred cubic metal'], ['b110', 'the (1 1 0) planes of a body-centred cubic metal'], ['b100', 'the (1 0 0) planes of a body-centred cubic metal']), a: range(0.28, 0.42, 0.01, 'nm') },
    text: (T) => `Take ${T.c} with a cell edge of ${T.a} nm. How many atom centres lie on each nm² of such a plane? What percent of the plane do the atoms cover, if neighbours in the crystal touch?`,
    parts: [
      num('n', ($) => plane(sheet($)).perArea, '/nm²', { label: 'atoms per nm²', traps: [[($) => 1 / $.a ** 2 * ($.c === 'b100' ? 2 : 0.5), 'Count the shares again. A corner atom of the patch belongs to several patches, an atom inside it to one.'], [($) => STRUCTURES[SHEET[$.c][0]].N / $.a ** 2, 'That puts every atom of the cell on one plane. Count only those whose centres lie on it.']] }),
      num('f', ($) => cover($, plane(sheet($)).perArea), '%', { label: 'covered', tol: 0.03, traps: [[($) => 100 * crystal({ structure: SHEET[$.c][0], R: 1, A: 1 }).apf, 'That is the share of the volume. This asks for circles on a plane: atoms per nm² times πR².']] }),
    ],
    level: 3,
    hints: ['Draw the patch of the plane inside one cell. It is a square for (1 0 0), a rectangle a by √2 a for (1 1 0), and a triangle with sides √2 a for (1 1 1).', 'Count shares: a quarter for a corner of a square or rectangle, a sixth for a corner of the triangle, a half on a side, one inside.', 'Each atom covers πR² of the plane. R comes from where atoms touch: √2 a = 4R in FCC, √3 a = 4R in BCC.'],
    steps: ($, sig) => { const [st, p] = SHEET[$.c]; const [n, area] = { f111: ['3/6 + 3/2 = 2', '(√3/2)a²'], f100: ['4/4 + 1 = 2', 'a²'], f110: ['4/4 + 2/2 = 2', '√2 a²'], b110: ['4/4 + 1 = 2', '√2 a²'], b100: ['4/4 = 1', 'a²'] }[$.c]; const per = plane(sheet($)).perArea; return [`The patch of ${hkl(p)} in one cell has area ${area} and holds ${n} atoms, so ${sig(per)} per nm².`, `R = ${sig($.a / STRUCTURES[st].aOfR(1))} nm, so the atoms cover ${sig(per)} × πR² = ${sig(cover($, per))} %.`]; },
    second: ($) => { const n = planeByVectors(sheet($)).perArea; const R = (nearest(SHEET[$.c][0]) * $.a) / 2; return { n, f: 100 * n * PI * R * R }; },
    sim: { scenario: 'p111', setup(s, $) { const { structure, h, k, l } = sheet($); Object.assign(s, { structure, material: structure === 'fcc' ? 'cu' : 'fe', h, k, l, slide: 1 }); }, read: (c, s, $) => ({ n: c.plane.perArea * (c.a / $.a) ** 2 }) },
    cases: [kase('FCC (111)', { c: 'f111', a: 0.36 }, { n: 17.82, f: 90.69 })],
  }),

  problem({
    id: 'u1.26.angle', title: 'The angle between two directions', ...base(...PLANE),
    vars: { c: choice(...Object.entries(PAIRS)) },
    text: (T) => `In a cubic crystal, what is the angle between the directions ${T.c}, in degrees?`,
    parts: [num('t', between, '°', { label: 'angle', traps: [[($) => 90 - between($), 'That is the sine’s angle. The dot product gives the cosine.'], [($) => { const [u, v] = vecs($); const q = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / hypot(...u); return q > 1 ? 30 : deg(acos(q)) || 0; }, 'Divide by the lengths of both directions.']] })],
    valid: ($) => abs(between($) - 45) > 1,
    level: 2,
    hints: ['A direction [u v w] is a vector with those three parts.', 'cos φ = (u₁u₂ + v₁v₂ + w₁w₂)/(length₁ × length₂).'],
    steps: ($, sig) => { const [u, v] = vecs($); const L = (w) => w.reduce((s, x) => s + x * x, 0); return [String.raw`$\cos\varphi = \dfrac{${u.map((x, i) => x * v[i]).join(' + ')}}{\sqrt{${L(u)}}\sqrt{${L(v)}}}$, so $\varphi = ${sig(between($))}^\circ$`]; },
    // The triangle the two directions make, by the law of cosines on its three sides.
    second: ($) => { const [u, v] = vecs($); const [p, q, r] = [hypot(...u), hypot(...v), hypot(...u.map((x, i) => x - v[i]))]; const s = (p + q + r) / 2; return { t: 2 * deg(Math.atan(sqrt(((s - p) * (s - q)) / (s * (s - r))))) }; },
    cases: [kase('edge and body diagonal', { c: '100-111' }, { t: 54.74 })],
  }),

  problem({
    id: 'u1.27.touch', title: 'The direction atoms touch along', kind: 'conceptual', ...base(...PLANE),
    vars: { st: choice(['fcc', 'face-centred cubic'], ['bcc', 'body-centred cubic'], ['sc', 'simple cubic']) },
    text: (T) => `Walk from atom to atom through a ${T.st} metal. Along which direction are the steps shortest, so that the atoms touch?`,
    parts: [pick('d', 'the direction', [
      ['100', '[1 0 0], along a cell edge', 'The step is a. That is the shortest only when there is nothing between the corners.'],
      ['110', '[1 1 0], along a face diagonal', 'With an atom at the face’s centre the step is a/√2 = 0.71a.'],
      ['111', '[1 1 1], along a body diagonal', 'With an atom at the cell’s centre the step is √3a/2 = 0.87a.'],
    ], ($) => ({ fcc: '110', bcc: '111', sc: '100' })[$.st])],
    level: 1,
    hints: ['Where does this cell have atoms besides its corners?', 'Go from a corner to the nearest of those.'],
    steps: ($) => [{ fcc: 'From a corner to a face’s centre: half a face diagonal, along [1 1 0].', bcc: 'From a corner to the cell’s centre: half a body diagonal, along [1 1 1].', sc: 'There are only corners, so the shortest step is an edge, along [1 0 0].' }[$.st]],
    second: ($) => { const steps = CENTRES[$.st].slice(1).concat([[1, 0, 0]]).sort((p, q) => hypot(...p) - hypot(...q))[0]; return { d: { 1: '100', 2: '110', 3: '111' }[steps.filter(Boolean).length] }; },
    cases: [kase('FCC', { st: 'fcc' }, { d: '110' })],
  }),

  problem({
    id: 'u1.35.double', title: 'Twice the indices', kind: 'conceptual', ...base(...PLANE),
    vars: { c: choice(['200', '(2 0 0) planes compare with the (1 0 0) planes'], ['220', '(2 2 0) planes compare with the (1 1 0) planes'], ['222', '(2 2 2) planes compare with the (1 1 1) planes'], ['swap', '(0 1 0) planes compare with the (1 0 0) planes']) },
    text: (T) => `In a cubic crystal, how do the ${T.c}?`,
    parts: [pick('a', 'they are', [
      ['half', 'parallel to them, and half as far apart', 'Doubling every index halves every distance to the axes. The tilt stays.'],
      ['twice', 'parallel to them, and twice as far apart', 'Indices are one over the distances, so larger indices mean closer planes.'],
      ['turn', 'at right angles to them, and equally far apart', 'That is what swapping two indices of (1 0 0) does. The cube looks the same from each side.'],
    ], ($) => ($.c === 'swap' ? 'turn' : 'half'))],
    level: 1,
    hints: ['Where does each plane meet the axes?', 'd = a/√(h² + k² + l²) gives the spacing.'],
    steps: ($) => [$.c === 'swap' ? 'Each meets one axis at 1 and runs along the other two. The axes are at right angles, and the edges are equal.' : 'It meets each axis at half the distance, so it has the same tilt and half the spacing.'],
    second: ($) => { const [p, q] = $.c === 'swap' ? [[0, 1, 0], [1, 0, 0]] : [digits($.c), digits($.c).map((v) => v / 2)]; const r = hypot(...q) / hypot(...p); const c = (p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / (hypot(...p) * hypot(...q)); return { a: c < 0.5 ? 'turn' : r < 1 ? 'half' : 'twice' }; },
    cases: [kase('(200)', { c: '200' }, { a: 'half' })],
  }),

  problem({
    id: 'u1.28.cell', title: 'The cell from a peak', ...base(...XRAY),
    vars: { st: choice(['fcc', 'face-centred cubic'], ['bcc', 'body-centred cubic']), tt: range(38, 46, 0.5, '°') },
    text: (T) => `A ${T.st} metal gives its first peak at 2θ = ${T.tt}° with X-rays of 0.15406 nm. How far apart are the planes that give it, in nm? What is the cell edge, in nm?`,
    parts: [
      num('d', ($) => LAMBDA / (2 * sin(half($.tt))), 'nm', { label: 'd', traps: [[($) => LAMBDA / (2 * sin(2 * half($.tt))), 'Halve the angle first. The detector reads 2θ, and Bragg’s law wants θ.'], [($) => LAMBDA / sin(half($.tt)), 'The wave goes in and out, so the extra path is 2d sin θ.']] }),
      num('a', ($) => (sqrt(FIRST[$.st]) * LAMBDA) / (2 * sin(half($.tt))), 'nm', { label: 'a', traps: [[($) => LAMBDA / (2 * sin(half($.tt))), 'That takes the first peak as (1 0 0). In this structure (1 0 0) gives no peak.'], [($) => (sqrt(FIRST[$.st === 'fcc' ? 'bcc' : 'fcc']) * LAMBDA) / (2 * sin(half($.tt))), 'The first peak is (1 1 1) in FCC and (1 1 0) in BCC. You used the other one.']] }),
    ],
    level: 2,
    hints: ['θ is half of 2θ. Then λ = 2d sin θ.', 'Which planes give the first peak: (1 1 1) in FCC, (1 1 0) in BCC. Then a = d√(h² + k² + l²).'],
    steps: ($, sig) => [String.raw`$d = \dfrac{0.15406}{2\sin ${$.tt / 2}^\circ} = ${sig(LAMBDA / (2 * sin(half($.tt))))}$ nm`, String.raw`$a = d\sqrt{${FIRST[$.st]}} = ${sig((sqrt(FIRST[$.st]) * LAMBDA) / (2 * sin(half($.tt))))}$ nm`],
    second: ($) => { const a = root((q) => $.tt - peaksClosed({ struct: $.st, a: q })[0].tt, 0.2, 0.6); return { a, d: peaksClosed({ struct: $.st, a })[0].d }; },
    cases: [kase('close to copper', { st: 'fcc', tt: 43.5 }, { d: 0.2079, a: 0.3601 })],
  }),

  problem({
    id: 'u1.29.which', title: 'Which structure made this pattern?', ...base(...XRAY),
    vars: { metal: choice(...Object.entries(TWO).map(([k, m]) => [k, `${m.tt[0]}° and ${m.tt[1]}°`])) },
    text: (T) => `A powdered cubic metal gives its first two peaks at 2θ = ${T.metal}. What is sin²θ of the second divided by sin²θ of the first? Which structure is it?`,
    parts: [
      num('q', ratio, '', { label: 'ratio', traps: [[($) => (sin(2 * half(TWO[$.metal].tt[1])) / sin(2 * half(TWO[$.metal].tt[0]))) ** 2, 'Halve both angles first. The ratio needs θ, not 2θ.'], [($) => sqrt(ratio($)), 'Square the sines. sin²θ is what goes as h² + k² + l².']] }),
      pick('st', 'the structure', [
        ['fcc', 'face-centred cubic', 'Its first two are (1 1 1) and (2 0 0): h² + k² + l² of 3 and 4, a ratio of 1.33.'],
        ['bcc', 'body-centred cubic', 'Its first two are (1 1 0) and (2 0 0): h² + k² + l² of 2 and 4, a ratio of 2.'],
      ], ($) => TWO[$.metal].struct),
    ],
    level: 3,
    hints: ['Bragg’s law with d = a/√(h² + k² + l²) gives sin²θ = λ²(h² + k² + l²)/(4a²).', 'So the ratio does not depend on λ or a. It is the ratio of two values of h² + k² + l².', 'The first two are 3 and 4 in FCC, and 2 and 4 in BCC.'],
    steps: ($, sig) => { const [p, q] = TWO[$.metal].tt; return [String.raw`$\dfrac{\sin^2 ${sig(q / 2, 4)}^\circ}{\sin^2 ${sig(p / 2, 4)}^\circ} = ${sig(ratio($))}$`, TWO[$.metal].struct === 'fcc' ? 'That is 4/3, so the metal is FCC.' : 'That is 4/2, so the metal is BCC.']; },
    // sin²θ = (1 − cos 2θ)/2, straight from the measured angle.
    second: ($) => { const c = TWO[$.metal].tt.map((t) => 1 - Math.cos((t * PI) / 180)); const q = c[1] / c[0]; return { q, st: abs(q - 4 / 3) < abs(q - 2) ? 'fcc' : 'bcc' }; },
    cases: [kase('copper', { metal: 'cu' }, { q: 1.33, st: 'fcc' })],
  }),

  problem({
    id: 'u1.30.shift', title: 'Which way do the peaks move?', kind: 'conceptual', ...base(...XRAY),
    vars: { ask: choice(['long', 'the X-ray tube is changed for one with a longer wavelength'], ['short', 'the X-ray tube is changed for one with a shorter wavelength'], ['hot', 'the metal is heated, so its cell grows'], ['fine', 'half of the powder is taken away']) },
    text: (T) => `A metal powder gives a set of X-ray peaks. Then ${T.ask}. What happens to the angles of the peaks?`,
    parts: [pick('a', 'the peaks', [
      ['up', 'move to larger angles', 'sin θ = λ/2d. That needs a longer wave or closer planes.'],
      ['down', 'move to smaller angles', 'sin θ = λ/2d. That needs a shorter wave or planes further apart.'],
      ['stay', 'stay where they are', 'The angles depend only on λ and d. The amount of metal changes how high the peaks are.'],
    ], ($) => ({ long: 'up', short: 'down', hot: 'down', fine: 'stay' })[$.ask])],
    level: 1,
    hints: ['Write Bragg’s law for sin θ.', 'Which of λ and d changed, and which way?'],
    steps: ($) => [{ long: 'λ grows and d stays, so sin θ grows.', short: 'λ shrinks and d stays, so sin θ shrinks.', hot: 'd grows and λ stays, so sin θ shrinks. This is how a cell’s expansion is measured.', fine: 'Neither λ nor d changed.' }[$.ask]],
    second: ($) => { const [l, d] = { long: [1.1, 1], short: [0.9, 1], hot: [1, 1.01], fine: [1, 1] }[$.ask]; const at = root((t) => extraPathByRays(0.2 * d, t) - LAMBDA * l, 0.01, 1.5) - root((t) => extraPathByRays(0.2, t) - LAMBDA, 0.01, 1.5); return { a: at > 1e-4 ? 'up' : at < -1e-4 ? 'down' : 'stay' }; },
    cases: [kase('heated', { ask: 'hot' }, { a: 'down' })],
  }),

  problem({
    id: 'u1.31.derive', title: 'Derive the pattern’s rule', guided: false, ...base(...XRAY),
    vars: { hkl: choice(['111', '(1 1 1)'], ['200', '(2 0 0)'], ['220', '(2 2 0)'], ['211', '(2 1 1)']), a: range(0.28, 0.42, 0.005, 'nm') },
    derive: ($) => ({ L: LAMBDA, N: digits($.hkl).reduce((s, v) => s + v * v, 0) }),
    text: (T) => String.raw`Let $N = h^2 + k^2 + l^2$. Join Bragg's law for one wavelength of extra path with the spacing of planes in a cube of edge $a$. Write $\sin^2\theta$ as a formula in the wavelength $L$, $N$ and $a$. Then find $\theta$ in degrees for the ${T.hkl} planes, with $L = 0.15406$ nm and $a = ${T.a}$ nm.`,
    parts: [
      sym('f', 'L^2*N/(4*a^2)', { L: 'nm', N: '', a: 'nm' }, ($) => (LAMBDA ** 2 * $.N) / (4 * $.a ** 2), { label: 'sin²θ, as a formula' }),
      num('t', ($) => deg(asin((LAMBDA * sqrt($.N)) / (2 * $.a))), '°', { label: 'θ', traps: [[($) => 2 * deg(asin((LAMBDA * sqrt($.N)) / (2 * $.a))), 'That is 2θ. The question asks for θ.'], [($) => deg(asin(LAMBDA / (2 * $.a))), 'The planes are a/√N apart, not a.']] }),
    ],
    level: 3,
    hints: ['Bragg’s law is L = 2d sin θ.', 'The spacing is d = a/√N. Put it in, solve for sin θ, and square.'],
    steps: ($, sig) => [String.raw`$\sin\theta = \dfrac{L}{2d} = \dfrac{L\sqrt N}{2a}$, so $\sin^2\theta = \dfrac{L^2N}{4a^2}$`, String.raw`With $N = ${$.N}$: $\theta = ${sig(deg(asin((LAMBDA * sqrt($.N)) / (2 * $.a))))}^\circ$`],
    second: ($) => { const [h, k, l] = digits($.hkl); const { d } = planeByVectors({ structure: 'sc', a: $.a, h, k, l }); return { t: deg(root((t) => extraPathByRays(d, t) - LAMBDA, 0.01, 1.55)) }; },
    cases: [kase('close to copper (111)', { hkl: '111', a: 0.36 }, { t: 21.76 })],
  }),

  problem({
    id: 'u1.32.chain', title: 'From an atom’s size to a peak', ...base(...XRAY),
    vars: { st: choice(['fcc', 'face-centred cubic'], ['bcc', 'body-centred cubic']), R: range(0.122, 0.148, 0.002, 'nm') },
    text: (T) => `A ${T.st} metal has atoms of radius ${T.R} nm that touch. Find its cell edge, in nm, the spacing of the planes that give its first X-ray peak, in nm, and the angle 2θ of that peak, in degrees, for a wavelength of 0.15406 nm.`,
    parts: [
      num('a', ($) => STRUCTURES[$.st].aOfR($.R), 'nm', { label: 'a', traps: [[($) => 2 * $.R, 'a = 2R holds only in simple cubic.'], [($) => STRUCTURES[$.st === 'fcc' ? 'bcc' : 'fcc'].aOfR($.R), 'That is the other cubic cell. Find where the atoms touch in this one.']] }),
      num('d', ($) => STRUCTURES[$.st].aOfR($.R) / sqrt(FIRST[$.st]), 'nm', { label: 'd', traps: [[($) => STRUCTURES[$.st].aOfR($.R), 'That is the (1 0 0) spacing, and (1 0 0) gives no peak here.']] }),
      num('t', ($) => firstPeak($.st, STRUCTURES[$.st].aOfR($.R)), '°', { label: '2θ', traps: [[($) => firstPeak($.st, STRUCTURES[$.st].aOfR($.R)) / 2, 'That is θ. The question asks for 2θ.'], [($) => firstPeak('sc', STRUCTURES[$.st].aOfR($.R)), 'That is where a (1 0 0) peak would be. This structure has none.']] }),
    ],
    level: 3,
    hints: ['Find a from the line along which the atoms touch.', 'The first allowed planes are (1 1 1) in FCC and (1 1 0) in BCC. d = a/√(h² + k² + l²).', 'sin θ = λ/2d, then double θ.'],
    steps: ($, sig) => { const a = STRUCTURES[$.st].aOfR($.R); return [`${$.st === 'fcc' ? 'a = 2√2 R' : 'a = 4R/√3'} = ${sig(a)} nm.`, `d = a/√${FIRST[$.st]} = ${sig(a / sqrt(FIRST[$.st]))} nm.`, `sin θ = ${sig(LAMBDA / ((2 * a) / sqrt(FIRST[$.st])))}, so 2θ = ${sig(firstPeak($.st, a))}°.`]; },
    second: ($) => { const a = (2 * $.R) / nearest($.st); const p = peaksClosed({ struct: $.st, a })[0]; return { a, d: p.d, t: p.tt }; },
    cases: [kase('copper’s radius', { st: 'fcc', R: 0.128 }, { a: 0.362, d: 0.209, t: 43.25 })],
  }),

  problem({
    id: 'u1.34.path', title: 'One wavelength behind', ...base(...XRAY, 'xrd'),
    vars: { d: range(0.25, 0.4, 0.01, 'nm'), tt: range(28, 80, 4, '°'), off: choice(['one', 'exactly one wavelength'], ['two', 'exactly two wavelengths']) },
    text: (T) => `X-rays of 0.15406 nm meet layers of atoms ${T.d} nm apart. The detector stands at 2θ = ${T.tt}°. By how many wavelengths is the wave from the second layer behind the first? At what 2θ is it behind by ${T.off}, in degrees?`,
    parts: [
      num('w', ($) => (2 * $.d * sin(half($.tt))) / LAMBDA, '', { label: 'wavelengths behind', traps: [[($) => (2 * $.d * sin(2 * half($.tt))) / LAMBDA, 'Halve the angle. The layers meet the beam at θ, not 2θ.'], [($) => ($.d * sin(half($.tt))) / LAMBDA, 'The wave goes further on the way in and on the way out: 2d sin θ.']] }),
      num('t', ($) => 2 * deg(asin((($.off === 'one' ? 1 : 2) * LAMBDA) / (2 * $.d))), '°', { label: '2θ', traps: [[($) => deg(asin((($.off === 'one' ? 1 : 2) * LAMBDA) / (2 * $.d))), 'That is θ. Double it.'], [($) => 2 * deg(asin((($.off === 'one' ? 2 : 1) * LAMBDA) / (2 * $.d))), 'Check how many wavelengths the question asks for.']] }),
    ],
    level: 2,
    hints: ['The extra path is 2d sin θ, with θ half of 2θ.', 'Divide by λ to count wavelengths. Set the count to a whole number for the second part.'],
    steps: ($, sig) => [String.raw`$2(${$.d})\sin ${$.tt / 2}^\circ = ${sig(2 * $.d * sin(half($.tt)))}$ nm, which is ${sig((2 * $.d * sin(half($.tt))) / LAMBDA)} wavelengths.`, String.raw`$\sin\theta = \dfrac{${$.off === 'one' ? '' : '2\\times'}0.15406}{2(${$.d})}$, so $2\theta = ${sig(2 * deg(asin((($.off === 'one' ? 1 : 2) * LAMBDA) / (2 * $.d))))}^\circ$`],
    second: ($) => ({ w: extraPathByRays($.d, half($.tt)) / LAMBDA, t: 2 * deg(root((t) => extraPathByRays($.d, t) - ($.off === 'one' ? 1 : 2) * LAMBDA, 0.01, 1.55)) }),
    sim: { scenario: 'polonium', setup(s, $) { Object.assign(s, { a: $.d, N: 1, tt: $.tt }); }, read: (c) => ({ w: c.waves }) },
    cases: [kase('0.3 nm at 40°', { d: 0.3, tt: 40, off: 'one' }, { w: 1.332, t: 29.76 })],
  }),
];
