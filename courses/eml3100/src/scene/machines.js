/**
 * The machines a steady stream runs through, cut open: a steam turbine with its generator, a shop
 * compressor with its crank, a feed pump with its volute, and a valve with its needle. The colour of the
 * fluid is its temperature at that place. A turbine and a valve run from right to left and a compressor and
 * a pump from left to right, the way the state moves on the P–h chart below, where pressure grows to the
 * right.
 *
 * `draw` takes the state at any share u of the way through, so nothing here holds a property of its own.
 * The piston's height is the volume of the charge, v/v₁, from those states.
 */
import { Arrow, M, THREE, iron, steel } from '@flux/shells/scene/stage.js';
import { drift } from './drift.js';
import { part, rod, std, waterColour } from './solids.js';

const { PI, acos, cos, max, min, sin } = Math;
const lying = (r, h) => rod(r, h).rotateZ(PI / 2);
const metal = (color, more = {}) => std(color, { metalness: 0.4, ...more });
const m4 = new THREE.Matrix4();
const place = new THREE.Vector3();
const mesh = (list) => new THREE.ShapeGeometry(new THREE.Shape(list.map(([x, y]) => new THREE.Vector2(x, y))));
const WALL = 0x767c84;

/** A strip painted along its length. `edge(u)` gives both sides of it. */
function band(group, n, edge, opacity = 1) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= n; i++) { const [a, b] = edge(i / n); pos.push(a[0], a[1], 0.02, b[0], b[1], 0.02); if (i < n) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g.setIndex(idx);
  part(group, g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: opacity < 1, opacity, side: THREE.DoubleSide, depthWrite: opacity === 1 }));
  return (f) => {
    const c = g.attributes.color;
    for (let i = 0; i <= n; i++) { const q = waterColour(f(i / n)); for (const k of [0, 1]) c.setXYZ(2 * i + k, q.r, q.g, q.b); }
    c.needsUpdate = true;
  };
}
/** Specks carried by the stream, and drops of liquid among them. `at(u, lane, i)` is where one is. */
function specks(group, n, r, at) {
  const make = (color, size, opacity) => {
    const o = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false }), n);
    o.frustumCulled = false;
    o.renderOrder = 5;
    group.add(o);
    return o;
  };
  const [dry, wet] = [make(0xffffff, r, 0.75), make(0x1d5c94, r * 1.7, 1)];
  /** `x(u)` is the share of vapour, or 1 where there is no liquid to show apart. */
  return (go, x = () => 1) => {
    for (let i = 0; i < n; i++) {
      const [u, lane] = drift(i, go);
      const drop = (i * 0.618) % 1 > x(u);
      const [X, Y] = at(u, lane, i);
      (drop ? wet : dry).setMatrixAt(i, m4.makeTranslation(X, Y, 0.3));
      (drop ? dry : wet).setMatrixAt(i, m4.makeScale(0, 0, 0));
    }
    for (const o of [dry, wet]) o.instanceMatrix.needsUpdate = true;
  };
}
/** A motor or a generator lying on its side, with a coupling to the shaft. */
function electric(group, x, y) {
  part(group, lying(0.62, 1.15), metal(0x4d6a72), [x, y, -0.3]);
  for (let i = 0; i < 7; i++) part(group, lying(0.66, 0.05), metal(0x67858d), [x - 0.42 + 0.14 * i, y, -0.3]);
  part(group, new THREE.BoxGeometry(0.42, 0.22, 0.5), metal(0x2f3d42), [x, y + 0.72, -0.3]);
  part(group, new THREE.BoxGeometry(1.2, 0.12, 0.9), iron(), [x, y - 0.72, -0.3]);
}

