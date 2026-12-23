import * as THREE from 'three';
import { FLANGE as F } from '@flux/subjects/design/flange.js';
import { matte, metal } from './metal.js';
import { ease, mesh, revolve, rod } from './solids.js';
import { engraving, flangeProfile, holeWalls } from './joint.js';

/**
 * The part as each operation leaves it. `stock(op, p)` is the metal's section with that operation a share `p` done, so the
 * shape is cut where the tool is. Lengths are inches along the part's axis, with the sealing face at y = 0.
 */
export const BAR = { r: 2.125, y0: -0.1, y1: 1.1 };
const [RO, RI, HUB, T, L] = [F.od / 2, F.bore / 2, F.hub / 2, F.thickness, F.length];
export const FOUND = F.found.groove; // serial 007's groove came out this deep
const GRIP = 0.24; // the first set-up holds this much of the rim, so it is turned in the second
const mix = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
const part = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));

export function stock(op, p = 1) {
  const { r, y0, y1 } = BAR;
  if (op === 'bar') return { pts: [[0, y0], [r, y0], [r, y1], [0, y1]], tool: null };
  if (op === 'hub') {
    // Face the end, turn the rim, take the hub down in passes, then bore through.
    const top = mix(y1, L, part(p, 0, 0.1) >= 1 ? 1 : 0);
    const rim = mix(top, GRIP, part(p, 0.1, 0.25));
    const passes = 5;
    const q = part(p, 0.25, 0.72) * passes;
    const n = Math.min(passes - 1, Math.floor(q));
    const deep = (k) => mix(RO, HUB, k / passes);
    const at = mix(top, T, q - n);
    const bored = mix(top, y0, part(p, 0.72, 1));
    const pts = [[0, y0], [r, y0], [r, rim], [RO, rim], [RO, T]];
    if (q <= 0) pts.push([RO, top]);
    else pts.push([deep(n), T], [deep(n), at], [deep(n + 1), at], [deep(n + 1), top]);
    if (p > 0.72) pts.push([RI, top], [RI, bored], [0, bored]);
    else pts.push([0, top]);
    const tool = p < 0.1 ? [mix(r, 0, part(p, 0, 0.1)), top] : p < 0.25 ? [RO, rim] : p < 0.72 ? [deep(n + 1), at] : [RI, bored];
    return { pts: clean(pts), tool, bore: p >= 0.72 };
  }
  if (op === 'face') {
    // Turned round and held by the hub: finish the rim, face off, plunge the groove.
    const rim = mix(y0, GRIP, part(p, 0, 0.25));
    const faced = mix(r, RI, part(p, 0.25, 0.6));
    const deep = mix(0, FOUND, part(p, 0.68, 1));
    const g = F.groove;
    const pts = p >= 0.6
      ? [[RI, 0], [g.id / 2, 0], [g.id / 2, deep], [g.od / 2, deep], [g.od / 2, 0], [RO, 0]]
      : p > 0.25 ? [[RI, y0], [Math.min(faced, RO), y0], [Math.min(faced, RO), 0], [RO, 0]] : [[RI, y0], [RO, y0], [RO, rim], [r, rim], [r, GRIP], [RO, GRIP]];
    pts.push([RO, T], [HUB, T], [HUB, L], [RI, L]);
    const tool = p < 0.25 ? [RO, rim] : p < 0.6 ? [Math.min(faced, RO), 0] : p < 0.68 ? [(g.id + g.od) / 4, -0.2] : [(g.id + g.od) / 4, deep];
    return { pts: clean(pts), tool, plunge: p >= 0.6 };
  }
  return { pts: flangeProfile({ deep: FOUND }), tool: null };
}
/** Drops points that sit on top of the one before. */
const clean = (pts) => pts.filter(([a, b], i) => { const [c, d] = pts[(i - 1 + pts.length) % pts.length]; return Math.hypot(a - c, b - d) > 1e-5; });

