/**
 * Four pieces of equipment in which heat passes between streams: a car radiator, a power station's
 * condenser, a shower tap and a tankless heater. Each stream is a glass tube whose colour is its temperature
 * at that place, from the coldest in the picture to the hottest. The beads show which way it runs.
 */
import { Arrow, M, THREE } from '@flux/shells/scene/stage.js';
import { drift } from './drift.js';
import { part, rod, std, waterColour } from './solids.js';

const { PI, cos, max, min, round, sin } = Math;
const metal = (color, more = {}) => std(color, { metalness: 0.4, ...more });
const glass = () => std(0xffffff, { transparent: true, opacity: 0.12, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false });
const m4 = new THREE.Matrix4();
const ink = new THREE.Color();
const white = new THREE.Color(0xffffff);

/** A tube along `points`, painted along its length, with beads that run through it. */
function stream(group, points, r, { n = 60, beads = 8, bend = 0.12, straight = false } = {}) {
  const v = points.map((q) => new THREE.Vector3(...q));
  const curve = straight ? new THREE.LineCurve3(v[0], v[1]) : new THREE.CatmullRomCurve3(v, false, 'catmullrom', bend);
  const g = new THREE.TubeGeometry(curve, n, r, 14);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  part(group, g, std(0xffffff, { vertexColors: true, roughness: 0.35 }));
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(r * 0.42, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.85 }), Math.max(1, beads));
  dots.frustumCulled = false;
  dots.renderOrder = 5;
  dots.visible = beads > 0;
  group.add(dots);
  const at = new THREE.Vector3();
  return {
    /** `f(u)` is the temperature from 0 to 1 at a share u of the length. */
    paint(f) {
      const c = g.attributes.color;
      for (let i = 0; i <= n; i++) {
        ink.copy(waterColour(f(i / n)));
        for (let k = 0; k < 15; k++) c.setXYZ(i * 15 + k, ink.r, ink.g, ink.b);
      }
      c.needsUpdate = true;
    },
    run(go, many = 1) {
      dots.count = round(beads * many);
      for (let i = 0; i < dots.count; i++) { curve.getPointAt((((go + i / dots.count) % 1) + 1) % 1, at); dots.setMatrixAt(i, m4.makeTranslation(at.x, at.y, at.z)); }
      dots.instanceMatrix.needsUpdate = true;
    },
  };
}

function radiator() {
  const group = new THREE.Group();
  group.rotation.set(0.12, 0.62, 0);
  for (const y of [-1.35, 1.35]) part(group, new THREE.BoxGeometry(2.9, 0.42, 0.5), metal(0x55585f), [0, y, 0]);
  const tubes = Array.from({ length: 9 }, (_, i) => stream(group, [[-1.24 + 0.31 * i, 1.15, 0], [-1.24 + 0.31 * i, -1.15, 0]], 0.075, { n: 16, beads: 0, straight: true }));
  for (let i = 0; i < 15; i++) part(group, new THREE.BoxGeometry(2.7, 0.012, 0.42), metal(0xb4b9bf), [0, -1.05 + 0.15 * i, 0]);
  const inlet = stream(group, [[-2.1, 1.38, 0], [-1.45, 1.38, 0]], 0.17, { n: 4, beads: 2, straight: true });
  const outlet = stream(group, [[1.45, -1.38, 0], [2.1, -1.38, 0]], 0.17, { n: 4, beads: 2, straight: true });
  // The fan's air goes straight through, so its arrows run along the depth.
  const arrows = [-0.75, 0.05, 0.85].flatMap((x) => [1, -1].map((side) => {
    const a = new Arrow(new THREE.Vector3(0, 0, -1), new THREE.Vector3(x, 0.05, side > 0 ? 1.75 : -0.35), 1.15, M.white, undefined, undefined, 0.045);
    group.add(a);
    return { a, side, x };
  }));
  return {
    group,
    draw({ hot, cold, go }) {
      tubes.forEach((t) => t.paint(hot));
      inlet.paint(() => hot(0));
      outlet.paint(() => hot(1));
      inlet.run(go * 3);
      outlet.run(go * 3);
      for (const { a, side, x } of arrows) {
        a.traverse((o) => { if (o.material) { o.material.color.copy(waterColour(cold(side > 0 ? 0 : 1))); if (o.material.emissive) o.material.emissive.copy(o.material.color).multiplyScalar(0.25); } });
        a.position.set(x, 0.05, (side > 0 ? 1.75 : -0.35) - 0.12 * sin(go * 12 + x));
      }
    },
    spots: { hot: [-0.9, 2.1], cold: [0.3, -2.25] },
  };
}