function turbine() {
  const group = new THREE.Group();
  const [A, B] = [-1.55, 2.5];
  const hub = (u) => 0.34 + 0.16 * u;
  const tip = (u) => 0.62 + 0.78 * u ** 1.25;
  const X = (u) => A + (B - A) * u;
  const us = Array.from({ length: 25 }, (_, i) => i / 24);
  // The casing: its far half behind, and its wall in section above and below.
  part(group, new THREE.LatheGeometry(us.map((u) => new THREE.Vector2(tip(u) + 0.02, X(u))), 40, PI / 2, PI).rotateZ(-PI / 2), std(0x5e646c, { side: THREE.DoubleSide, metalness: 0.3 }));
  for (const k of [1, -1]) part(group, mesh([...us.map((u) => [X(u), k * tip(u)]), ...us.slice().reverse().map((u) => [X(u), k * (tip(u) + 0.13)])]), std(WALL, { side: THREE.DoubleSide, roughness: 0.9 }), [0, 0, 0.03]);
  const paint = [1, -1].map((k) => band(group, 40, (u) => [[X(u), k * hub(u)], [X(u), k * tip(u)]], 0.55));
  // The steam pipe comes down into the narrow end.
  const pipe = band(group, 2, (u) => [[A - 0.02 - 0.36, 1.75 - 1.41 * u], [A - 0.02, 1.75 - 1.41 * u]]);
  for (const x of [A - 0.43, A + 0.03]) part(group, new THREE.BoxGeometry(0.1, x < A ? 2.15 : 1.0, 0.2), std(WALL), [x, x < A ? 0.72 : 1.25, 0.03]);
  part(group, new THREE.BoxGeometry(0.5, 0.1, 0.2), std(WALL), [A - 0.2, -0.38, 0.03]);
  const rotor = new THREE.Group();
  group.add(rotor);
  part(rotor, new THREE.LatheGeometry(us.map((u) => new THREE.Vector2(hub(u), X(u))), 40).rotateZ(-PI / 2), steel());
  part(rotor, lying(0.13, 2.6), steel(), [A - 0.9, 0, 0]);
  const blade = new THREE.BoxGeometry(0.16, 1, 0.05);
  const stages = 7;
  for (let s = 0; s < stages; s++) {
    const u = (s + 0.75) / stages;
    const many = 26;
    const [a, b] = [hub(u), tip(u) - 0.05];
    const row = new THREE.InstancedMesh(blade, metal(0xd2d6da, { roughness: 0.3 }), many);
    const still = new THREE.InstancedMesh(blade, metal(0x646a73), many);
    const [spin, lift, lean] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
    for (let i = 0; i < many; i++) {
      const th = (2 * PI * i) / many;
      row.setMatrixAt(i, m4.identity().multiply(spin.makeRotationX(th)).multiply(lift.makeTranslation(X(u), (a + b) / 2, 0)).multiply(lean.makeRotationY(0.6)).scale(place.set(1, b - a, 1)));
      // The fixed rows are on the far half alone, so that they do not hide the wheel.
      const back = PI * (i / (many - 1)) + PI;
      still.setMatrixAt(i, m4.identity().multiply(spin.makeRotationX(back)).multiply(lift.makeTranslation(X(u) - 0.27, (a + b) / 2 + 0.03, 0)).multiply(lean.makeRotationY(-0.6)).scale(place.set(0.8, b - a, 1)));
    }
    rotor.add(row);
    group.add(still);
  }
  electric(group, -3.1, 0);
  const run = specks(group, 90, 0.035, (u, lane, i) => [X(u), (i % 2 ? 1 : -1) * (hub(u) + (tip(u) - hub(u)) * (0.12 + 0.76 * lane))]);
  return {
    group, dir: -1, inlet: [A - 0.2, 2.02], shaft: [-3.1, 1.15], dot: (u) => [X(u), (hub(u) + tip(u)) / 2],
    draw({ hue, x, go }) {
      for (const p of paint) p(hue);
      pipe(() => hue(0));
      rotor.rotation.x = go * 9;
      run(go, x);
    },
  };
}

