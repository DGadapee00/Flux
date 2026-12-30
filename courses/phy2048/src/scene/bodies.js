/**
 * The things that move in this course's labs: cars, a train, a boat, a plane, a person. Each is a group whose
 * nose points along +x, about one unit long. `side` bodies are seen from the side and stand on y = 0. `top`
 * bodies are seen from above. No sums: a lab gives every place and angle.
 */
import { createLines } from '@flux/shells/scene/bodies.js';
import { M, THREE, iron } from '@flux/shells/scene/stage.js';

export const v3 = (...q) => new THREE.Vector3(...q);
export const paint = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15, ...o });
const GLASS = () => paint(0x1d2a33, { roughness: 0.25, metalness: 0.4 });

const shape = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
/** A flat outline given thickness, centred on z = 0. */
function slab(points, depth, material, bevel = 0.012) {
  const g = new THREE.ExtrudeGeometry(shape(points), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, material);
}
const block = (w, h, d, material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  o.position.set(x, y, z);
  return o;
};
function wheel(r, x, z) {
  const o = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.07, 28), iron());
  tire.rotation.x = Math.PI / 2;
  o.add(tire, block(1.5 * r, 0.018, 0.075, paint(0xbdb6ae)), block(0.018, 1.5 * r, 0.075, paint(0xbdb6ae)));
  o.position.set(x, r, z);
  return o;
}

const mirror = (half) => [...half, ...half.filter(([, y]) => y).map(([x, y]) => [x, -y]).reverse()];

