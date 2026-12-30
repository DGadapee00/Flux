/**
 * Application lab: a pilot who must fly a set course in a wind.
 *
 * Shows that to hold a track you point the nose into the wind, by an angle set by the crosswind
 * alone, and that a crosswind costs ground speed too, because part of the airspeed is spent
 * cancelling it.
 *
 * Numbers: OpenStax University Physics Vol. 1 §4.5, "Flying a Plane in a Wind": 300 km/h in still
 * air, a 90 km/h wind from the northeast, a track due north. The book prints a heading 12° east of
 * north and a ground speed of 230 km/h; unrounded they are 12.25° and 229.5 km/h. A Cessna 172
 * cruises at about 120 kn true airspeed (Cessna 172S Pilot's Operating Handbook, cruise
 * performance). An airliner such as the Boeing 737-800 cruises at Mach 0.785, about 450 kn at
 * 35 000 ft (Boeing 737 airport planning document), where the jet stream can blow at 150 kn and
 * more (NOAA National Weather Service, JetStream). The closed form is `headingForTrack`, by
 * components. The check is the pilot's sine rule: sin(WCA) = crosswind / airspeed, and
 * ground speed = airspeed · cos(WCA) − headwind.
 */
import { MPS_PER_KMH, MPS_PER_KNOT } from '@flux/subjects/convert.js';
import { headingForTrack } from '@flux/subjects/mechanics/kinematics.js';
import { fromAngle2D } from '@flux/subjects/mechanics/vectors.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { WHITE, createAim, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { createBody, v3 } from '../scene/bodies.js';
import { createMap, easeFrame, flat3 } from '../scene/frames.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, atan2, hypot, max, min, round } = Math;
const DEG = Math.PI / 180;
/** Knots to km/h, through the exact definitions. */
const kn = (x) => Number(((x * MPS_PER_KNOT) / MPS_PER_KMH).toFixed(1));

const show = { ride: false, lost: true };
const scenarios = [
  { id: 'book', short: 'Light plane', name: 'A plane at 300 km/h, wind from the northeast', air: 300, wind: 90, from: 45, track: 0, leg: 300, show },
  { id: 'cessna', short: 'Cessna 172', name: 'A Cessna 172 in a 20 kn crosswind', air: kn(120), wind: kn(20), from: 270, track: 0, leg: 150, show },
  { id: 'airliner', short: 'Airliner', name: 'An airliner into a 150 kn jet stream', air: kn(450), wind: kn(150), from: 270, track: 270, leg: 1000, show },
];

/** Compass bearing (clockwise from north) to the lab's math angle (counterclockwise from east), and back. */
const toMath = (bearing) => 90 - bearing;
const toBearing = (deg) => ((((90 - deg) % 360) + 360) % 360);
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

/** The wind as a velocity: it blows toward the bearing opposite the one it comes from. */
const windVector = (s) => fromAngle2D(s.wind, toMath(s.from + 180));

const time = clock({ end: () => 1, watch: 6.5 });