function compressor() {
  const group = new THREE.Group();
  const [R, FLOOR, TOP, CRANK, THROW, ROD] = [0.62, 0.02, 1.32, -1.15, 0.48, 1.0];
  for (const k of [1, -1]) {
    part(group, new THREE.BoxGeometry(0.13, 1.75, 0.3), std(WALL), [k * (R + 0.065), 0.5, 0]);
    for (let i = 0; i < 6; i++) part(group, new THREE.BoxGeometry(0.2, 0.06, 0.4), metal(0x9aa0a6), [k * (R + 0.22), -0.1 + 0.25 * i, 0]);
  }
  part(group, new THREE.PlaneGeometry(2 * R, 1.75), std(0x5e646c), [0, 0.5, -0.3]);
  // Two pipes lead to the head, each with a flap in it.
  const pipes = [-1, 1].map((k) => {
    const paint = [band(group, 2, (u) => [[k * (2.9 - 2.62 * u), 1.72], [k * (2.9 - 2.62 * u), 2.02]]), band(group, 2, (u) => [[k * 0.14, 2.02 - 0.62 * u], [k * 0.44, 2.02 - 0.62 * u]])];
    for (const y of [1.67, 2.07]) part(group, new THREE.BoxGeometry(y > 2 ? 2.86 : 2.36, 0.09, 0.2), std(WALL), [k * (y > 2 ? 1.47 : 1.72), y, 0.02]);
    part(group, new THREE.BoxGeometry(0.1, 0.66, 0.2), std(WALL), [k * 0.09, 1.72, 0.02]);
    const flap = part(group, new THREE.BoxGeometry(0.38, 0.06, 0.24).translate(-k * 0.19, 0, 0), std(0xd9c27a, { metalness: 0.4 }), [k * 0.48, 1.4, 0.08]);
    return { paint: (f) => paint.forEach((p) => p(f)), flap, k };
  });
  for (const k of [1, -1]) part(group, new THREE.BoxGeometry(0.24, 0.32, 0.3), std(WALL), [k * 0.6, 1.5, 0]);
  const gas = part(group, new THREE.PlaneGeometry(2 * R, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial(), [0, 1.38, 0.02]);
  const piston = new THREE.Group();
  group.add(piston);
  part(piston, new THREE.BoxGeometry(2 * R - 0.03, 0.4, 0.4), metal(0xc3c7cb), [0, -0.2, 0.05]);
  for (const y of [-0.09, -0.18]) part(piston, new THREE.BoxGeometry(2 * R, 0.035, 0.42), iron(), [0, y, 0.05]);
  const conrod = part(group, new THREE.BoxGeometry(0.13, ROD, 0.12), steel());
  const crank = new THREE.Group();
  crank.position.set(0, CRANK, 0.1);
  group.add(crank);
  part(crank, rod(0.62, 0.1).rotateX(PI / 2), metal(0x6b7077), [0, 0, -0.35]);
  part(crank, new THREE.BoxGeometry(0.2, THROW + 0.2, 0.1), iron(), [0, THROW / 2, -0.05]);
  part(crank, rod(0.09, 0.3).rotateX(PI / 2), std(0xd9c27a, { metalness: 0.5 }), [0, THROW, 0.05]);
  part(crank, rod(0.13, 0.4).rotateX(PI / 2), steel());
  // The belt to the motor.
  const [MX, MY] = [2.35, CRANK + 0.1];
  part(group, rod(0.62, 0.9).rotateX(PI / 2), metal(0x4d6a72), [MX, MY, -0.5]);
  part(group, new THREE.BoxGeometry(1.1, 0.12, 0.9), iron(), [MX, MY - 0.66, -0.4]);
  part(group, rod(0.24, 0.1).rotateX(PI / 2), metal(0x9aa0a6), [MX, MY, -0.05]);
  for (const k of [1, -1]) { const [x0, y0, x1, y1] = [0, CRANK + 0.62 * k, MX, MY + 0.24 * k]; const b = part(group, new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), 0.045, 0.1), std(0x24262a), [(x0 + x1) / 2, (y0 + y1) / 2, -0.1]); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); }
  const reach = TOP - FLOOR; // the charge's height when the piston is lowest
  return {
    group, dir: 1, inlet: [-2.2, 2.32], shaft: [MX, MY + 0.9], dot: () => null,
    draw({ hue, volume, f, go }) {
      const tall = reach * volume(f);
      const y = 1.38 - tall;
      piston.position.y = y;
      gas.scale.y = tall;
      gas.material.color.copy(waterColour(hue(f)));
      pipes[0].paint(() => hue(0));
      pipes[1].paint(() => (f > 0.995 ? hue(1) : hue(0)));
      // The charge is shut in while it is squeezed. The way out opens when it has the pressure.
      pipes[0].flap.rotation.z = f < 0.005 ? 0.5 : 0;
      pipes[1].flap.rotation.z = f > 0.995 ? 0.5 : 0;
      // The pin is a rod's length below the piston's own, and a throw from the shaft.
      const wrist = y - 0.22;
      const a = wrist - CRANK;
      const c = min(1, max(-1, (a * a + THROW * THROW - ROD * ROD) / (2 * a * THROW)));
      const th = -acos(c);
      crank.rotation.z = -th;
      const pin = [THROW * sin(th), CRANK + THROW * cos(th)];
      conrod.position.set(pin[0] / 2, (pin[1] + wrist) / 2, 0.3);
      conrod.rotation.z = Math.atan2(-(0 - pin[0]), wrist - pin[1]);
      this.fill(tall, go);
    },
    /** The same specks in less room. */
    fill: (() => {
      const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), 54);
      dots.frustumCulled = false;
      group.add(dots);
      return (tall, go) => {
        for (let i = 0; i < 54; i++) { const [u, lane] = drift(i, 0); dots.setMatrixAt(i, m4.makeTranslation((R - 0.08) * (2 * lane - 1) + 0.02 * sin(40 * go + i), 1.33 - (tall - 0.09) * u, 0.12)); }
        dots.instanceMatrix.needsUpdate = true;
      };
    })(),
  };
}