const MAKERS = {
  carSide(color) {
    const wheels = [-0.3, 0.3].flatMap((x) => [wheel(0.085, x, 0.17), wheel(0.085, x, -0.17)]);
    const lamp = block(0.02, 0.045, 0.3, new THREE.MeshBasicMaterial({ color: 0x5a1a16 }), -0.505, 0.19);
    return {
      parts: [
        slab([[-0.5, 0.07], [-0.5, 0.21], [-0.33, 0.245], [0.27, 0.235], [0.46, 0.195], [0.5, 0.14], [0.5, 0.07]], 0.36, paint(color)),
        slab([[-0.36, 0.24], [-0.23, 0.355], [0.05, 0.36], [0.24, 0.235]], 0.3, GLASS()),
        ...wheels, lamp,
      ],
      roll: (turn) => wheels.forEach((w) => { w.rotation.z = -turn; }),
      brake: (on) => lamp.material.color.set(on ? 0xff5142 : 0x5a1a16),
    };
  },
  /** A coaster car with two riders. Its wheels sit on y = 0. */
  cartSide(color) {
    const wheels = [-0.28, 0.28].map((x) => wheel(0.07, x, 0.12));
    const rider = (x) => { const g = new THREE.Group(); const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), paint(0xd9b48f)); head.position.set(x, 0.56, 0); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.12, 6, 14), paint(0x8d5a9e)); body.position.set(x, 0.4, 0); g.add(head, body); return g; };
    return { parts: [slab([[-0.46, 0.09], [-0.5, 0.42], [-0.4, 0.42], [-0.36, 0.26], [-0.02, 0.26], [0.02, 0.4], [0.08, 0.26], [0.34, 0.26], [0.5, 0.2], [0.46, 0.09]], 0.34, paint(color)), rider(-0.24), rider(0.2), ...wheels], roll: (turn) => wheels.forEach((w) => { w.rotation.z = -turn; }) };
  },
  /** An open car, so the driver shows. */
  carOpen(color) {
    const wheels = [-0.3, 0.3].flatMap((x) => [wheel(0.085, x, 0.17), wheel(0.085, x, -0.17)]);
    const skin = paint(0xd9b48f);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), skin);
    head.position.set(-0.07, 0.47, 0);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.13, 6, 14), paint(0xb8573f));
    chest.position.set(-0.08, 0.31, 0);
    const arm = block(0.17, 0.035, 0.035, skin, 0.02, 0.33, 0.07);
    const seat = block(0.045, 0.26, 0.2, iron(), -0.17, 0.32, 0);
    seat.rotation.z = 0.14;
    const rim = block(0.02, 0.13, 0.13, iron(), 0.12, 0.33, 0);
    rim.rotation.z = 0.35;
    return {
      parts: [slab([[-0.5, 0.07], [-0.5, 0.24], [-0.24, 0.25], [-0.2, 0.17], [0.13, 0.17], [0.18, 0.26], [0.42, 0.22], [0.5, 0.15], [0.5, 0.07]], 0.36, paint(color)), block(0.015, 0.16, 0.3, GLASS(), 0.17, 0.33, 0), head, chest, arm, seat, rim, ...wheels],
      roll: (turn) => wheels.forEach((w) => { w.rotation.z = -turn; }),
    };
  },
  /** A lab cart with a bumper at each end. */
  trolley(color) {
    const wheels = [-0.26, 0.26].map((x) => wheel(0.07, x, 0.12));
    return { parts: [block(0.86, 0.14, 0.34, paint(color), 0, 0.19), block(0.5, 0.2, 0.26, paint(0xb9b2a9), 0, 0.36), block(0.07, 0.1, 0.2, iron(), -0.465, 0.19), block(0.07, 0.1, 0.2, iron(), 0.465, 0.19), ...wheels], roll: (turn) => wheels.forEach((w) => { w.rotation.z = -turn; }) };
  },
  truckSide(color) {
    const wheels = [-0.34, -0.2, 0.33].flatMap((x) => [wheel(0.075, x, 0.17), wheel(0.075, x, -0.17)]);
    return {
      parts: [slab([[-0.5, 0.1], [-0.5, 0.46], [0.2, 0.46], [0.2, 0.1]], 0.36, paint(0xb9b2a9)), slab([[0.22, 0.08], [0.22, 0.38], [0.38, 0.38], [0.48, 0.22], [0.5, 0.08]], 0.34, paint(color)), ...wheels],
      roll: (turn) => wheels.forEach((w) => { w.rotation.z = -turn; }),
    };
  },
  /** A light helicopter without its main rotor, which a lab draws and turns. Its skids sit on y = 0. */
  heliSide(color) {
    const tail = new THREE.Group();
    tail.add(block(0.018, 0.17, 0.02, paint(0xb9b2a9)), block(0.17, 0.018, 0.02, paint(0xb9b2a9)));
    tail.position.set(-0.6, 0.36, 0.03);
    return {
      parts: [
        slab([[-0.12, 0.13], [-0.2, 0.24], [-0.17, 0.4], [-0.02, 0.45], [0.2, 0.44], [0.36, 0.33], [0.42, 0.21], [0.36, 0.13]], 0.24, paint(color), 0.025),
        slab([[0.13, 0.245], [0.13, 0.4], [0.2, 0.4], [0.32, 0.32], [0.37, 0.245]], 0.28, GLASS()),
        slab([[-0.16, 0.27], [-0.62, 0.33], [-0.62, 0.37], [-0.12, 0.39]], 0.06, paint(color)), slab([[-0.58, 0.32], [-0.69, 0.5], [-0.62, 0.5], [-0.51, 0.34]], 0.025, paint(color)),
        block(0.05, 0.12, 0.05, iron(), 0.05, 0.5), block(0.6, 0.02, 0.02, iron(), 0.12, 0.02, 0.13), block(0.6, 0.02, 0.02, iron(), 0.12, 0.02, -0.13), block(0.02, 0.14, 0.02, iron(), -0.02, 0.08, 0.12), block(0.02, 0.14, 0.02, iron(), 0.26, 0.08, 0.12), tail,
      ],
    };
  },
  carTop(color) {
    return {
      parts: [
        slab(mirror([[0.5, 0], [0.49, 0.13], [0.42, 0.19], [-0.44, 0.2], [-0.5, 0.15], [-0.5, 0]]), 0.1, paint(color)),
        slab(mirror([[0.2, 0], [0.18, 0.14], [0.06, 0.155], [0.06, 0]]), 0.13, GLASS()),
        slab(mirror([[-0.24, 0], [-0.24, 0.14], [-0.34, 0.14], [-0.34, 0]]), 0.13, GLASS()),
      ],
    };
  },
  truckTop(color) {
    return { parts: [slab(mirror([[0.24, 0], [0.24, 0.2], [-0.5, 0.2], [-0.5, 0]]), 0.2, paint(0xb9b2a9)), slab(mirror([[0.5, 0], [0.48, 0.16], [0.3, 0.18], [0.3, 0]]), 0.16, paint(color))] };
  },
  trainTop(color) {
    const car = (x) => slab(mirror([[x + 0.15, 0], [x + 0.15, 0.13], [x - 0.15, 0.13], [x - 0.15, 0]]), 0.12, paint(0xb9b2a9));
    return { parts: [slab(mirror([[0.5, 0], [0.46, 0.09], [0.38, 0.13], [0.18, 0.13], [0.18, 0]]), 0.12, paint(color)), car(0), car(-0.33)] };
  },
  boatTop(color) {
    return { parts: [slab(mirror([[0.5, 0], [0.3, 0.13], [0.02, 0.2], [-0.42, 0.17], [-0.46, 0]]), 0.1, paint(color)), slab(mirror([[0.14, 0], [0.1, 0.1], [-0.2, 0.1], [-0.2, 0]]), 0.17, paint(0xe8e2da))] };
  },
  planeTop(color) {
    return {
      parts: [
        slab(mirror([[0.5, 0], [0.44, 0.045], [0.3, 0.06], [-0.3, 0.05], [-0.48, 0.02], [-0.48, 0]]), 0.09, paint(0xe8e2da)),
        slab([[0.16, 0], [-0.08, 0.5], [-0.17, 0.5], [-0.08, 0], [-0.17, -0.5], [-0.08, -0.5]], 0.03, paint(color)),
        slab([[-0.36, 0], [-0.45, 0.19], [-0.51, 0.19], [-0.47, 0], [-0.51, -0.19], [-0.45, -0.19]], 0.03, paint(color)),
      ],
    };
  },
};