export function buildShop() {
  const root = new THREE.Group();
  const work = new THREE.Group(); // turns with the spindle
  const steel = metal({ holes: true, color: 0xced2d6 });
  const raw = metal({ color: 0x9a9da1, rough: 0.6, rings: 0.9, aniso: 0.2 });
  const tough = metal({ color: 0x5d636b, rough: 0.42, rings: 0.1, aniso: 0.2 });
  const black = metal({ color: 0x3a3e44, rough: 0.5, rings: 0, aniso: 0 });
  const gold = metal({ color: 0xd8b04a, rough: 0.3, rings: 0, aniso: 0 });
  const body = mesh(new THREE.BufferGeometry(), steel);
  const walls = holeWalls(0, T, metal({ color: 0x9fa4aa, rough: 0.4, side: THREE.BackSide }));
  const words = engraving('20417-01 B   S/N 007   316L   HT 8K2214', RO + 0.002, T / 2, 0.15, 1.75);
  work.add(body, walls, words);

  // A three-jaw chuck, its face at y = 0 of this group and its jaws reaching up to grip.
  const chuck = new THREE.Group();
  chuck.add(mesh(revolve(ease([[0.95, -1.5], [3.1, -1.5], [3.1, 0], [0.95, 0]], { 1: 0.06, 2: 0.08 }), { seg: 96 }), tough));
  const jaws = [0, 1, 2].map((k) => {
    const arm = new THREE.Group();
    const jaw = new THREE.Group();
    const base = mesh(new THREE.BoxGeometry(0.95, 0.3, 0.62), black);
    base.position.set(0.5, 0.12, 0);
    const step = mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), tough);
    step.position.set(0.31, 0.31, 0);
    jaw.add(base, step);
    arm.add(jaw);
    arm.rotation.y = (k * 2 * Math.PI) / 3 + 0.5;
    chuck.add(arm);
    return jaw;
  });
  work.add(chuck);

  // The tool: a square holder with a small gold insert at its corner. The insert's tip is the group's origin.
  const holder = new THREE.Group();
  const insert = mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.11, 4).rotateX(Math.PI / 2), gold);
  insert.scale.set(1, 1, 1);
  insert.position.set(0.17, 0.02, 0);
  const shank = mesh(new THREE.BoxGeometry(2.6, 0.55, 0.5), black);
  shank.position.set(1.56, 0.05, -0.3);
  holder.add(insert, shank);
  const boring = new THREE.Group();
  const bar = rod(0.24, 0.05, 3.2, black);
  bar.position.x = -0.3;
  const nose = mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.09, 3).rotateX(Math.PI / 2), gold);
  nose.position.set(-0.09, 0.08, 0);
  boring.add(bar, nose);
  const blade = new THREE.Group(); // the grooving tool, coming straight in
  const w = (F.groove.od - F.groove.id) / 2;
  const tip = mesh(new THREE.BoxGeometry(w * 0.94, 0.5, 0.12), gold);
  tip.position.y = 0.25;
  const stem = mesh(new THREE.BoxGeometry(0.5, 2.2, 0.5), black);
  stem.position.set(0.1, 1.5, -0.24);
  blade.add(tip, stem);

  // The drill, and the touch probe of the measuring machine.
  const drill = new THREE.Group();
  const flute = metal({ color: 0xa9adb3, rough: 0.25, rings: 0, aniso: 0 });
  const twist = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); const q = F.hole / 2; for (let i = 0; i <= 32; i++) { const a = (i / 32) * 2 * Math.PI; const c = q * (0.62 + 0.38 * Math.abs(Math.cos(a)) ** 0.5); s[i ? 'lineTo' : 'moveTo'](c * Math.cos(a), c * Math.sin(a)); } return s; })(), { depth: 1.5, steps: 60, bevelEnabled: false }).rotateX(-Math.PI / 2);
  { const p = twist.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const a = y * 5.2; p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)); } twist.computeVertexNormals(); }
  const point = mesh(new THREE.ConeGeometry(F.hole / 2, 0.08, 24).rotateX(Math.PI), flute);
  point.position.y = -0.04;
  drill.add(mesh(twist, flute), point, rod(0.32, 1.35, 1.9, tough), rod(0.55, 1.9, 3.4, black));
  const probe = new THREE.Group();
  const ruby = mesh(new THREE.SphereGeometry(0.06, 28, 20), new THREE.MeshPhysicalMaterial({ color: 0xc4163a, roughness: 0.08, clearcoat: 1 }));
  probe.add(ruby, rod(0.022, 0.05, 1.1, steel, { c: 0.004 }), rod(0.2, 1.1, 1.5, tough), rod(0.34, 1.5, 2.8, black));

  // The acid bath, and the two bags.
  const bath = new THREE.Group();
  const wet = mesh(new THREE.CylinderGeometry(2.75, 2.75, 1.6, 72), new THREE.MeshPhysicalMaterial({ color: 0xd8c86a, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0, depthWrite: false }));
  const glass = mesh(new THREE.CylinderGeometry(2.85, 2.85, 2.2, 72, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.03, side: THREE.DoubleSide, depthWrite: false }));
  wet.position.y = 0.75; glass.position.y = 0.95;
  wet.castShadow = glass.castShadow = false;
  bath.add(wet, glass, mesh(new THREE.TorusGeometry(2.85, 0.035, 10, 90).rotateX(Math.PI / 2).translate(0, 2.05, 0), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, roughness: 0.05 })));
  const bag = new THREE.Group();
  {
    const film = (s) => {
      const geo = new THREE.PlaneGeometry(1, 1, 150, 140);
      const p = geo.attributes.position;
      const crease = (v) => 1 - Math.abs(Math.sin(v)); // film folds in sharp ridges with flat sides
      const lump = (x, z) => 0.9 * crease(1.3 * x + 0.5 * z + Math.sin(z * 0.9)) + 0.6 * crease(1.9 * z - 0.7 * x + Math.sin(x * 1.1)) + 0.35 * crease(2.7 * x + 2.3 * z);
      for (let i = 0; i < p.count; i++) {
        const [u, v] = [p.getX(i) * 6.6 * s, p.getY(i) * 6 * s];
        const q = Math.hypot(u, v);
        const cover = q < HUB + 0.1 ? L + 0.05 : q < RO + 0.08 ? mix(L + 0.05, T + 0.05, (q - HUB - 0.1) / 0.45) : mix(T + 0.05, 0.02, (q - RO - 0.08) / 0.7);
        const edge = Math.min(1, Math.min(3.3 * s - Math.abs(u), 3 * s - Math.abs(v)) / 0.3); // flat where it is sealed
        p.setXYZ(i, u, cover + 0.03 * s + 0.085 * edge * lump(u + 2 * s, v), v);
      }
      geo.computeVertexNormals();
      const m = mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xf4f8fb, transparent: true, opacity: 0.17, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide, depthWrite: false }));
      m.castShadow = false;
      return m;
    };
    bag.add(film(0.86), film(1));
    const c = Object.assign(document.createElement('canvas'), { width: 512, height: 320 });
    const x = c.getContext('2d');
    x.fillStyle = '#f6f3ea'; x.fillRect(0, 0, 512, 320);
    x.fillStyle = '#1d5f7a'; x.fillRect(0, 0, 512, 84);
    x.fillStyle = '#fff'; x.font = '700 40px Arial'; x.fillText('CLEANED FOR OXYGEN', 28, 57, 456);
    x.fillStyle = '#22242a'; x.font = '34px "Courier New", monospace';
    ['20417-01  REV B', 'S/N 007', 'DO NOT OPEN'].forEach((s, i) => x.fillText(s, 28, 142 + i * 62));
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const label = mesh(new THREE.PlaneGeometry(1.9, 1.19).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.7 }));
    label.position.set(1.55, 0.98, 1.75); label.rotation.set(0.05, 0.22, 0);
    bag.add(label);
  }
  root.add(work, holder, boring, blade, drill, probe, bath, bag);

  let shape = '';
  function set(op, p, spin) {
    const cutting = op === 'hub' || op === 'face';
    const { pts, tool, bore, plunge } = stock(op, p);
    const key = pts.flat().map((v) => v.toFixed(3)).join();
    if (key !== shape) {
      shape = key;
      body.geometry.dispose();
      body.geometry = revolve(pts, { seg: 96 });
    }
    body.material = op === 'bar' ? raw : steel;
    const finished = !['bar', 'hub', 'face'].includes(op);
    walls.visible = finished;
    walls.children.forEach((wall, k) => { wall.visible = op !== 'drill' || p * F.bolts > k + 0.5; });
    words.visible = finished && op !== 'drill' && !(op === 'mark' && p < 0.5);
    const deep = steel.userData.uniforms.uDeep.value;
    for (let k = 0; k < F.bolts; k++) deep[k] = cutting || op === 'bar' ? 0 : op === 'drill' ? 9 * (p * F.bolts >= k + 0.999 ? 1 : 0) + part(p * F.bolts - k, 0, 0.7) * (p * F.bolts < k + 0.999 ? T + 0.05 : 0) : 9;
    // Which way up: on the lathe the axis lies flat and the end being cut looks out to the right.
    work.rotation.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    chuck.visible = cutting;
    body.rotation.y = 0;
    if (cutting) {
      const flip = op === 'face';
      root.rotation.z = flip ? Math.PI / 2 : -Math.PI / 2;
      work.rotation.y = spin;
      chuck.rotation.x = flip ? Math.PI : 0;
      chuck.position.y = flip ? L + 0.06 : BAR.y0 - 0.32;
      for (const jaw of jaws) { jaw.position.x = flip ? HUB : BAR.r; }
    } else if (op === 'probe') root.rotation.x = Math.PI; // sealing face up
    holder.visible = cutting && !bore && !plunge;
    boring.visible = !!bore;
    blade.visible = !!plunge;
    if (tool) {
      // The tool stands at the front of the work, at the spindle's height.
      const s = op === 'face' ? -1 : 1;
      holder.position.set(tool[0], tool[1], 0); holder.rotation.set(0, 0, s * 0.12); holder.scale.y = s;
      boring.position.set(tool[0], tool[1], 0);
      blade.position.set(tool[0], tool[1], 0); blade.scale.y = -1;
      const turn = s > 0 ? 2.5 : 0.64; // above and behind the work, as on a slant-bed lathe
      for (const t of [holder, boring, blade]) { t.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), turn); t.rotation.y = turn; }
    }
    drill.visible = op === 'drill';
    if (drill.visible) {
      const k = Math.min(F.bolts - 1, Math.floor(p * F.bolts));
      const t = p * F.bolts - k;
      const down = p >= 1 ? 0 : t < 0.7 ? t / 0.7 : 1 - (t - 0.7) / 0.3;
      const a = (k * 2 * Math.PI) / F.bolts;
      drill.position.set((F.boltCircle / 2) * Math.cos(a), mix(T + 0.35, -0.05, down) + (p >= 1 ? 0.5 : 0), (F.boltCircle / 2) * Math.sin(a));
      drill.rotation.y = spin * 3;
    }
    probe.visible = op === 'probe';
    if (probe.visible) {
      const a = p * 2 * Math.PI + 0.9;
      const rad = (F.groove.id + F.groove.od) / 4;
      probe.position.set(rad * Math.cos(a), FOUND - 0.06, rad * Math.sin(a));
      probe.scale.y = -1;
    }
    bath.visible = op === 'bath';
    bag.visible = op === 'bag';
  }
  return { root, set };
}
