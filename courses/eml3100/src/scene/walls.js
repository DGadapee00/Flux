/**
 * What heat goes through, cut open: a stud wall, an attic ceiling and a furnace door. Each is a stack of
 * layers, and the layers that hold the heat back carry their share of the wall's resistance. So a share u of
 * the way through, counted in resistance, is a place in the picture, and the picture and the graph agree on
 * where the heat is.
 *
 * The specks are heat on its way. Each is the same number of joules all the way through. Its colour is the
 * temperature where it is, and its area grows as 1/T, which is the entropy it carries.
 */
import { M, THREE } from '@flux/shells/scene/stage.js';
import { drift } from './drift.js';
import { part, rod, std, waterColour } from './solids.js';

const { max, min, sqrt } = Math;
const m4 = new THREE.Matrix4();
const HIGH = 3.5; // the piece of wall in the picture
const DEEP = 1.6;
const N = 26;

/** Along the way through: [name, width in the picture, share of the resistance]. Thicknesses are not to scale. */
const STACKS = {
  wall: [['board', 0.12, 0], ['wool', 1.25, 0.8], ['foam', 0.34, 0.2], ['siding', 0.14, 0]],
  ceiling: [['board', 0.12, 0], ['wool', 1.75, 1]],
  furnace: [['brick', 1.05, 0.55], ['wool', 0.6, 0.45], ['steel', 0.12, 0]],
};
const LOOK = {
  board: std(0xd9d5cc, { roughness: 0.95 }), wool: std(0xd98f9b, { roughness: 1 }), foam: std(0x7fa9c9, { roughness: 0.9 }), siding: std(0x9aa3a8, { roughness: 0.8 }),
  brick: std(0xc08a5c, { roughness: 1 }), steel: std(0x7b828a, { metalness: 0.45, roughness: 0.4 }), wood: std(0xb98a58, { roughness: 0.9 }), pale: std(0xe6d5b0, { roughness: 1 }),
};
const box = (group, w, h, d, material, at) => part(group, new THREE.BoxGeometry(w, h, d), material, at);

/** The layers from the warm side, x = 0, to the cold side. Everything else in the group is set around them. */
function stack(kind) {
  const group = new THREE.Group();
  const wide = STACKS[kind].reduce((sum, [, w]) => sum + w, 0);
  let x = -wide / 2;
  const places = [];
  for (const [name, w, share] of STACKS[kind]) {
    box(group, w, HIGH, DEEP, LOOK[name], [x + w / 2, 0, -DEEP / 2]);
    places.push({ name, x, w, share });
    x += w;
  }
  return { group, wide, places, through(u) {
    let left = min(1, max(0, u));
    for (const q of places) { if (!q.share) continue; if (left <= q.share + 1e-9) return q.x + (q.w * left) / q.share; left -= q.share; }
    return places.at(-1).x;
  } };
}
/** Tufts drawn on the cut face of the wool. */
function tufts(o, name) {
  const q = o.places.find((p) => p.name === name);
  const line = new THREE.MeshBasicMaterial({ color: 0xf2c3ca, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 9; i++) {
    const y = -HIGH / 2 + ((i + 0.5) * HIGH) / 9;
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => new THREE.Vector3(q.x + (q.w * (k + 0.4)) / 9, y + (k % 2 ? 0.13 : -0.13), 0.01)));
    o.group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 50, 0.014, 5), line));
  }
}

