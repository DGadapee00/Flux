import * as THREE from 'three';
import { FLANGE as F } from '@flux/subjects/design/flange.js';
import { HOLES, matte, metal } from './metal.js';
import { capShape, ease, mesh, revolve, rod, turned } from './solids.js';

/**
 * The bolted joint, from the drawing's dimensions. One unit is one inch. The sealing face is y = 0: our flange and
 * the line are above it, the engine's flange is below. It is cut open along z = 0, with the near half taken away.
 */
const g = F.groove;
const T = F.thickness;
export const LINE = 3.4; // how much of the line is drawn above the flange

/** Our flange alone, face down. `deep` is how deep the groove is cut and `skim` how much is off the face. */
export function flangeProfile({ deep = g.depth, tube = 0 } = {}) {
  const [ro, ri, hub] = [F.od / 2, F.bore / 2, F.hub / 2];
  const pts = [[ri, 0], [g.id / 2, 0], [g.id / 2, deep], [g.od / 2, deep], [g.od / 2, 0], [ro, 0], [ro, T], [hub, T], [hub, F.length + tube], [ri, F.length + tube]];
  return ease(pts, { 0: 0.02, 2: [0.015, 3], 3: [0.015, 3], 5: 0.03, 6: 0.03, 7: [0.09, 5], ...(tube ? {} : { 8: 0.03, 9: 0.02 }) });
}
const mateProfile = () => ease([[F.bore / 2, 0], [F.od / 2, 0], [F.od / 2, -F.matePlate], [1.05, -F.matePlate], [1.05, -1.7], [F.bore / 2, -1.7]], { 1: 0.03, 2: 0.03, 3: [0.12, 5] });

/** The walls of the bolt holes, which the shader only cuts through the faces. */
export function holeWalls(y0, y1, material) {
  const wall = new THREE.CylinderGeometry(F.hole / 2, F.hole / 2, y1 - y0, 28, 1, true).translate(0, (y0 + y1) / 2, 0);
  const all = new THREE.Group();
  for (const h of HOLES) { const m = mesh(wall, material); m.position.set(h.x, 0, h.y); all.add(m); }
  return all;
}

/** Words cut into the outside edge. */
export function engraving(text, r, y, h, arc, color = 'rgba(20,22,26,.8)') {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 64 });
  const x = c.getContext('2d');
  x.font = '500 40px "Courier New", monospace';
  x.textAlign = 'center';
  x.fillStyle = color;
  x.fillText(text, 512, 46, 1000);
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 8;
  const geo = new THREE.CylinderGeometry(r, r, h, 40, 1, true, -arc / 2, arc).translate(0, y, 0);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
}

/** One flange as a loose part, in any metal. */
export function looseFlange(material = metal({ holes: true }), { holes = true, words = true } = {}) {
  const part = new THREE.Group();
  const body = turned(flangeProfile(), material);
  part.add(body);
  if (holes) part.add(holeWalls(0, T, metal({ color: 0x9fa4aa, rough: 0.4, side: THREE.BackSide, rings: 0.8 })));
  if (words) part.add(engraving('20417-01 B   S/N 007   316L   HT 8K2214', F.od / 2 + 0.002, T / 2, 0.15, 1.75));
  part.userData = { body, material };
  return part;
}

/** A 12-point head: two hexagons, one turned by 30°. */
export function twelve(r, h) {
  const s = new THREE.Shape();
  for (let k = 0; k <= 24; k++) { const a = (k * Math.PI) / 12; const q = k % 2 ? r * 0.885 : r; s[k ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); }
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).rotateX(-Math.PI / 2);
}

