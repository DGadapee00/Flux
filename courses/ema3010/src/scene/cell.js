import { M, THREE } from '@flux/shells/scene/stage.js';

const { PI, cos, sin, sqrt } = Math;
const v3 = (...p) => new THREE.Vector3(...p);
/** Where the cell's own axes point in the picture: a₁ toward you, a₂ to the right, a₃ up. */
export const place = (L, [p, q, r]) => [(q - 0.5) * L, (r - 0.5) * L, (p - 0.5) * L];

/** A flat sector of the unit disc, from direction u to direction v over `angle` radians. */
function sector(u, v, angle = PI / 2, n = 28) {
  const q = [];
  for (let i = 0; i < n; i++) for (const p of [v3(0, 0, 0), ...[i, i + 1].map((j) => u.clone().multiplyScalar(cos((angle * j) / n)).addScaledVector(v, sin((angle * j) / n)))]) q.push(...p.toArray());
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
  return g;
}

/**
 * The atoms of one cell, each cut where the cell ends: an eighth at a cube's corner, a half on a face, a whole one
 * inside. `size(r, whole)` sets the atoms' radius, and draws them uncut when `whole` is on. `light(test)` lights some.
 * Corner atoms are blue and the others gold. They are the same element.
 */
export function createCell(stage, structure, L) {
  const group = stage.add(new THREE.Group());
  const paint = (color) => [new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.28), side: THREE.DoubleSide })];
  const ink = { corner: paint(M.blueD), other: paint(M.gold) };
  const ball = new THREE.SphereGeometry(1, 36, 24);
  const [ex, ey, ez] = [v3(1, 0, 0), v3(0, 1, 0), v3(0, 0, 1)];
  const atoms = [];
  function add(kind, at, pos, cut, caps) {
    const o = new THREE.Group();
    const [skin, face] = ink[kind];
    const part = new THREE.Group();
    if (cut) part.add(new THREE.Mesh(cut, skin));
    for (const g of caps || []) part.add(new THREE.Mesh(g, face));
    const full = new THREE.Mesh(ball, skin);
    o.add(part, full);
    o.position.set(...pos);
    group.add(o);
    atoms.push({ o, part, full, at, cut: !!cut });
  }
  if (structure === 'hcp') {
    const c = sqrt(8 / 3) * L;
    const wedge = new THREE.SphereGeometry(1, 28, 18, -PI / 3, (2 * PI) / 3, 0, PI / 2);
    const [a, b] = [-PI / 3, PI / 3].map((f) => v3(-cos(f), 0, sin(f)));
    const across = a.clone().multiplyScalar(-cos((2 * PI) / 3)).add(b).normalize();
    const caps = [sector(a, across, (2 * PI) / 3), sector(a, ey), sector(b, ey)];
    for (const up of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const f = (k * PI) / 3;
        add('corner', null, [L * cos(f), (up * c) / 2, L * sin(f)], wedge, caps);
        atoms.at(-1).part.rotation.y = -f;
        atoms.at(-1).part.scale.y = -up;
      }
      add('corner', null, [0, (up * c) / 2, 0], new THREE.SphereGeometry(1, 36, 14, 0, 2 * PI, 0, PI / 2), [sector(ex, ez, 2 * PI, 60)]);
      atoms.at(-1).part.scale.y = -up;
    }
    for (let k = 0; k < 3; k++) { const f = PI / 6 + (2 * PI * k) / 3; add('other', null, [(L / sqrt(3)) * cos(f), 0, (L / sqrt(3)) * sin(f)]); }
  } else {
    const eighth = new THREE.SphereGeometry(1, 20, 14, 0, PI / 2, 0, PI / 2); // x < 0, y > 0, z > 0
    const caps = [sector(v3(-1, 0, 0), ey), sector(v3(-1, 0, 0), ez), sector(ey, ez)];
    for (const p of [0, 1]) for (const q of [0, 1]) for (const r of [0, 1]) {
      add('corner', [p, q, r], place(L, [p, q, r]), eighth, caps);
      atoms.at(-1).part.scale.set(q ? 1 : -1, r ? -1 : 1, p ? -1 : 1);
    }
    if (structure === 'bcc') add('other', [0.5, 0.5, 0.5], [0, 0, 0]);
    if (structure === 'fcc') {
      const half = new THREE.SphereGeometry(1, 36, 14, 0, 2 * PI, 0, PI / 2);
      const disc = [sector(ex, ez, 2 * PI, 60)];
      for (let i = 0; i < 3; i++) for (const s of [0, 1]) {
        const at = [0.5, 0.5, 0.5];
        at[i] = s;
        const pos = v3(...place(L, at));
        add('other', at, pos.toArray(), half, disc);
        atoms.at(-1).part.quaternion.setFromUnitVectors(ey, pos.clone().normalize().negate());
      }
    }
  }
  return {
    group, atoms,
    size(r, whole) {
      for (const a of atoms) {
        a.o.scale.setScalar(r);
        a.part.visible = a.cut && !whole;
        a.full.visible = whole || !a.cut;
      }
    },
    light(test, big = 1.45) {
      for (const a of atoms) if (test(a.at)) a.o.scale.multiplyScalar(big);
    },
  };
}

/** The edges of the cell, as chains for `createLines`. */
export function edges(structure, L) {
  if (structure === 'hcp') {
    const c = (sqrt(8 / 3) * L) / 2;
    const ring = (y) => Array.from({ length: 7 }, (_, k) => [L * cos((k * PI) / 3), y, L * sin((k * PI) / 3)]);
    return [ring(-c), ring(c), ...Array.from({ length: 6 }, (_, k) => [ring(-c)[k], ring(c)[k]])];
  }
  const P = (...p) => place(L, p);
  const out = [];
  for (const u of [0, 1]) for (const v of [0, 1]) out.push([P(0, u, v), P(1, u, v)], [P(u, 0, v), P(u, 1, v)], [P(u, v, 0), P(u, v, 1)]);
  return out;
}