/** `kind` is one of the names above. `place(x, y, turn, size)` moves it. */
export function createBody(stage, kind, color = M.blue) {
  const o = stage.add(new THREE.Group());
  const { parts, ...moves } = MAKERS[kind](color);
  o.add(...parts);
  return {
    o,
    roll() {},
    brake() {},
    ...moves,
    place(x, y, turn = 0, size = 1, z = 0) {
      o.position.set(x, y, z);
      o.rotation.z = turn;
      o.scale.setScalar(size);
    },
  };
}

/** A round body of radius 1 whose turning shows: 'disk', 'sphere' or 'hoop'. `place(x, y, turn, r)` rolls it. */
export function createRoller(stage, { color = 0x5c7886, depth = 0.4 } = {}) {
  const o = stage.add(new THREE.Group());
  const lie = (m) => { m.rotation.x = Math.PI / 2; return m; };
  const spokes = (r, w) => [0, 1, 2].map((i) => { const b = block(2 * r, w, w, paint(0xc9c3bd)); b.rotation.z = (i * Math.PI) / 3; return b; });
  const kinds = {
    disk: [lie(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, depth, 64), paint(color))), ...[0, 1, 2, 3, 4].map((i) => { const h = lie(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, depth + 0.03, 20), paint(0x1b2024))); h.position.set(0.72 * Math.cos((i * 2 * Math.PI) / 5), 0.72 * Math.sin((i * 2 * Math.PI) / 5), 0); return h; })],
    sphere: [new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), paint(color)), ...[0, 1].map((i) => { const h = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 10, 64), paint(0xc9c3bd)); h.rotation.set(Math.PI / 2, (i * Math.PI) / 2, 0, 'YXZ'); return h; })],
    hoop: [new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.07, 16, 72), paint(color)), ...spokes(0.92, 0.025)],
  };
  const groups = Object.fromEntries(Object.entries(kinds).map(([k, parts]) => { const g = new THREE.Group(); g.add(...parts); o.add(g); return [k, g]; }));
  return {
    o,
    shape(name) { for (const [k, g] of Object.entries(groups)) g.visible = k === name; },
    place(x, y, turn = 0, r = 1, z = 0) { o.position.set(x, y, z); o.rotation.z = turn; o.scale.setScalar(r); },
  };
}