function pump() {
  const group = new THREE.Group();
  const EYE = 0.36;
  const WHEEL = 1.02;
  // The volute: its radius grows round the wheel, so there is room for all that leaves it.
  const scroll = (a) => 1.12 + 0.5 * (a / (2 * PI));
  const turn = Array.from({ length: 73 }, (_, i) => (i / 72) * 2 * PI);
  const spot = (r, a) => [r * sin(a), r * cos(a)]; // clockwise from the top
  const outer = turn.map((a) => spot(scroll(a), a));
  const wall = turn.map((a) => spot(scroll(a) + 0.12, a));
  const s = scroll(2 * PI);
  part(group, mesh([...outer, [2.7, s], [2.7, 1.12]]), std(0x3b444d), [0, 0, -0.4]);
  part(group, mesh([...outer, ...wall.slice().reverse()]), std(WALL, { side: THREE.DoubleSide }), [0, 0, 0.05]);
  part(group, new THREE.BoxGeometry(2.75, 0.12, 0.2), std(WALL), [1.36, s + 0.06, 0.05]);
  part(group, new THREE.BoxGeometry(2.2, 0.12, 0.2), std(WALL), [1.62, 1.06, 0.05]);
  part(group, new THREE.BoxGeometry(1.5, 0.14, 0.9), iron(), [0, -1.62, -0.4]);
  const pipe = band(group, 2, (u) => [[2.7 * u, 1.12], [2.7 * u, s]]);
  const ring = band(group, 72, (u) => [spot(EYE, 2 * PI * u), spot(scroll(2 * PI * u), 2 * PI * u)]);
  const wheel = new THREE.Group();
  group.add(wheel);
  const vane = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [EYE + (WHEEL - EYE) * u, -1.15 * u]; });
  for (let k = 0; k < 7; k++) {
    const a = (2 * PI * k) / 7;
    const side = (d) => vane.map(([r, th]) => spot(r, a + th + d / r));
    part(wheel, mesh([...side(0.045), ...side(-0.045).reverse()]), metal(0xd2d6da, { side: THREE.DoubleSide, roughness: 0.3 }), [0, 0, 0.1]);
  }
  part(wheel, new THREE.TorusGeometry(EYE, 0.045, 10, 48), metal(0xaeb4ba), [0, 0, 0.1]);
  part(wheel, rod(0.15, 0.3).rotateX(PI / 2), steel(), [0, 0, 0.1]);
  // Water comes in at the eye from the front, along the shaft.
  const inflow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 8);
  inflow.frustumCulled = false;
  group.add(inflow);
  const path = (u, lane) => {
    // Out along the wheel for the first half, then round the volute and away.
    if (u < 0.5) { const g = 2 * u; return spot(EYE + (WHEEL - EYE) * g, 2 * PI * lane + 2.6 * g); }
    const a = (2 * PI * lane + 2.6) % (2 * PI);
    const left = (2 * PI - a) * 1.2;
    const go = (2 * u - 1) * (left + 2.6);
    if (go < left) { const th = a + go / 1.2; return spot(1.1 + 0.85 * (scroll(th) - 1.12) * (0.3 + 0.6 * ((lane * 7) % 1)), th); }
    return [go - left, 1.2 + 0.34 * ((lane * 7) % 1)];
  };
  const run = specks(group, 80, 0.035, path);
  const guide = new Arrow(new THREE.Vector3(1, 0, 0), new THREE.Vector3(2.85, 1.37, 0.1), 0.75, M.white, undefined, undefined, 0.045);
  group.add(guide);
  return {
    group, dir: 1, inlet: [-2.75, 0], shaft: [-2.75, -0.95], dot: () => null,
    draw({ hue, go }) {
      ring(() => hue(0.5));
      pipe(() => hue(1));
      wheel.rotation.z = -go * 9;
      run(go);
      for (let i = 0; i < 8; i++) { const a = (2 * PI * i) / 8 + go * 5; inflow.setMatrixAt(i, m4.makeTranslation(0.25 * sin(a), 0.25 * cos(a), 0.2)); }
      inflow.instanceMatrix.needsUpdate = true;
    },
  };
}