function houseWall() {
  const o = stack('wall');
  tufts(o, 'wool');
  const wool = o.places.find((p) => p.name === 'wool');
  // The plates at the top and bottom of the frame, and the laps of the siding.
  for (const k of [-1, 1]) box(o.group, wool.w, 0.3, DEEP + 0.02, LOOK.wood, [wool.x + wool.w / 2, k * (HIGH / 2 - 0.15), -DEEP / 2 + 0.01]);
  const end = o.places.at(-1);
  for (let i = 0; i < 7; i++) box(o.group, 0.09, 0.46, DEEP, LOOK.siding, [end.x + end.w + 0.02, -HIGH / 2 + 0.25 + i * 0.5, -DEEP / 2]).rotation.z = 0.09;
  // Indoors: the floor alone, so the picture stays clear.
  box(o.group, 1, 0.12, DEEP, LOOK.wood, [-o.wide / 2 - 0.5, -HIGH / 2 + 0.06, -DEEP / 2]);
  return o;
}
function ceiling() {
  const o = stack('ceiling');
  tufts(o, 'wool');
  // The joists stand in the wool. The stack is turned later, so that the way through points up.
  const wool = o.places.find((p) => p.name === 'wool');
  for (const k of [-1, 1]) box(o.group, 1.05, 0.26, DEEP + 0.02, LOOK.wood, [wool.x + 0.525, k * 1.05, -DEEP / 2 + 0.01]);
  return o;
}
function furnaceDoor() {
  const o = stack('furnace');
  tufts(o, 'wool');
  const joint = new THREE.MeshBasicMaterial({ color: 0x7c5434 });
  for (let i = 1; i < 7; i++) box(o.group, 1.05, 0.03, 0.02, joint, [o.places[0].x + 0.525, -HIGH / 2 + i * 0.5, 0.005]);
  for (let i = 0; i < 7; i++) box(o.group, 0.03, 0.5, 0.02, joint, [o.places[0].x + (i % 2 ? 0.35 : 0.7), -HIGH / 2 + 0.25 + i * 0.5, 0.005]);
  const out = o.places.at(-1);
  part(o.group, rod(0.05, 1), LOOK.steel, [out.x + 0.42, 0, -0.6]);
  for (const k of [-1, 1]) part(o.group, rod(0.04, 0.32).rotateZ(Math.PI / 2), LOOK.steel, [out.x + 0.26, 0.42 * k, -0.6]);
  // The fire's side glows.
  const glow = part(o.group, new THREE.PlaneGeometry(1.3, HIGH), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), [o.places[0].x - 0.65, 0, -0.2]);
  const ink = [[0.55, 0.12, 0.04, 0], [1, 0.45, 0.12, 0.85], [0.55, 0.12, 0.04, 0], [1, 0.45, 0.12, 0.85]].flat();
  glow.geometry.setAttribute('color', new THREE.Float32BufferAttribute(ink, 4));
  return o;
}

/** `at` is the middle of the wall. */
export function createWalls(stage, at) {
  const holder = stage.add(new THREE.Group());
  holder.position.set(at[0], at[1], 0);
  // Turned a little, so that the piece of wall shows its depth.
  holder.rotation.set(0.14, -0.3, 0);
  const all = { wall: houseWall(), ceiling: ceiling(), furnace: furnaceDoor() };
  for (const [kind, o] of Object.entries(all)) {
    const turned = new THREE.Group();
    turned.add(o.group);
    if (kind === 'ceiling') { o.group.rotation.z = Math.PI / 2; turned.scale.setScalar(0.8); }
    o.turned = turned;
    holder.add(turned);
  }
  const heat = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  heat.frustumCulled = false;
  heat.renderOrder = 5;
  holder.add(heat);
  const here = stage.bead(0.13, M.yellow, true);
  const spot = new THREE.Vector3();
  return {
    here,
    /**
     * `T(u)` is the temperature in K a share u through, `f(T)` its colour from 0 to 1, `many` the share of the
     * specks to show, `go` the time in crossings, and `u` where the dot on the graph is.
     */
    draw(kind, { T, f, many, go, u }) {
      for (const [k, o] of Object.entries(all)) o.turned.visible = k === kind;
      const o = all[kind];
      const up = kind === 'ceiling';
      const k = o.turned.scale.x;
      const place = (x, y) => (up ? [-y * k, x * k] : [x * k, y * k]);
      const past = 0.75; // the specks come out of the room and go on into the air outside
      const reach = o.wide / 2 + past;
      heat.count = Math.round(N * many);
      for (let i = 0; i < heat.count; i++) {
        const [along, across] = drift(i, go);
        const x = -reach + 2 * reach * along;
        const inside = o.places.filter((q) => q.share);
        // Back from the place to the share of the resistance behind it.
        let w = 0;
        for (const q of inside) w += q.share * min(1, max(0, (x - q.x) / q.w));
        const t = T(w);
        const r = 0.062 * sqrt(T(0) / t);
        const [px, py] = place(x, (across - 0.5) * (HIGH - 0.9));
        heat.setMatrixAt(i, m4.makeScale(r, r, r).setPosition(px, py, 0.12));
        heat.setColorAt(i, waterColour(f(t)));
      }
      heat.instanceMatrix.needsUpdate = true;
      if (heat.instanceColor) heat.instanceColor.needsUpdate = true;
      const [hx, hy] = place(o.through(u), up ? -1.45 : 1.35);
      holder.updateMatrixWorld();
      here.position.copy(holder.localToWorld(spot.set(hx, hy, 0.2)));
      const side = o.wide / 2 + 0.75;
      const [a, b] = [place(-side, 0), place(side, 0)];
      return { warm: [at[0] + a[0], at[1] + a[1]], cold: [at[0] + b[0], at[1] + b[1]], up, high: (HIGH / 2) * k };
    },
  };
}
