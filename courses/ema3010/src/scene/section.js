import { M, THREE } from '@flux/shells/scene/stage.js';
import { createLines } from '@flux/shells/scene/bodies.js';

/** A colour from the palette, mixed a share `f` toward another, as three bytes. */
export const ink = (color, to = 0x000000, f = 0) => [16, 8, 0].map((k) => Math.round(((color >> k) & 255) * (1 - f) + ((to >> k) & 255) * f));

/**
 * The drawn metal: one picture of `nx` by `ny` cells on the answer layer, with a rim. `paint(key, color)` fills it
 * again when `key` changes; `color(k)` gives the three bytes of cell k, counted from the lower left.
 */
export function createFace(stage, { x, y, nx, ny }) {
  const pixels = new Uint8Array(nx * ny * 4).fill(255);
  const picture = new THREE.DataTexture(pixels, nx, ny);
  picture.magFilter = picture.minFilter = THREE.LinearFilter;
  picture.colorSpace = THREE.SRGBColorSpace;
  const face = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(x[1] - x[0], y[1] - y[0]), new THREE.MeshBasicMaterial({ map: picture })), true);
  face.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, 0);
  const rim = createLines(stage, { width: 1.8, opacity: 0.6 });
  rim.draw([[x[0], y[0], 0.05], [x[1], y[0], 0.05], [x[1], y[1], 0.05], [x[0], y[1], 0.05], [x[0], y[0], 0.05]]);
  let painted = null;
  return {
    face,
    paint(key, color) {
      if (key === painted) return;
      painted = key;
      for (let k = 0; k < nx * ny; k++) {
        const [r, g, b] = color(k);
        pixels[4 * k] = r;
        pixels[4 * k + 1] = g;
        pixels[4 * k + 2] = b;
      }
      picture.needsUpdate = true;
    },
  };
}

/** A flat patch of a diagram, through points the window `map` places. */
export function patch(stage, map, points, color, opacity) {
  const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(map.X(a), map.Y(b))));
  return stage.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })));
}

/** The four parts of steel, in the colours every steel lab uses. Austenite has not changed yet, so it is red. */
export const STEEL_CSS = { austenite: 'var(--red)', pearlite: 'var(--blue)', bainite: 'var(--green)', martensite: 'var(--text)' };
const PAIRS = [
  [ink(M.red, 0x000000, 0.34), ink(M.red, 0x000000, 0.62)],
  [ink(M.blue, 0x0b1a24, 0.25), ink(M.blue, 0x0b1a24, 0.82)],
  [ink(M.green, 0x0b1a10, 0.2), ink(M.green, 0x0b1a10, 0.66)],
  [ink(M.white, 0x15161a, 0.55), ink(M.white, 0x15161a, 0.06)],
];
export const steelInk = (section) => (k) => {
  const [a, b] = PAIRS[section.phase[k]];
  const f = section.ink[k];
  return f === 0 ? a : f === 1 ? b : a.map((v, i) => v + f * (b[i] - v));
};

/** Labels in a row, sharing its width between the ones that have something to say. */
export function row(stage, tags, y, [a, b]) {
  return (list) => {
    const on = list.filter((l) => l.on);
    list.forEach((l, i) => {
      stage.say(tags[i], l.text);
      tags[i].element.style.color = l.color;
      stage.show(tags[i], l.on);
      if (l.on) tags[i].position.set(a + ((on.indexOf(l) + 0.5) / on.length) * (b - a), y, 0.4);
    });
  };
}