function condenser() {
  const group = new THREE.Group();
  const lying = (r, h) => rod(r, h).rotateZ(PI / 2);
  const shell = part(group, new THREE.CylinderGeometry(1.12, 1.12, 2.5, 56, 1, true).rotateZ(PI / 2), glass());
  shell.renderOrder = 6;
  for (const x of [-1.25, 1.25]) {
    part(group, new THREE.TorusGeometry(1.14, 0.05, 10, 56).rotateY(PI / 2), metal(0x8d9097), [x, 0, 0]);
    part(group, new THREE.SphereGeometry(1.1, 32, 20, 0, PI).rotateY(x > 0 ? PI / 2 : -PI / 2).scale(0.32, 1, 1), metal(0x5d646c), [x, 0, 0]);
  }
  const rows = [[-0.45, -0.5], [0.1, -0.5], [0.65, -0.5], [-0.18, -0.12], [0.38, -0.12], [-0.45, 0.26], [0.1, 0.26], [0.65, 0.26]];
  const tubes = rows.map(([y, z]) => stream(group, [[-1.25, y - 0.12, z], [1.25, y - 0.12, z]], 0.1, { n: 20, beads: 5, straight: true }));
  part(group, new THREE.CylinderGeometry(0.42, 0.42, 0.75, 40, 1, true), glass(), [0, 1.4, 0]).renderOrder = 6;
  part(group, new THREE.TorusGeometry(0.43, 0.04, 10, 40).rotateX(PI / 2), metal(0x8d9097), [0, 1.78, 0]);
  const inlet = stream(group, [[-2.1, -0.35, 0], [-1.5, -0.35, 0]], 0.2, { n: 4, beads: 2, straight: true });
  const outlet = stream(group, [[1.5, 0.35, 0], [2.1, 0.35, 0]], 0.2, { n: 4, beads: 2, straight: true });
  const drain = stream(group, [[0, -1.1, 0], [0, -1.75, 0]], 0.14, { n: 4, beads: 2, straight: true });
  part(group, lying(0.5, 2.44).scale(1, 0.32, 1.5), std(0xffffff, { transparent: true, opacity: 0.55, roughness: 0.2 }), [0, -0.93, 0]).material.color.set(M.red);
  const dots = (n, r, opacity) => { const o = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false }), n); o.frustumCulled = false; group.add(o); return o; };
  const [steam, drops] = [dots(46, 0.05, 0.8), dots(26, 0.045, 0.95)];
  return {
    group,
    draw({ hot, cold, go }) {
      tubes.forEach((t, i) => { t.paint(cold); t.run(go + 0.13 * i); });
      inlet.paint(() => cold(0));
      outlet.paint(() => cold(1));
      drain.paint(() => hot(1));
      for (const o of [inlet, outlet, drain]) o.run(go * 3);
      steam.material.color.copy(waterColour(hot(0))).lerp(white, 0.7);
      drops.material.color.copy(waterColour(hot(1)));
      for (let i = 0; i < steam.count; i++) {
        const [u, across] = drift(i, 1.4 * go);
        const spread = min(1, max(0, (u - 0.25) * 2.2));
        const a = 2 * PI * across;
        steam.setMatrixAt(i, m4.makeTranslation((0.3 + 0.85 * spread) * (2 * across - 1), 1.75 - 1.9 * u, (0.3 + 0.35 * spread) * cos(1.7 * a)));
      }
      for (let i = 0; i < drops.count; i++) {
        const [y, z] = rows[i % rows.length];
        const [u, across] = drift(i, 1.1 * go);
        drops.setMatrixAt(i, m4.makeTranslation(1.1 * (2 * across - 1), y - 0.24 + (-0.85 - y + 0.24) * u * u, z + 0.05));
      }
      for (const o of [steam, drops]) o.instanceMatrix.needsUpdate = true;
    },
    spots: { hot: [0, 2.15], cold: [-1.05, -1.6] },
  };
}