export function buildJoint() {
  const root = new THREE.Group();
  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const cutting = []; // materials the cut goes through
  const caps = new THREE.Group();
  const steel = metal({ holes: true, color: 0xced2d6 });
  const dark = metal({ holes: true, color: 0xa3a39f, rough: 0.46 });
  const plain = metal({ color: 0xc4c8cd, rough: 0.36, rings: 0.12 });
  const inner = metal({ color: 0x9fa4aa, rough: 0.4, side: THREE.BackSide });
  const a286 = metal({ color: 0xbfae93, rough: 0.28, rings: 0.2, aniso: 0.3 });
  const ptfe = matte(0xe9efe4, 0.5);
  cutting.push(steel, dark, plain, inner, ptfe);
  const face = (color) => metal({ color, metalness: 0, rough: 0.8, rings: 0, aniso: 0, holes: true });
  const paint = { ours: face(0x46a6c4), theirs: face(0x848c97), seal: matte(0x83c167, 0.7) };
  const capped = (group, profile, material) => {
    // The cut faces: the hole shader opens them where the cut passes through a bolt hole.
    for (const shape of capShape(profile)) {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
      m.position.z = 0.001;
      m.userData.cap = true;
      group.add(m);
    }
  };

  const flange = new THREE.Group();
  const ours = flangeProfile({ tube: 0 });
  const words = engraving('20417-01 B   S/N 007   316L   HT 8K2214', F.od / 2 + 0.002, T / 2, 0.15, 1.75);
  cutting.push(words.material);
  flange.add(turned(ours, steel), holeWalls(0, T, inner), words);
  // The weld to the line, with its small bead, then the line.
  const bead = Array.from({ length: 9 }, (_, i) => { const a = (Math.PI * i) / 8; return [F.hub / 2 - 0.004 + 0.022 * Math.sin(a), F.length + 0.06 - 0.06 * Math.cos(a)]; });
  const line = [[F.bore / 2, F.length], [F.hub / 2, F.length], [F.hub / 2, F.length + LINE], [F.bore / 2, F.length + LINE]];
  const weld = turned([...bead, [F.bore / 2 + 0.02, F.length + 0.12], [F.bore / 2 + 0.02, F.length]], plain);
  flange.add(weld, turned(line, plain));
  capped(flange, ours, paint.ours);
  capped(flange, line, paint.ours);

  const engine = new THREE.Group();
  const mate = mateProfile();
  engine.add(turned(mate, dark), holeWalls(-F.matePlate, 0, inner));
  capped(engine, mate, paint.theirs);

  const seal = new THREE.Group();
  const [a, b] = [g.id / 2 + 0.02, g.od / 2 - 0.02];
  // Pressed flat when the joint is closed; it stands out of the groove when it is open.
  const ring = ease([[a, 0], [b, 0], [b, g.depth], [a, g.depth]], { 0: [0.03, 4], 1: [0.03, 4], 2: [0.03, 4], 3: [0.03, 4] });
  seal.add(turned(ring, ptfe));
  capped(seal, ring, paint.seal);

  const bolts = new THREE.Group();
  const nuts = new THREE.Group();
  const r = F.bolt.d / 2;
  const pitch = 1 / F.bolt.pitch;
  const thread = [[0, -1.04]];
  thread.push([r - 0.03, -1.04]);
  for (let y = -1.0; y < -0.42; y += pitch) thread.push([r - 0.022, y], [r, y + pitch / 2]);
  thread.push([r, -0.4], [r, T + 0.06], [0, T + 0.06]);
  const shank = revolve(thread, { seg: 28 });
  const washer = revolve(ease([[r, 0], [0.235, 0], [0.235, 0.05], [r, 0.05]], { 1: 0.01, 2: 0.01 }), { seg: 40 });
  const collar = revolve(ease([[0, 0], [0.222, 0], [0.2, 0.06], [0, 0.06]], {}), { seg: 40 });
  const head = twelve(0.172, 0.17);
  const nut = twelve(0.172, 0.2);
  const stripe = matte(0xe8762c, 0.5);
  HOLES.forEach((h, i) => {
    const one = new THREE.Group();
    const add = (group, geometry, y, material = a286, turn = 0) => { const m = mesh(geometry, material); m.position.y = y; m.rotation.y = turn; group.add(m); return m; };
    add(one, shank, 0);
    add(one, washer, T + 0.001, plain);
    add(one, collar, T + 0.05);
    add(one, head, T + 0.12, a286, i * 0.7);
    one.position.set(h.x, 0, h.y);
    const under = new THREE.Group();
    add(under, washer, -F.matePlate - 0.051, plain);
    add(under, collar, -F.matePlate - 0.11).scale.y = 1;
    add(under, nut, -F.matePlate - 0.32, a286, i * 1.1);
    under.position.copy(one.position);
    // Torque stripe: a line of paint from the bolt to the plate. If the bolt turns, the line breaks.
    const mark = mesh(new THREE.BoxGeometry(0.2, 0.006, 0.035), stripe);
    mark.position.set(0.18, T + 0.054, 0);
    const over = mesh(new THREE.BoxGeometry(0.1, 0.006, 0.035), stripe);
    over.position.set(0.1, T + 0.306, 0);
    one.add(mark, over);
    one.userData.near = under.userData.near = h.y > 0.1; // gone with the near half. A bolt on the cut stays whole, as on a drawing.
    bolts.add(one);
    nuts.add(under);
  });
  root.add(flange, engine, seal, bolts, nuts);

  const parts = { root, flange, engine, seal, bolts, nuts, steel, dark, plain, ptfe, paint, cut };
  let open = null;
  parts.open = (on) => {
    if (on === open) return;
    open = on;
    for (const m of cutting) { m.clippingPlanes = on ? [cut] : null; m.needsUpdate = true; }
    root.traverse((o) => { if (o.userData.cap) o.visible = on; });
    for (const group of [bolts, nuts]) for (const b1 of group.children) b1.visible = !(on && b1.userData.near);
  };
  /** Pulls the joint apart along its axis, 0 to 1. */
  parts.apart = (e) => {
    flange.position.y = 1.0 * e;
    engine.position.y = -0.9 * e;
    seal.position.y = 0.05 * e;
    bolts.position.y = 2.5 * e;
    nuts.position.y = -1.5 * e;
  };
  parts.frost = (f) => { for (const m of [steel, dark, plain, a286]) m.userData.uniforms.uFrost.value = f; };
  parts.open(false);
  parts.apart(0);
  return parts;
}
