/** Solid gears and pulleys, cut from their tooth counts. */
import { THREE } from '@flux/shells/scene/stage.js';

const { PI, cos, sin } = Math;
const TURN = 2 * PI;

/** A gear's outline at pitch radius 1, or the inside of a ring gear. */
function outline(n, ring) {
  const m = 2 / n;
  const [root, tip] = ring ? [1 + 1.25 * m, 1 - m] : [1 - 1.25 * m, 1 + m];
  const pts = [];
  for (let i = 0; i < n; i++) for (const [f, r] of [[-0.35, root], [-0.12, tip], [0.12, tip], [0.35, root]]) { const a = ((i + f) * TURN) / n; pts.push(new THREE.Vector2(r * cos(a), r * sin(a))); }
  return pts;
}
/**
 * A wheel as a solid of pitch radius 1 and depth 1: `n` teeth, or a plain pulley with none, or a `ring` gear with its
 * teeth inside. A tooth points along +x.
 */
export function solidGear(w) {
  let shape;
  if (w.ring) { shape = new THREE.Shape().absarc(0, 0, 1 + 6 / w.n, 0, TURN); shape.holes.push(new THREE.Path(outline(w.n, true).reverse())); } else {
    shape = w.n ? new THREE.Shape(outline(w.n)) : new THREE.Shape().absarc(0, 0, 1, 0, TURN);
    // Holes in the web, so that the turning shows.
    const inner = w.n ? 1 - 2.5 / w.n : 1;
    for (let i = 0; i < 5; i++) { const a = (i * TURN) / 5 + TURN / 10; const r = 0.19 * inner; shape.holes.push(new THREE.Path().absarc(0.6 * inner * cos(a), 0.6 * inner * sin(a), r, 0, TURN, true)); }
  }
  return new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 40 });
}