/** A person about one unit tall. `pose` is 'stand' or 'push' (feet at y = 0) or 'spread' (falling belly down, centred). */
export function createPerson(stage, { pose = 'stand', color = 0x4f86a8 } = {}) {
  const o = stage.add(new THREE.Group());
  const skin = paint(0xd9b48f);
  const limb = (r, a, b, material) => {
    const [p, q] = [v3(...a), v3(...b)];
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, p.distanceTo(q), 6, 14), material);
    m.position.copy(p).add(q).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(v3(0, 1, 0), q.sub(p).normalize());
    return m;
  };
  const cloth = paint(color);
  const legs = paint(0x39424b);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 18), skin);
  if (pose === 'stand') {
    head.position.set(0, 0.92, 0);
    o.add(head, limb(0.1, [0, 0.55, 0], [0, 0.74, 0], cloth), limb(0.05, [-0.06, 0.06, 0], [-0.05, 0.46, 0], legs), limb(0.05, [0.06, 0.06, 0], [0.05, 0.46, 0], legs), limb(0.035, [-0.14, 0.78, 0], [-0.17, 0.48, 0], cloth), limb(0.035, [0.14, 0.78, 0], [0.17, 0.48, 0], cloth));
  } else if (pose === 'push') {
    head.position.set(0.22, 0.84, 0);
    o.add(head, limb(0.1, [0.02, 0.5, 0], [0.14, 0.68, 0], cloth), limb(0.05, [-0.26, 0.06, 0.06], [-0.01, 0.42, 0.05], legs), limb(0.05, [0.06, 0.06, -0.06], [0.14, 0.26, -0.05], legs), limb(0.05, [0.14, 0.26, -0.05], [0, 0.42, -0.05], legs), limb(0.035, [0.17, 0.7, 0.1], [0.42, 0.56, 0.1], cloth), limb(0.035, [0.17, 0.7, -0.1], [0.42, 0.5, -0.1], cloth));
  } else {
    head.position.set(0.36, 0.05, 0);
    o.add(head, limb(0.09, [0.02, 0, 0], [0.22, 0.01, 0], cloth), limb(0.045, [-0.03, 0, 0.05], [-0.28, 0.02, 0.17], legs), limb(0.045, [-0.28, 0.02, 0.17], [-0.42, 0.16, 0.19], legs), limb(0.045, [-0.03, 0, -0.05], [-0.28, 0.02, -0.17], legs), limb(0.045, [-0.28, 0.02, -0.17], [-0.42, 0.16, -0.19], legs), limb(0.035, [0.2, 0.02, 0.1], [0.26, 0.05, 0.32], cloth), limb(0.035, [0.26, 0.05, 0.32], [0.42, 0.12, 0.36], skin), limb(0.035, [0.2, 0.02, -0.1], [0.26, 0.05, -0.32], cloth), limb(0.035, [0.26, 0.05, -0.32], [0.42, 0.12, -0.36], skin));
  }
  return { o, place(x, y, turn = 0, size = 1) { o.position.set(x, y, 0); o.rotation.z = turn; o.scale.setScalar(size); } };
}

/** A filled polygon of up to `n` corners, redrawn as they move. */
export function createFace(stage, { n = 4, color = M.blue, opacity = 0.24, answer = true } = {}) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]).flat());
  const o = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })), answer);
  o.frustumCulled = false;
  return {
    o,
    draw(points) {
      for (let i = 0; i < n; i++) {
        const [x, y, z = 0] = points[Math.min(i, points.length - 1)];
        pos.set([x, y, z], i * 3);
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}

/** A wound spring between any two points, redrawn as it stretches. */
export function createSpring(stage, { coils = 9, radius = 0.17, color = 0xd8d2cc, width = 2.8, n = 260 } = {}) {
  const line = createLines(stage, { color, width, opacity: 1, most: n });
  return {
    o: line.o,
    draw([x0, y0], [x1, y1], z = 0.05) {
      const L = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
      const [ex, ey] = [(x1 - x0) / L, (y1 - y0) / L];
      const lead = Math.min(0.14, 0.12 * L);
      line.draw(Array.from({ length: n }, (_, i) => {
        const f = i / (n - 1);
        const g = Math.min(1, Math.max(0, (f - 0.04) / 0.92));
        const r = radius * Math.min(1, g / 0.05, (1 - g) / 0.05);
        const a = f < 0.04 ? (f / 0.04) * lead : f > 0.96 ? L - ((1 - f) / 0.04) * lead : lead + g * (L - 2 * lead);
        const side = r * Math.sin(2 * Math.PI * coils * g);
        return [x0 + ex * a - ey * side, y0 + ey * a + ex * side, z + r * Math.cos(2 * Math.PI * coils * g)];
      }));
    },
    hide() { line.draw(); },
  };
}

/** Many small dots that move together, such as air or water. `draw` takes a list of places. */
export function createDots(stage, { most = 200, color = M.white, r = 0.04, opacity = 0.85, answer = true } = {}) {
  const o = stage.add(new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity }), most), answer);
  o.frustumCulled = false;
  const m = new THREE.Matrix4();
  return {
    o,
    draw(points = []) {
      o.count = Math.min(most, points.length);
      for (let i = 0; i < o.count; i++) o.setMatrixAt(i, m.makeTranslation(points[i][0], points[i][1], points[i][2] ?? 0));
      o.instanceMatrix.needsUpdate = true;
    },
  };
}