function tap() {
  const group = new THREE.Group();
  const r = 0.2;
  const hot = stream(group, [[-1.75, 1.55, 0], [-1.05, 1.5, 0], [-0.3, 0.75, 0], [0, 0.3, 0]], r, { beads: 10, bend: 0.4 });
  const cold = stream(group, [[1.75, 1.55, 0], [1.05, 1.5, 0], [0.3, 0.75, 0], [0, 0.3, 0]], r, { beads: 10, bend: 0.4 });
  const out = stream(group, [[0, 0.3, 0], [0, -0.55, 0]], r * 1.2, { beads: 3, n: 8, straight: true });
  part(group, new THREE.SphereGeometry(0.42, 32, 24), metal(0xaeb4ba, { transparent: true, opacity: 0.45, roughness: 0.25 }), [0, 0.3, 0]);
  for (const k of [-1, 1]) {
    part(group, rod(0.3, 0.12).rotateZ(PI / 2), metal(0x8d9097), [k * 1.75, 1.55, 0]);
    part(group, new THREE.TorusGeometry(0.24, 0.05, 12, 32), std(k < 0 ? M.red : M.blue), [k * 0.98, 1.48, 0.3]);
    part(group, rod(0.04, 0.4).rotateX(PI / 2), metal(0x8d9097), [k * 0.98, 1.48, 0.15]);
  }
  part(group, new THREE.CylinderGeometry(0.28, 0.78, 0.42, 40), metal(0x9aa0a6), [0, -0.72, 0]);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial(), 60);
  drops.frustumCulled = false;
  group.add(drops);
  return {
    group,
    draw({ hot: h, cold: c, go, share }) {
      // The hot stream runs from its inlet to the meeting of the two, where both are at the mixed temperature.
      hot.paint((u) => (u < 0.9 ? h(0) : h((u - 0.9) * 10)));
      cold.paint((u) => (u < 0.9 ? c(0) : c((u - 0.9) * 10)));
      out.paint(() => h(1));
      // Beads count kilograms, so the larger flow has more of them.
      hot.run(go * 2, max(0.1, share));
      cold.run(go * 2, max(0.1, 1 - share));
      out.run(go * 3);
      drops.material.color.copy(waterColour(h(1)));
      for (let i = 0; i < 60; i++) {
        const [u, across] = drift(i, 2.2 * go);
        const a = 2 * PI * across;
        const w = 0.68 * Math.sqrt((i % 12) / 12 + 0.04) * (1 + 0.25 * u);
        drops.setMatrixAt(i, m4.makeTranslation(w * sin(a), -0.98 - 1.25 * u, 0.4 * w * cos(a)));
      }
      drops.instanceMatrix.needsUpdate = true;
    },
    spots: { hot: [-1.05, 2.05], cold: [1.05, 2.05] },
  };
}

function tankless() {
  const group = new THREE.Group();
  part(group, new THREE.BoxGeometry(2.7, 3.3, 0.12), std(0x2c2e33), [0, 0.25, -0.35]);
  for (const [w, h, x, y] of [[2.9, 0.12, 0, 1.92], [2.9, 0.12, 0, -1.42], [0.12, 3.3, -1.39, 0.25], [0.12, 3.3, 1.39, 0.25]]) part(group, new THREE.BoxGeometry(w, h, 0.8), metal(0xd7dade, { roughness: 0.35 }), [x, y, 0]);
  // The water runs up and down past the element, from the cold side to the hot side.
  const pipe = stream(group, [[-0.95, -2.15, 0], [-0.95, 1.15, 0], [-0.7125, 1.4, 0], [-0.475, 1.15, 0], [-0.475, -0.8, 0], [-0.2375, -1.05, 0], [0, -0.8, 0], [0, 1.15, 0], [0.2375, 1.4, 0], [0.475, 1.15, 0], [0.475, -0.8, 0], [0.7125, -1.05, 0], [0.95, -0.8, 0], [0.95, 0.4, 0], [1.02, 0.75, 0], [1.35, 0.85, 0], [2.05, 0.85, 0]], 0.115, { n: 220, beads: 22, bend: 0.25 });
  const bars = [-0.7125, -0.2375, 0.2375, 0.7125].map((x) => part(group, new THREE.CapsuleGeometry(0.055, 1.5, 6, 12), std(0x3a3a3d), [x, 0.17, 0.02]));
  const [off, on] = [new THREE.Color(0x3a3a3d), new THREE.Color(0xff6a2b)];
  return {
    group,
    draw({ cold, go, load }) {
      pipe.paint((u) => cold(min(1, max(0, (u - 0.07) / 0.82))));
      pipe.run(go * 0.8);
      for (const b of bars) { b.material.color.copy(off).lerp(on, load); b.material.emissive.copy(on).multiplyScalar(0.9 * load); }
    },
    spots: { hot: [0, 2.3], cold: [-0.95, -2.5] },
  };
}

/** `at` is the middle of the space the equipment stands in. */
export function createExchangers(stage, at) {
  const all = { counter: radiator(), condense: condenser(), mix: tap(), electric: tankless() };
  for (const o of Object.values(all)) { const g = stage.add(new THREE.Group()); g.add(o.group); g.position.set(at[0], at[1], 0); o.holder = g; }
  return {
    /** `hot(u)` and `cold(u)` are each stream's temperature from 0 to 1, a share u of the way along it. */
    draw(kind, state) {
      for (const [k, o] of Object.entries(all)) o.holder.visible = k === kind;
      all[kind].draw(state);
      const { hot, cold } = all[kind].spots;
      return { hot: [at[0] + hot[0], at[1] + hot[1]], cold: [at[0] + cold[0], at[1] + cold[1]] };
    },
  };
}