function build(ctx) {
  const stage = createStage(ctx);
  const map = createMap(stage);
  const link = (color, width, o = {}) => createLink(stage, { color, width, opacity: 0.9, ...o });
  const far = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const ghost = createBody(stage, 'planeTop', 0xc0503f);
  ghost.o.traverse((o) => { if (o.material) Object.assign(o.material, { transparent: true, opacity: 0.45 }); });
  return {
    stage, map, far, turn: grip(far, 0.45), near: stage.bead(0.09, M.white, false),
    course: link(M.white, 1.6, { opacity: 0.45, answer: false }), path: link(M.gold, 3.4), lost: link(M.red, 2.2, { opacity: 0.75 }),
    plane: createBody(stage, 'planeTop', 0x4f86a8), ghost,
    wind: createAim(stage, { color: M.teal, css: CSS.teal, rank: 8, reach: 0.42 }),
    air: stage.force(M.white, WHITE, 7), ground: stage.force(M.gold, CSS.gold, 9),
    angle: createLines(stage, { width: 2, opacity: 0.9, answer: true }),
    tags: {
      angle: stage.tag('', { rank: 6, answer: true }),
      leg: stage.tag('', { rank: 5, given: true }),
      frame: stage.tag('', { cls: 'live', rank: 6, given: true }),
      lost: stage.tag('', { cls: 'part', color: CSS.red, rank: 6, answer: true }),
      none: stage.tag('The crosswind is faster than the plane', { cls: 'live', rank: 9, answer: true }),
      hint: stage.tag('Drag the wind', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'wind-triangle', exam: 'u2', title: 'Wind triangle', app: true, scenarios,
  hint: 'Drag the wind’s tip, or the end of the course. The plane finds the heading that holds it.',
  scene: {
    views: { map: { label: 'Map', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.2, h: 4.1 } },
    hand: {
      parts: (h) => [{ grip: h.wind.grip, axis: 'xy', key: 'wind' }, { grip: h.turn, axis: 'xy', key: 'track' }],
      down(s, h, { key }) { take(s, h); if (key === 'track') s.t = 0; },
      move(s, h, at, { key }) {
        if (key === 'track') { s.track = round(toBearing(atan2(at.y - h.near.position.y, at.x - h.near.position.x) / DEG)) % 360; return; }
        const [x, y] = [(at.x - h.P.x) / h.Kv, (at.y - h.P.y) / h.Kv];
        s.wind = min(400, max(0, round(hypot(x, y) / 2) * 2));
        if (s.wind > 0) s.from = round(toBearing(atan2(-y, -x) / DEG)) % 360;
      },
      up(s, h) { h.held = false; runOn(s); },
    },
  },
  sliders: [
    ['air', 'Airspeed (km/h)', [100, 1000, 1]],
    ['wind', 'Wind speed (km/h)', [0, 400, 1], CSS.teal],
    ['from', 'Wind from (compass °)', [0, 360, 1], CSS.teal],
    ['track', 'Course to fly (compass °)', [0, 360, 1], CSS.gold],
    ['leg', 'Length of the leg (km)', [10, 2000, 10]],
  ],
  switches: [['ride', 'Ride the air'], ['lost', 'No correction']],
  note: 'Red is the same plane with its nose on the course and no correction.',
  ...time,
  predictions: [
    {
      id: 'wt-headwind',
      scenario: 'book',
      ask: String.raw`The same $90\ \mathrm{km/h}$ wind swings round to blow from due north, straight down the course. What happens to the correction the pilot needs and to the ground speed?`,
      apply(s) { s.from = 0; },
      watch: [
        { id: 'correction', label: 'the heading correction', get: (c) => c.correction },
        { id: 'ground', label: 'the ground speed', get: (c) => c.ground },
      ],
      mode: 'dir',
      expect: { correction: 'smaller', ground: 'smaller' },
      why: String.raw`The correction cancels the crosswind, and a wind straight down the course has none, so the nose points due north. All $90\ \mathrm{km/h}$ now pushes against the plane: $300 - 90 = 210\ \mathrm{km/h}$, down from $229.5$.`,
    },
    {
      id: 'wt-crosswind',
      scenario: 'cessna',
      ask: String.raw`The Cessna flies at $222\ \mathrm{km/h}$ through the air, and the wind blows straight across its course. The wind neither helps nor hinders along the course. Is the ground speed equal to the airspeed?`,
      apply() {},
      watch: [{ id: 'equal', label: 'the ground speed equals the airspeed', get: (c, s) => Math.abs(c.ground - s.air) < 1e-6, mode: 'bool' }],
      expect: { equal: false },
      why: String.raw`To hold the course the nose turns into the wind, so part of the airspeed points across the course to cancel the wind. Only $v_{\text{air}}\cos(\text{WCA})$ is left along it: $\sqrt{222.2^2 - 37.0^2} = 219.1\ \mathrm{km/h}$. A crosswind always costs some ground speed.`,
    },
    {
      id: 'wt-turn',
      scenario: 'airliner',
      ask: String.raw`The jet stream turns to blow from the south, straight across the westbound course, at the same $278\ \mathrm{km/h}$. What happens to the ground speed and to the heading correction?`,
      apply(s) { s.from = 180; },
      watch: [
        { id: 'ground', label: 'the ground speed', get: (c) => c.ground },
        { id: 'correction', label: 'the heading correction', get: (c) => c.correction },
      ],
      mode: 'dir',
      expect: { ground: 'bigger', correction: 'bigger' },
      why: String.raw`Head on, the whole wind subtracts: $833 - 278 = 556\ \mathrm{km/h}$. Across the course the airliner turns $19.5^\circ$ into it and keeps $833\cos 19.5^\circ = 786\ \mathrm{km/h}$. A crosswind costs much less than a headwind of the same speed.`,
    },
  ],
  recompute(state, computed) {
    const sol = headingForTrack({ airspeed: state.air, wind: windVector(state), trackDeg: toMath(state.track) });
    computed.ok = !!sol;
    computed.heading = sol ? toBearing(sol.headingDeg) : NaN;
    // A correction to the right of the course (clockwise) is positive: the compass turns the other way to the maths.
    computed.correction = sol ? -sol.correctionDeg : NaN;
    computed.ground = sol ? sol.groundSpeed : NaN;
    computed.minutes = sol && sol.groundSpeed > 0 ? (60 * state.leg) / sol.groundSpeed : NaN;
    const rel = (state.from - state.track) * DEG;
    computed.headwind = state.wind * Math.cos(rel);
    computed.crosswind = state.wind * Math.sin(rel);
    computed.airVec = sol ? sol.air : null;
    computed.groundVec = sol ? sol.ground : null;
  },
  second(state) {
    // The sine rule in the triangle of airspeed, wind and ground speed.
    const rel = (state.from - state.track) * DEG;
    const cross = state.wind * Math.sin(rel);
    const head = state.wind * Math.cos(rel);
    if (Math.abs(cross) > state.air) return { ok: false };
    const wca = Math.asin(cross / state.air);
    const ground = state.air * Math.cos(wca) - head;
    return {
      ok: true,
      correction: wca / DEG,
      heading: toBearing(toMath(state.track + wca / DEG)),
      ground,
      minutes: ground > 0 ? (60 * state.leg) / ground : NaN,
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const t = ctx.blind ? 0 : min(1, max(0, s.t));
    const w = windVector(s);
    const dir = fromAngle2D(1, toMath(s.track));
    // The leg starts low on the course, so the arrows still fit when it ends.
    const [LEG, HOME] = [5, -3.1];
    const ride = easeFrame(h, s.show.ride === true, ctx.dt);
    // The run is one leg, drawn LEG long. Without a way through, the plane stays where it is.
    const goes = c.ok && c.ground > 0;
    const K = goes ? LEG / c.ground : 0;
    const slide = (u) => flat3(w, -ride * K * (u - 0.5));
    const now = slide(t);
    const at = (v, u) => flat3(dir, HOME).add(flat3(v, K * u)).add(slide(u));
    map.draw({ ground: now, medium: flat3(w, K * (t - 0.5)).add(now), along: flat3(w, 1 / (s.wind || 1)), speed: s.wind, river: null });
    const [A, B] = [flat3(dir, HOME).add(now), flat3(dir, HOME + LEG).add(now)];
    h.course.set(A.toArray(), B.toArray());
    h.near.position.copy(A);
    h.far.position.copy(B);
    h.turn.visible = !ctx.blind && ride === 0;
    stage.say(tags.leg, `${fmt(s.leg, 4)} km`);
    tags.leg.position.copy(B).add(v3(dir.y > 0.5 || dir.y < -0.5 ? 0.75 : 0, abs(dir.y) > 0.5 ? 0 : 0.35, 0));

    const ground = c.groundVec || { x: 0, y: 0 };
    const P = at(ground, t);
    h.P = P;
    const heading = c.ok ? toMath(c.heading) * DEG : toMath(s.track) * DEG;
    h.plane.place(P.x, P.y, heading, 0.95, 0.15);
    h.path.set(at(ground, 0).toArray(), P.toArray());
    h.path.o.material.color.set(ride > 0.5 ? M.white : M.gold);
    if (!goes) h.path.hide();

    // The same plane with its nose on the course: the wind carries it off.
    const lost = s.show.lost !== false && goes && !ctx.blind;
    const free = { x: s.air * dir.x + w.x, y: s.air * dir.y + w.y };
    // It leaves the picture if the wind is strong, so it stops at the edge.
    const inside = (q) => abs(q.x) < map.x[1] - 0.25 && abs(q.y) < map.y[1] - 0.25;
    let last = t;
    while (last > 0 && !inside(at(free, last))) last -= 0.01;
    const Q = at(free, max(0, last));
    h.ghost.o.visible = lost;
    h.ghost.place(Q.x, Q.y, toMath(s.track) * DEG, 0.7, 0.05);
    if (lost) h.lost.set(at(free, 0).toArray(), Q.toArray()); else h.lost.hide();
    const missed = abs(c.crosswind) * (s.leg / (c.ground || 1)) * t;
    stage.say(tags.lost, `${fmt(missed, 3)} km off course`);
    tags.lost.position.copy(Q).add(v3(Q.x > P.x ? 0.2 : -0.2, -0.55, 0));
    stage.show(tags.lost, lost && ride < 0.02 && t >= 1 && missed > 0);

    // Wind first, then the airspeed, which has to end on the course line. That is how a pilot draws it.
    if (!h.held) h.Kv = 2 / max(s.air, abs(c.ground) || 0, s.wind);
    const { Kv } = h;
    const O = P.clone().setZ(0.25);
    const W = flat3(w, Kv);
    const side = Math.sign(dir.x * w.y - dir.y * w.x) || 1;
    const out = v3(-dir.y * side, dir.x * side, 0);
    // A wind along the course puts all three arrows on one line, so they stand a little apart.
    const apart = abs(c.crosswind) < 0.06 * s.air ? 0.17 : 0;
    const gap = v3(-dir.y, dir.x, 0).multiplyScalar(apart);
    h.wind.set(O, W, `wind ${fmt(s.wind, 3)}`, [out.x * 0.35 + 0.1, -0.32 + out.y * 0.2, 0]);
    h.wind.hold(!ctx.blind);
    h.angle.o.visible = c.ok && abs(c.correction) > 1.5;
    if (c.ok) {
      const from = O.clone().add(W).add(gap);
      const air = flat3(c.airVec, Kv);
      h.air.set(from, air.clone().normalize(), s.air * Kv, `${fmt(s.air, 3)} through the air`, v3(out.x * 1.1, out.y * 0.35 + 1.2 * gap.y, 0).add(v3(3.5 * gap.x, 0, 0)));
      const g = flat3(c.groundVec, Kv);
      h.ground.set(O.clone().sub(gap), g.clone().normalize(), abs(c.ground) * Kv, `${fmt(c.ground, 3)} over the ground`, v3(-out.x * 1.15, -out.y * 0.35 - 1.2 * gap.y, 0).add(v3(-3.5 * gap.x, 0, 0)));
      const [a0, a1] = [toMath(s.track) * DEG, heading];
      const d = atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
      if (h.angle.o.visible) h.angle.draw(arc(P.x, P.y, 0.85, a0, a0 + d, 14).map(([x, y]) => [x, y, 0.2]));
      const m = a0 + d / 2;
      stage.say(tags.angle, `${fmt(abs(c.correction), 3)}°`);
      tags.angle.position.set(P.x + 1.1 * Math.cos(m), P.y + 1.1 * Math.sin(m), 0.2);
    } else { h.air.hide(); h.ground.hide(); }
    stage.show(tags.angle, h.angle.o.visible);
    tags.none.position.set(0, -3.4, 0);
    stage.show(tags.none, !c.ok);
    stage.say(tags.frame, ride > 0.5 ? 'Seen from the air' : 'Seen from the ground');
    tags.frame.position.set(-2.6, map.y[1] - 0.3, 0);
    tags.hint.position.copy(O).add(W).add(v3(-0.2, -0.75, 0));
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.plane.o, r: 0.22 }];
  },
  law: () => [
    String.raw`\vec v_{PG} = \vec v_{PA} + \vec v_{AG}`,
    String.raw`\sin(\text{WCA}) = \dfrac{w_\perp}{v_{PA}},\qquad v_{PG} = v_{PA}\cos(\text{WCA}) - w_\parallel`,
  ],
  readoutCells(state, computed) {
    if (!computed.ok) {
      return [
        ['Heading to hold the course', 'none: the crosswind is faster than the plane'],
        ['Crosswind', `${fmt(Math.abs(computed.crosswind), 4)} km/h`],
      ];
    }
    return [
      ['Heading to hold the course', `${fmt(computed.heading, 4)}°`],
      ['Ground speed', `${fmt(computed.ground, 4)} km/h`],
      ['Turn into the wind by', `${fmt(Math.abs(computed.correction), 4)}° ${computed.correction >= 0 ? 'right' : 'left'} of the course`],
      ['Time for the leg', `${fmt(computed.minutes, 4)} min`],
      ['Headwind part of the wind', `${fmt(computed.headwind, 4)} km/h`, computed.headwind > 0 ? 'warn' : ''],
      ['Crosswind part of the wind', `${fmt(Math.abs(computed.crosswind), 4)} km/h`],
    ];
  },
  coach(state, computed) {
    return {
      title: 'Point into the wind, fly the course',
      body: [
        String.raw`The plane's velocity over the ground is its velocity through the air plus the wind's: $\vec v_{PG} = \vec v_{PA} + \vec v_{AG}$. The wind is given; the pilot chooses only where the nose points. To stay on the course, the airspeed must cancel the wind's part across it: $v_{PA}\sin(\text{WCA}) = w_\perp$. Here that is $${fmt(Math.abs(computed.crosswind), 3)}$ km/h, so the nose turns $${fmt(Math.abs(computed.correction), 3)}^\circ$ into the wind.`,
        String.raw`What is left of the airspeed points along the course, $v_{PA}\cos(\text{WCA})$, and the wind's other part adds or subtracts: a ground speed of $${fmt(computed.ground, 4)}$ km/h. Flight planners compute this triangle for every leg, because the ground speed sets the fuel.`,
        String.raw`<b>What the model leaves out.</b> The wind here is one steady vector. A real wind changes with height and along the route, so pilots take a forecast for each leg and correct in flight. Airspeed is the true airspeed; the instrument reads less at altitude, where the air is thin. Compass headings need the local magnetic variation added. Over long legs the shortest route on the curved Earth is a great circle whose course changes as the plane flies. Climb and descent are left out.`,
      ],
    };
  },
});
