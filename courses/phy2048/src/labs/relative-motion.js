/**
 * Shows that the velocity you measure depends on the frame you measure it from, that where a boat
 * points (its heading) and where it goes (its track) differ in a current, and that to reach the
 * point straight across you aim upstream and pay for it in time.
 *
 * Velocities add tip to tail: v_PG = v_PF + v_FG, the velocity of P over the ground is its velocity
 * in the moving frame F plus the frame's velocity over the ground. Seen from a moving observer, the
 * observer's velocity is subtracted instead. The primary computation adds components. The check
 * solves the same triangle with the law of cosines for its length and the sine rule for its angle.
 */
import { add, angle2D, fromAngle2D, mag, scale } from '@flux/subjects/mechanics/vectors.js';
import { relativeVelocity } from '@flux/subjects/mechanics/kinematics.js';
import { createFlashes } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, createAim, createLink, take } from '@flux/shells/scene/parts.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { CSS, M, createStage } from '@flux/shells/scene/stage.js';
import { createBody, v3 } from '../scene/bodies.js';
import { createMap, easeFrame, flat3 } from '../scene/frames.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, atan2, hypot, max, min, round } = Math;
const DEG = Math.PI / 180;

/** What each arrow is, by scenario. `minus` means the second velocity is the observer's, and is subtracted. */
const NAMES = {
  river: { u: 'boat in the water', w: 'current', r: 'boat over the ground', minus: false, body: 'boat', ride: 'Seen from the water', tags: ['heading', 'current', 'track'] },
  plane: { u: 'plane in the air', w: 'wind', r: 'plane over the ground', minus: false, body: 'plane', ride: 'Seen from the air', tags: ['heading', 'wind', 'track'] },
  truck: { u: 'car over the ground', w: 'minus the truck', r: 'car seen from the truck', minus: true, body: 'car', ride: 'Seen from the truck', tags: ['car', '− truck', 'seen from truck'] },
};

const off = { ride: false };
const scenarios = [
  { id: 'river', short: 'River', name: 'A boat crossing a 60 m river', kind: 'river', unit: 'm/s', u: { s: 4.5, dir: 90 }, w: { s: 3, dir: 0 }, width: 60, show: off },
  { id: 'plane', short: 'Plane', name: 'A plane in a wind from the northeast', kind: 'plane', unit: 'km/h', u: { s: 300, dir: 77.75 }, w: { s: 90, dir: 225 }, width: 0, show: off },
  { id: 'truck', short: 'Truck', name: 'A car seen from a truck', kind: 'truck', unit: 'km/h', u: { s: 80, dir: 0 }, w: { s: 70, dir: 270 }, width: 0, show: off },
];

/** The second arrow of the triangle: the frame's velocity, or minus the observer's. */
function secondArrow(state) {
  const w = fromAngle2D(state.w.s, state.w.dir);
  return NAMES[state.kind].minus ? scale(w, -1) : w;
}

const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

/** The three velocities, how long the run is, and how many scene units one unit of distance takes. */
function trip(s) {
  const u = fromAngle2D(s.u.s, s.u.dir);
  const w = fromAngle2D(s.w.s, s.w.dir);
  const { minus } = NAMES[s.kind];
  const r = minus ? relativeVelocity(u, w) : add(u, w);
  const ground = minus ? u : r;
  const seen = minus ? r : u;
  if (s.kind === 'river') {
    const T = r.y > 1e-3 * s.u.s ? s.width / r.y : (1.5 * s.width) / max(s.u.s, s.w.s, 1e-9);
    const wide = max(abs(ground.x), abs(seen.x)) * T;
    return { u, w, r, ground, seen, T, K: min(4.2 / s.width, wide ? 6 / wide : Infinity) };
  }
  return { u, w, r, ground, seen, T: 1, K: 5 / max(mag(ground), mag(seen), mag(w), 1e-9) };
}
const time = clock({ end: (s) => trip(s).T, watch: 6 });