function valve() {
  const group = new THREE.Group();
  const [LONG, WIDE, NECK] = [3.2, 0.55, 0.17];
  // The bore narrows to the seat. It opens sharply after it, as a real one does.
  const half = (x) => (x < -0.75 || x > 0.42 ? WIDE : x < 0 ? NECK + (WIDE - NECK) * sin(((-x / 0.75) * PI) / 2) : NECK + (WIDE - NECK) * sin(((x / 0.42) * PI) / 2));
  const xs = Array.from({ length: 81 }, (_, i) => -LONG + (2 * LONG * i) / 80);
  part(group, new THREE.PlaneGeometry(2 * LONG, 2 * WIDE), std(0x4a5058), [0, 0, -0.35]);
  for (const k of [1, -1]) part(group, mesh([...xs.map((x) => [x, k * half(x)]), [LONG, k * 0.72], [0.6, k * 0.72], [0.6, k * 0.95], [-0.6, k * 0.95], [-0.6, k * 0.72], [-LONG, k * 0.72]]), std(WALL, { side: THREE.DoubleSide, roughness: 0.9 }), [0, 0, 0.05]);
  const paint = band(group, 80, (u) => { const x = -LONG + 2 * LONG * u; return [[x, -half(x)], [x, half(x)]]; });
  // The needle, its stem and the wheel that turns it.
  part(group, new THREE.ConeGeometry(0.15, 0.42, 24).rotateX(PI), std(0xd9c27a, { metalness: 0.5 }), [0, 0.23, 0.1]);
  part(group, rod(0.075, 1.35), std(0xd9c27a, { metalness: 0.5 }), [0, 1.05, 0.1]);
  part(group, new THREE.CylinderGeometry(0.2, 0.28, 0.35, 24), metal(0x9aa0a6), [0, 1.12, 0.1]);
  part(group, new THREE.TorusGeometry(0.5, 0.06, 12, 40).rotateX(PI / 2), std(M.red), [0, 1.72, 0.1]);
  part(group, lying(0.035, 0.95), std(M.red), [0, 1.72, 0.1]);
  const at = (u, lane) => { const x = -LONG + 2 * LONG * u; return [x, (2 * lane - 1) * 0.84 * half(x)]; };
  const run = specks(group, 110, 0.035, at);
  return {
    group, dir: -1, inlet: [-2.3, 1.05], shaft: null, dot: (u) => [-0.75 + 1.17 * u, 0],
    draw({ hue, x, go }) {
      // All of the drop is at the seat, so the state changes there and nowhere else.
      const local = (u) => min(1, max(0, (-LONG + 2 * LONG * u + 0.3) / 0.72));
      paint((u) => hue(local(u)));
      run(go, (u) => x(local(u)));
    },
  };
}

/** `at` is the middle of the space the machine stands in. */
export function createMachines(stage, at) {
  const all = { turbine: turbine(), compressor: compressor(), pump: pump(), valve: valve() };
  const holder = stage.add(new THREE.Group());
  holder.position.set(at[0], at[1], 0);
  for (const o of Object.values(all)) { o.group.scale.x = o.dir; holder.add(o.group); }
  const here = stage.bead(0.13, M.yellow, false);
  here.renderOrder = 8;
  Object.assign(here.material, { depthTest: false, transparent: true });
  const spot = (o, q) => q && [at[0] + o.dir * q[0], at[1] + q[1], 0];
  return {
    show(on) { holder.visible = on; if (!on) here.visible = false; },
    /** `hue(u)`, `x(u)` and `volume(u)`: temperature from 0 to 1, share of vapour, and v/v₁, a share u of the way through. */
    draw(device, state) {
      for (const [id, o] of Object.entries(all)) o.group.visible = id === device;
      const o = all[device];
      o.draw(state);
      const q = spot(o, o.dot(state.f));
      here.visible = !!q;
      if (q) here.position.set(...q);
      return { inlet: spot(o, o.inlet), shaft: spot(o, o.shaft) };
    },
  };
}
