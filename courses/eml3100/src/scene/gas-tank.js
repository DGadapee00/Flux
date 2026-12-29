/**
 * An air tank cut open down the middle, with its valve, its gauge and the line that feeds it. The dots
 * inside are equal shares of the mass, so a fuller tank holds more of them. Colour is temperature: white is
 * the room's, red is hotter and blue is colder. The handwheel turns when the valve opens or shuts.
 */
import { Arrow, M, THREE, markAnswer, steel } from '@flux/shells/scene/stage.js';
import { warmth } from './heat.js';
import { cutaway, dome, face, part, rod, std, tube } from './solids.js';

const { PI, abs, cos, min, max, round, sin } = Math;
const R = 0.98;
const [LOW, HIGH] = [0.72, 4.35];
const NECK = 4.72;
const VALVE = 5.35;
const LINE = 6.25;
const MOST = 190;
const STREAM = 16;
const DIAL = { x: -1.42, y: 3.55, r: 0.3 };

/** Places spread evenly through the inside, the same every time. */
function places() {
  const out = [];
  for (let i = 1; out.length < MOST; i++) {
    const [a, b, c] = [2, 3, 5].map((q) => { let [f, v] = [1, 0]; for (let k = i; k; k = Math.floor(k / q)) { f /= q; v += f * (k % q); } return v; });
    const y = LOW - 0.22 + a * (HIGH - LOW + 0.5);
    const over = max(0, y - HIGH) / 0.36;
    const under = max(0, LOW - y) / 0.3;
    const wide = (R - 0.14) * Math.sqrt(max(0, 1 - over ** 2 - under ** 2));
    out.push([wide * (2 * b - 1), y, -0.25 + 0.2 * c]);
  }
  return out;
}

