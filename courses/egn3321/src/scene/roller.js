/**
 * A round body whose rim is as heavy as its k = I/(mR²) says, and a wheelchair, each rolling along a line.
 * k = 1 is a hoop. Down to ½ the ring thickens until it is a solid disk. 2/5 is a ball. k = 0 does not turn: it is a
 * sliding block. No sums: the lab gives the place, the size and the turn.
 */
import { M, THREE, iron, steel } from '@flux/shells/scene/stage.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';

const { PI, abs, cos, max, min, sin, sqrt } = Math;
export const nameOf = (k) => (k === 0 ? 'sliding block' : abs(k - 0.4) < 1e-9 ? 'ball' : abs(k - 0.5) < 1e-9 ? 'solid disk' : k === 1 ? 'hoop' : k > 0.5 ? 'ring' : 'heavy hub');

/** A flat ring with square edges: inner radius a of 1, and half as thick as d. */
function ring(a, d) {
  const g = new THREE.LatheGeometry([[a, -d], [1, -d], [1, d], [a, d], [a, -d]].map(([x, y]) => new THREE.Vector2(max(x, 1e-4), y)), 96).toNonIndexed();
  g.rotateX(PI / 2);
  g.computeVertexNormals();
  return g;
}

export function createRoller(stage) {
  const part = (g, m = steel()) => stage.add(new THREE.Mesh(g, m));
  const ball = part(new THREE.SphereGeometry(1, 48, 32));
  const block = part(new THREE.BoxGeometry(2, 1.3, 1));
  const body = part(ring(0.5, 0.22));
  body.material.side = THREE.DoubleSide;
  const [rear, caster] = [0, 1].map(() => part(ring(0.86, 0.1), iron()));
  const line = createLines(stage, { color: M.white, width: 2, opacity: 0.6, most: 160 });
  const frame = createLines(stage, { color: M.white, width: 3.2, opacity: 0.9, most: 20 });
  let made = null;
  return {
    body,
    /** The contact stands at `foot`, on a line falling at `th`. `size` is the drawn radius and `turn` how far it has rolled, in radii. */
    draw({ k, foot, th, size, turn, chair = false }) {
      const [ux, uy, nx, ny] = [cos(th), -sin(th), sin(th), cos(th)];
      const at = (x, y) => [foot[0] + size * (x * ux + y * nx), foot[1] + size * (x * uy + y * ny)];
      const kind = chair ? 'chair' : nameOf(k);
      ball.visible = kind === 'ball';
      block.visible = kind === 'sliding block';
      body.visible = ['ring', 'hoop', 'solid disk', 'heavy hub'].includes(kind);
      for (const o of [rear, caster]) o.visible = chair;
      if (body.visible && made !== k) { made = k; body.geometry.dispose(); body.geometry = k >= 0.5 ? ring(min(0.9, sqrt(2 * k - 1)), 0.22) : ring(0, 0.3); }
      const hub = k < 0.5 && body.visible ? sqrt(2 * k) : 1;
      const mid = at(0, 1);
      for (const o of [ball, body]) { o.position.set(...mid, 0); o.scale.set(size * hub, size * hub, size); o.rotation.z = -th - turn; }
      block.position.set(...at(0, 0.65), 0);
      block.scale.setScalar(size);
      block.rotation.z = -th;
      frame.draw();
      // Marks that turn with the body.
      const mark = (x, y, r, a, b, phi) => [0, PI / 2, PI, 1.5 * PI].map((q) => [a, b].map((f) => { const w = q - PI / 2 - phi; return [...at(x + f * r * cos(w), y + f * r * sin(w)), 0.62]; }));
      if (chair) {
        const small = 0.27;
        rear.position.set(...at(0, 1), 0.1);
        rear.scale.setScalar(size);
        caster.position.set(...at(1.55, small), 0.1);
        caster.scale.setScalar(size * small);
        const P = (...l) => l.map((q) => [...at(...q), 0.3]);
        frame.draw(P([-0.55, 2.75], [-0.3, 1.45], [1.2, 1.55], [1.75, 0.6], [2.15, 0.6]), P([-0.3, 1.45], [0, 1], [1.45, 0.95], [1.55, small]), P([-0.55, 2.75], [-0.95, 2.72]));
        line.draw(...mark(0, 1, 1, 0.05, 0.86, turn), ...mark(1.55, small, small, 0, 0.8, turn / small));
      } else if (kind === 'sliding block') line.draw();
      else {
        const inner = k > 0.5 ? min(0.9, sqrt(2 * k - 1)) : 0;
        line.draw(...mark(0, 1, 1, inner, 1, turn), ...(hub < 1 ? [arc(...mid, size, 0, 2 * PI, 48)] : []));
      }
    },
  };
}