function build(ctx) {
  const stage = createStage(ctx);
  const map = createMap(stage);
  const link = (color, width, o = {}) => createLink(stage, { color, width, opacity: 0.9, ...o });
  const names = { u: WHITE, w: CSS.teal };
  return {
    stage, map,
    bodies: { boat: createBody(stage, 'boatTop', 0xb4553f), plane: createBody(stage, 'planeTop', 0x4f86a8), car: createBody(stage, 'carTop', 0x4f86a8) },
    truck: createBody(stage, 'truckTop', 0xb4553f),
    roads: [link(0x3a3f43, 26, { answer: false, opacity: 0.9 }), link(0x3a3f43, 26, { answer: false, opacity: 0.9 })],
    path: link(M.gold, 3), rest: link(M.gold, 1.6, { opacity: 0.4 }), marks: createFlashes(stage, { most: 12, color: M.white, r: 0.05 }),
    drift: link(M.teal, 4), docks: [stage.bead(0.09, M.white, false), stage.bead(0.09, M.white, false)],
    u: createAim(stage, { color: M.white, css: names.u, rank: 8, reach: 0.4 }), w: createAim(stage, { color: M.teal, css: names.w, rank: 7, reach: 0.4 }),
    r: stage.force(M.gold, CSS.gold, 9),
    tags: {
      frame: stage.tag('', { cls: 'live', rank: 6, given: true }),
      drift: stage.tag('', { cls: 'part', color: CSS.teal, rank: 6, answer: true }),
      width: stage.tag('', { rank: 5, given: true }),
      hint: stage.tag('Drag a tip', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

const log = (key) => ({ get: (s) => Math.log10(s[key].s), set: (s, x) => { s[key].s = Number((10 ** x).toPrecision(4)); } });
const KEYS = {
  us: log('u'), ws: log('w'),
  ud: { get: (s) => s.u.dir, set: (s, x) => { s.u.dir = x; } }, wd: { get: (s) => s.w.dir, set: (s, x) => { s.w.dir = x; } },
  width: { get: (s) => s.width || 60, set: (s, x) => { s.width = x; } },
};
const START = v3();

export default defineScene({
  id: 'relative-motion', exam: 'u2', title: 'Relative motion', scenarios,
  hint: 'Drag a velocity’s tip. Then ride along and see the same trip from the other frame.',
  scene: {
    views: { map: { label: 'Map', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.2, h: 4.1 } },
    hand: {
      parts: (h) => [{ grip: h.w.grip, axis: 'xy', key: 'w' }, { grip: h.u.grip, axis: 'xy', key: 'u' }],
      down(s, h) { take(s, h); },
      move(s, h, at, { key }) {
        const { minus } = NAMES[s.kind];
        const u = fromAngle2D(s.u.s, s.u.dir);
        let [x, y] = [(at.x - h.P.x) / h.Kv, (at.y - h.P.y) / h.Kv];
        if (key === 'w') { x -= u.x; y -= u.y; }
        if (key === 'w' && minus) { x = -x; y = -y; }
        if (key === 'w' && s.kind === 'river') y = 0;
        const step = niceStep(h.top / 60);
        s[key] = { s: Number((max(1, round(hypot(x, y) / step)) * step).toPrecision(6)), dir: (round(atan2(y, x) / DEG) + 360) % 360 };
      },
      up(s, h) {
        h.held = false;
        time.pace(s);
        s.t = 0;
        s.run.playing = true;
      },
    },
  },
  sliders: [
    ['us', 'White arrow: speed', [-1, 3, 0.001], '', 10],
    ['ud', 'White arrow: direction (° from east, counterclockwise)', [0, 360, 1]],
    ['ws', 'Teal arrow: speed (current, wind, or truck)', [-1, 3, 0.001], CSS.teal, 10],
    ['wd', 'Teal arrow: direction (° from east, counterclockwise)', [0, 360, 1], CSS.teal],
    ['width', 'Width of the river (m)', [10, 500, 5]],
  ],
  get: (s, key) => KEYS[key].get(s),
  set(s, key, x) { KEYS[key].set(s, x); time.pace(s); if (!s.run.playing) s.t = time.end(s); },
  hidden: (s, key) => (key === 'width' ? s.kind !== 'river' : key === 'wd' ? s.kind === 'river' : false),
  switches: [['ride', 'Ride along']],
  note: 'Ride along moves you into the other frame: afloat on the water, in the air, or in the truck.',
  ...time,
  predictions: [
    {
      id: 'rm-current',
      scenario: 'river',
      ask: String.raw`The boat points straight across. After a storm the current doubles, from $3$ to $6\ \mathrm{m/s}$. What happens to the time to cross and to how far downstream it lands?`,
      apply(s) { s.w.s = 6; },
      watch: [
        { id: 'crossTime', label: 'the time to cross', get: (c) => c.crossTime },
        { id: 'drift', label: 'how far downstream it lands', get: (c) => c.drift },
      ],
      mode: 'dir',
      expect: { crossTime: 'same', drift: 'bigger' },
      why: String.raw`Only the part of the velocity across the river gets the boat over, and that part is the boat's own $4.5\ \mathrm{m/s}$. The current runs along the river, so it cannot speed the crossing up or slow it down. It only carries the boat farther downstream in the same $13.3\ \mathrm{s}$.`,
    },
    {
      id: 'rm-aim',
      scenario: 'river',
      ask: String.raw`To land closer to the point straight across, the pilot aims $20^\circ$ upstream. What happens to the time to cross and to the drift downstream?`,
      apply(s) { s.u.dir = 110; },
      watch: [
        { id: 'crossTime', label: 'the time to cross', get: (c) => c.crossTime },
        { id: 'drift', label: 'how far downstream it lands', get: (c) => c.drift },
      ],
      mode: 'dir',
      expect: { crossTime: 'bigger', drift: 'smaller' },
      why: String.raw`Aiming upstream spends part of the boat's speed fighting the current. Less of it is left to go across, $4.5\cos 20^\circ = 4.23\ \mathrm{m/s}$, so the crossing takes longer. In return the drift shrinks. Aim $41.8^\circ$ upstream and it vanishes.`,
    },
    {
      id: 'rm-truck',
      scenario: 'truck',
      ask: String.raw`The truck turns round and drives north at the same $70\ \mathrm{km/h}$, away from the crossing. Does the car's speed as seen from the truck change?`,
      apply(s) { s.w.dir = 90; },
      watch: [{ id: 'speed', label: 'the car’s speed seen from the truck', get: (c) => c.speed }],
      mode: 'dir',
      expect: { speed: 'same' },
      why: String.raw`Seen from the truck the car moves at $\vec v_{CE} - \vec v_{TE}$. The two velocities are still at right angles, so the size is still $\sqrt{80^2 + 70^2} = 106\ \mathrm{km/h}$. Only the direction flips, from north of east to south of east.`,
    },
  ],
  recompute(state, computed) {
    const u = fromAngle2D(state.u.s, state.u.dir);
    const w = fromAngle2D(state.w.s, state.w.dir);
    // Through the frame: P over the ground is P in the frame plus the frame over the ground. Seen from
    // a moving observer O: P relative to O is P over the ground minus O over the ground.
    const r = NAMES[state.kind].minus ? relativeVelocity(u, w) : add(u, w);
    computed.rx = r.x;
    computed.ry = r.y;
    computed.speed = mag(r);
    computed.dirDeg = angle2D(r);
    computed.driftDeg = wrap180(computed.dirDeg - state.u.dir);
    // Due north is 0, whichever side of it roundoff falls.
    computed.compass = Number((((90 - computed.dirDeg) % 360) + 360).toFixed(9)) % 360;
    // The river runs east, along +x, and the far bank is north. Only v_y carries the boat across.
    const crossing = state.kind === 'river' && r.y > 1e-9;
    computed.crossTime = crossing ? state.width / r.y : NaN;
    computed.drift = crossing ? r.x * computed.crossTime : NaN;
  },
  second(state) {
    // The triangle by its sides and angles: Δ is the angle between the two arrows placed tip to tail.
    const a = state.u.s;
    const second = secondArrow(state);
    const b = mag(second);
    const delta = (angle2D(second) - state.u.dir) * DEG;
    const S = Math.sqrt(Math.max(0, a * a + b * b + 2 * a * b * Math.cos(delta)));
    // The sine rule gives the angle from the first arrow to the sum, up to its obtuse twin.
    let beta = S > 1e-12 ? Math.asin(Math.max(-1, Math.min(1, (b * Math.sin(delta)) / S))) : 0;
    if (a + b * Math.cos(delta) < 0) beta = Math.sign(beta || 1) * Math.PI - beta;
    const out = { speed: S, driftDeg: wrap180(beta / DEG) };
    if (state.kind === 'river') {
      const across = S * Math.sin(state.u.dir * DEG + beta);
      const along = S * Math.cos(state.u.dir * DEG + beta);
      out.crossTime = across > 1e-9 ? state.width / across : NaN;
      out.drift = across > 1e-9 ? (along * state.width) / across : NaN;
    }
    return out;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const names = NAMES[s.kind];
    const f = trip(s);
    const { T, K } = f;
    const river = s.kind === 'river';
    const t = ctx.blind ? 0 : min(T, max(0, s.t));
    const ride = easeFrame(h, s.show.ride === true, ctx.dt);
    // Every place is worked out over the ground, then moved by how far the frame has gone.
    const slide = (u) => flat3(f.w, -ride * K * (u - T / 2));
    const H = river ? s.width * K : 0;
    const from = river ? v3(-f.ground.x * K * T / 2, -H / 2, 0) : flat3(f.ground, -K * T / 2);
    const place = (u) => from.clone().add(flat3(f.ground, K * u)).add(slide(u));
    const P = place(t);
    h.P = P;
    const now = slide(t);
    map.draw({ ground: now, medium: names.minus ? now : flat3(f.w, K * (t - T / 2)).add(now), along: flat3(f.w, 1 / (s.w.s || 1)), speed: names.minus ? 0 : s.w.s, river: river ? [-H / 2, H / 2] : null });

    const turn = s.u.dir * DEG;
    for (const [k, b] of Object.entries(h.bodies)) {
      b.o.visible = k === names.body;
      b.place(P.x, P.y, turn, k === 'plane' ? 0.85 : 0.8, 0.1);
    }
    h.truck.o.visible = names.minus;
    for (const [i, road] of h.roads.entries()) {
      const d = i ? s.w.dir * DEG : turn;
      if (!names.minus) { road.hide(); continue; }
      const a = v3(Math.cos(d), Math.sin(d), 0);
      // The part of the road that lies inside the map.
      const ends = [-1, 1].map((k) => {
        const reach = [0, 1].map((j) => { const [lo, hi] = j ? map.y : map.x; const [p, q] = [now.getComponent(j), k * a.getComponent(j)]; return abs(q) < 1e-9 ? Infinity : ((q > 0 ? hi : lo) - p) / q; });
        return now.clone().addScaledVector(a, k * max(0, min(...reach) - 0.17));
      });
      road.set([ends[0].x, ends[0].y, -0.25 + 0.01 * i], [ends[1].x, ends[1].y, -0.25 + 0.01 * i]);
    }
    if (names.minus) {
      const q = flat3(f.w, K * (t - 0.2 * T)).add(now);
      h.truck.place(q.x, q.y, s.w.dir * DEG, 1.05, 0.1);
    }

    // The path so far, as this frame sees it. White is the first velocity alone and gold is the sum.
    const gold = names.minus ? ride > 0.5 : ride <= 0.5;
    const [a, b] = [place(0), place(T)];
    for (const o of [h.path, h.rest]) o.o.material.color.set(gold ? M.gold : M.white);
    h.path.set(a.toArray(), P.toArray());
    h.rest.set(P.toArray(), b.toArray());
    h.marks.draw((u) => place(u).toArray(), T, T / 6, t);
    const dock = (o, x, y) => { o.visible = river && abs(x + now.x) < 4; o.position.set(x + now.x, y, 0); };
    dock(h.docks[0], from.x, -H / 2);
    dock(h.docks[1], from.x, H / 2);
    const landed = river && Number.isFinite(c.drift) && t >= T && ride < 0.02;
    if (landed && abs(c.drift) * K > 0.05) h.drift.set([from.x, H / 2, 0.02], [from.x + c.drift * K, H / 2, 0.02]); else h.drift.hide();
    stage.say(tags.drift, `${fmt(abs(c.drift), 3)} m ${c.drift < 0 ? 'upstream' : 'downstream'}`);
    tags.drift.position.set(from.x + (c.drift * K) / 2 || 0, H / 2 + 0.32, 0);
    stage.show(tags.drift, landed);
    stage.say(tags.width, `${fmt(s.width, 3)} m`);
    tags.width.position.set(-3.5, 0, 0);
    stage.show(tags.width, river);
    stage.say(tags.frame, ride > 0.5 ? names.ride : 'Seen from the ground');
    tags.frame.position.set(-2.6, map.y[1] - 0.3, 0);

    // The triangle of velocities, on the moving body. In a hand it keeps its scale.
    if (!h.held) {
      h.top = max(s.u.s, s.w.s, c.speed, 1e-9);
      h.Kv = 1.75 / h.top;
    }
    const { Kv } = h;
    const second = flat3(secondArrow(s), Kv);
    const U = flat3(f.u, Kv);
    const base = START.copy(P).setZ(0.2);
    const tip = base.clone().add(U);
    const sum = U.clone().add(second);
    const beside = (v, k) => { const n = v3(-v.y, v.x, 0).normalize().multiplyScalar(k); return [n.x * 1.9, n.y * 0.75, 0]; };
    const hand = U.x * second.y - U.y * second.x >= 0 ? 1 : -1;
    h.u.set(base, U, `${names.tags[0]} ${fmt(s.u.s, 3)}`, beside(U, -0.36 * hand).map((q, i) => q - 0.4 * U.getComponent(i)));
    h.w.set(tip, second, `${names.tags[1]} ${fmt(s.w.s, 3)}`, beside(second, -0.36 * hand).map((q, i) => q - 0.4 * second.getComponent(i)));
    h.u.hold(!ctx.blind); h.w.hold(!ctx.blind);
    h.r.set(base, sum.clone().normalize(), c.speed * Kv, `${names.tags[2]} ${fmt(c.speed, 3)} ${s.unit}`, sum.clone().multiplyScalar(0.25).add(v3(0, sum.y < -0.3 ? -0.3 : 0.32, 0)));
    tags.hint.position.copy(tip).add(v3(0.2, 0.42, 0));
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.bodies[names.body].o, r: 0.2 }];
  },
  law: (state) => (state && NAMES[state.kind]?.minus
    ? [String.raw`\vec v_{CT} = \vec v_{CE} + \vec v_{ET} = \vec v_{CE} - \vec v_{TE}`]
    : [String.raw`\vec v_{PG} = \vec v_{PF} + \vec v_{FG}`, String.raw`t_{\text{cross}} = \dfrac{w}{v_{\perp}}`]),
  readoutCells(state, computed) {
    const names = NAMES[state.kind];
    const rows = [
      [`Speed of the ${names.r}`, `${fmt(computed.speed, 4)} ${state.unit}`],
      ['Direction, from east', `${fmt(computed.dirDeg, 4)}°`],
      ['Compass bearing', `${computed.compass.toFixed(1)}°`],
      ['From white to gold', `${fmt(computed.driftDeg, 4)}°`],
    ];
    if (state.kind === 'river') {
      rows.push(['Time to cross', `${fmt(computed.crossTime, 4)} s`]);
      rows.push(['Lands downstream by', `${fmt(computed.drift, 4)} m`]);
    }
    return rows;
  },
  coach(state, computed) {
    const names = NAMES[state.kind];
    const body = names.minus
      ? [
        String.raw`Each vehicle has a velocity over the ground. Seen from the truck, the ground itself moves at $-\vec v_{TE}$, so the car's velocity there is $\vec v_{CE} - \vec v_{TE}$: $${fmt(computed.speed, 4)}$ ${state.unit}. Subtracting a velocity is adding its opposite, the teal arrow.`,
      ]
      : [
        String.raw`The white arrow is where the ${state.kind === 'river' ? 'boat points' : 'plane points'}: its heading. The gold arrow is where it goes: its track. They differ by $${fmt(computed.driftDeg, 3)}^\circ$ because the ${names.w} carries it sideways.`,
      ];
    if (state.kind === 'river') {
      body.push(String.raw`Only the part of the gold arrow across the river, $${fmt(computed.ry, 3)}$ m/s, gets the boat over: $t = w/v_\perp = ${fmt(computed.crossTime, 4)}$ s. In that time the part along the river carries it $${fmt(computed.drift, 4)}$ m downstream.`);
    }
    body.push(String.raw`<b>What the model leaves out.</b> Each velocity is taken as one steady vector. A real river runs faster in the middle than at the banks, and a real wind changes with height and from minute to minute. The frames move at constant velocity, so they agree on every acceleration.`);
    return { title: 'Heading and track', body };
  },
});