/** `at` is the middle of the floor under the tank. */
export function createGasTank(stage, at) {
  const group = stage.add(new THREE.Group());
  group.position.set(at[0], at[1], 0);
  const inner = [[0, LOW - 0.36], ...dome(R - 0.08, LOW, -0.36).slice(0, -1).reverse(), [R - 0.08, HIGH], ...dome(R - 0.08, HIGH, 0.4).slice(1)];
  const outer = [[0, LOW - 0.46], ...dome(R + 0.02, LOW, -0.46).slice(0, -1).reverse(), [R + 0.02, HIGH], ...dome(R + 0.02, HIGH, 0.5).slice(1)];
  cutaway(group, { outer, inner, wall: 0x8794a0, lining: 0x33363b });
  const gas = part(group, face(inner), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }), [0, 0, 0.004]);
  for (const x of [-0.72, 0.72]) part(group, rod(0.07, 0.62), std(0x5a595c), [x, 0.31, 0]);

  const dot = (n, r) => {
    const o = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    o.frustumCulled = false;
    group.add(o);
    return o;
  };
  const [inside, moving] = [dot(MOST, 0.042), dot(STREAM, 0.05)];
  const home = places();
  const m4 = new THREE.Matrix4();

  // The neck, the valve and its handwheel.
  const pipe = (y0, y1) => part(group, rod(0.15, y1 - y0), std(0xffffff, { transparent: true, opacity: 0.16, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false }), [0, (y0 + y1) / 2, 0]);
  pipe(NECK, VALVE - 0.2);
  const upper = pipe(VALVE + 0.2, LINE - 0.18);
  for (const y of [NECK + 0.03, VALVE - 0.24, VALVE + 0.24]) part(group, rod(0.25, 0.08), std(0x8d9097, { metalness: 0.5 }), [0, y, 0]);
  const body = part(group, new THREE.SphereGeometry(0.27, 28, 20), std(0xb08d4a, { metalness: 0.5, roughness: 0.4 }), [0, VALVE, 0]);
  part(group, rod(0.05, 0.5).rotateZ(PI / 2), steel(), [0.45, VALVE, 0]);
  const wheel = new THREE.Group();
  wheel.position.set(0.72, VALVE, 0);
  wheel.rotation.y = 0.55;
  group.add(wheel);
  const spin = new THREE.Group();
  wheel.add(spin);
  part(spin, new THREE.TorusGeometry(0.3, 0.045, 12, 40).rotateY(PI / 2), std(M.red, { roughness: 0.6 }));
  for (const a of [0, PI / 2]) part(spin, rod(0.028, 0.56), std(M.red, { roughness: 0.6 })).rotation.x = a;

  // The line that feeds it, or the open end that lets air out.
  const feed = new THREE.Group();
  group.add(feed);
  part(feed, rod(0.2, 3.3).rotateZ(PI / 2), std(0x9aa3ab, { metalness: 0.4 }), [0, LINE, 0]);
  part(feed, rod(0.23, 0.42), std(0x9aa3ab, { metalness: 0.4 }), [0, LINE - 0.02, 0]);
  for (const x of [-1.62, 1.62]) part(feed, rod(0.28, 0.09).rotateZ(PI / 2), std(0x8d9097, { metalness: 0.5 }), [x, LINE, 0]);
  const open = part(group, rod(0.22, 0.1), std(0x8d9097, { metalness: 0.5 }), [0, LINE - 0.18, 0]);

  // The gauge. Its needle shows an answer.
  part(group, tube([[-0.95, 3.25, 0], [-1.25, 3.25, 0], [DIAL.x, DIAL.y - 0.25, 0]], 0.045), std(0x8d9097, { metalness: 0.5 }));
  part(group, new THREE.CylinderGeometry(DIAL.r, DIAL.r, 0.09, 48).rotateX(PI / 2), std(0xc9c3bd, { metalness: 0.45, roughness: 0.35 }), [DIAL.x, DIAL.y, 0.02]);
  part(group, new THREE.CircleGeometry(DIAL.r * 0.87, 48), new THREE.MeshBasicMaterial({ color: 0xf2eee8 }), [DIAL.x, DIAL.y, 0.07]);
  const ink = new THREE.MeshBasicMaterial({ color: 0x26262a });
  const turn = (f) => PI * 1.25 - f * PI * 1.5;
  for (let i = 0; i <= 5; i++) { const a = turn(i / 5); part(group, new THREE.PlaneGeometry(0.06, 0.02), ink, [DIAL.x + 0.2 * cos(a), DIAL.y + 0.2 * sin(a), 0.075]).rotation.z = a; }
  const needle = part(group, new THREE.PlaneGeometry(0.22, 0.03).translate(0.08, 0, 0), new THREE.MeshBasicMaterial({ color: M.red }), [DIAL.x, DIAL.y, 0.08]);
  markAnswer(needle);
  part(group, new THREE.CircleGeometry(0.03, 20), ink, [DIAL.x, DIAL.y, 0.085]);

  const arrows = [-1, 1].map((k) => { const a = new Arrow(new THREE.Vector3(k, 0, 0), new THREE.Vector3(k * (R + 0.08), 1.55, 0.1), 0.5, M.red, undefined, undefined, 0.035); group.add(a); markAnswer(a); return { a, k }; });

  return {
    spots: { gas: [at[0], at[1] + 2.5], line: [at[0], at[1] + LINE], valve: [at[0] + 1.05, at[1] + VALVE], leak: [at[0], at[1] + 1.55], floor: [at[0], at[1]] },
    /**
     * `full` is the mass as a share of the most in this run. `f` is the temperature, 0.5 at the room's.
     * `fed` is false when air leaves. `run` is seconds of watching, `turned` how far the wheel has gone,
     * and `leak` the heat through the wall from -1 to 1.
     */
    draw({ full, f, lineF, fed, open: on, run, turned, dial, leak }) {
      const colour = warmth(f);
      gas.material.color.copy(colour);
      gas.material.opacity = 0.05 + 0.4 * min(1, full);
      inside.material.color.copy(colour).lerp(new THREE.Color(0xffffff), 0.35);
      const n = round(MOST * min(1, full));
      inside.count = n;
      for (let i = 0; i < n; i++) {
        const [x, y, z] = home[i];
        const p = i * 2.4;
        inside.setMatrixAt(i, m4.makeTranslation(x + 0.05 * sin(1.9 * run + p), y + 0.05 * cos(2.3 * run + 1.7 * p), z));
      }
      inside.instanceMatrix.needsUpdate = true;

      feed.visible = fed;
      open.visible = !fed;
      upper.visible = true;
      body.material.color.set(on ? 0xd9b45a : 0x77736a);
      spin.rotation.x = turned;
      moving.visible = on;
      moving.material.color.copy(warmth(fed ? lineF : f)).lerp(new THREE.Color(0xffffff), 0.35);
      for (let i = 0; i < STREAM; i++) {
        const u = (i / STREAM + 0.42 * run) % 1;
        // In: along the line, then down the neck. Out: up the neck, then away in a widening plume.
        let q;
        if (fed) { const s = u * 3.2; q = s < 1.5 ? [-1.5 + s, LINE, 0.22] : [0.05 * sin(9 * i), LINE - (s - 1.5), 0.17]; } else {
          const y = NECK - 0.2 + u * 2;
          const w = max(0, y - LINE + 0.1) * 0.55;
          q = [w * sin(2.4 * i), y, 0.17];
        }
        moving.setMatrixAt(i, m4.makeTranslation(...q));
      }
      moving.instanceMatrix.needsUpdate = true;
      needle.rotation.z = turn(min(1, max(0, dial)));
      for (const { a, k } of arrows) {
        const long = min(0.7, 0.75 * abs(leak));
        a.visible = long > 0.09;
        if (!a.visible) continue;
        const out = leak > 0;
        a.position.set(k * (R + 0.08 + (out ? 0 : long)), 1.55, 0.1);
        a.setDirection(new THREE.Vector3(out ? k : -k, 0, 0));
        a.setLength(long);
      }
    },
  };
}
