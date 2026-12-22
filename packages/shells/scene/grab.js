/**
 * The hand. A lab's `hand` lists what can be held; each part moves along one axis of the scene, or
 * with two axes, such as 'xy' or 'xz', over the plane they span. Then `move` gets both, as { x, y }.
 * A part with `track(handle)` slides along a drawn path: `track` gives `{ points, i }`, the path's points
 * (null where it leaves the picture) and the index the body is at. `move` gets the nearest index.
 * A part marked `here` is a whole plane: its body jumps to where it was pressed. A press on anything
 * else turns the view.
 */
import * as THREE from 'three';

const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

export function createGrab({ camera, controls, canvas, current }) {
  const ray = new THREE.Raycaster();
  const pos = new THREE.Vector3();
  const w = new THREE.Vector3();
  let held = null;

  function aim(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
  }
  function under(e) {
    const now = current();
    if (!now) return null;
    aim(e);
    const parts = now.hand.parts(now.handle).filter((p) => p.grip.visible);
    const hit = ray.intersectObjects(parts.map((p) => p.grip), false)[0];
    return hit ? { ...now, part: parts.find((p) => p.grip === hit.object) } : null;
  }
  /** Where along the part's axis the pointer is nearest. */
  function along(e, part) {
    aim(e);
    if (part.axis.length === 2) {
      const [a, b] = part.axis;
      const n = 'xyz'.replace(a, '').replace(b, '');
      const { origin, direction } = ray.ray;
      if (Math.abs(direction[n]) < 0.05) return null; // the plane is edge on
      const f = (held.from[n] - origin[n]) / direction[n];
      return { [a]: origin[a] + f * direction[a], [b]: origin[b] + f * direction[b] };
    }
    const u = AXES[part.axis];
    const { origin, direction: d } = ray.ray;
    const b = u.dot(d);
    if (1 - b * b < 1e-4) return null; // looking straight down the axis
    w.copy(held.from).sub(origin);
    return (b * d.dot(w) - u.dot(w)) / (1 - b * b);
  }

  /** The index of the path point nearest the pointer on the screen. It looks only near the body, so it never jumps to another branch. */
  function onTrack(e, part) {
    const r = canvas.getBoundingClientRect();
    const { points, i } = part.track(held.handle);
    let best = [i, Infinity];
    for (let k = Math.max(0, Math.round(i) - 70); k <= Math.min(points.length - 1, Math.round(i) + 70); k++) {
      if (!points[k]) continue;
      w.set(...points[k]).project(camera);
      const d = Math.hypot(((w.x + 1) / 2) * r.width + r.left - e.clientX, ((1 - w.y) / 2) * r.height + r.top - e.clientY) + 0.004 * Math.abs(k - i);
      if (d < best[1]) best = [k, d];
    }
    return best[0];
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || held) return;
    const got = under(e);
    if (!got) return;
    e.stopImmediatePropagation();
    canvas.setPointerCapture(e.pointerId);
    got.part.grip.getWorldPosition(pos);
    held = { ...got, id: e.pointerId, from: pos.clone(), offset: 0 };
    if (!got.part.track) held.offset = along(e, got.part) ?? 0;
    if (typeof held.offset === 'object') for (const k in held.offset) held.offset[k] = got.part.here ? 0 : held.offset[k] - pos[k];
    got.hand.down(got.s, got.handle, got.part);
    if (got.part.here) { const at = along(e, got.part); if (at) got.hand.move(got.s, got.handle, at, got.part); }
    canvas.style.cursor = 'grabbing';
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!held) {
      if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = under(e) ? 'grab' : '';
      return;
    }
    if (e.pointerId !== held.id) return;
    if (held.part.track) {
      held.hand.move(held.s, held.handle, onTrack(e, held.part), held.part);
      return;
    }
    const d = along(e, held.part);
    if (d == null) return;
    const value = typeof d === 'object' ? Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v - (held.offset[k] || 0)])) : held.from[held.part.axis] + d - (held.offset || 0);
    held.hand.move(held.s, held.handle, value, held.part);
  });
  function end(e) {
    if (!held || (e && e.pointerId !== held.id)) return;
    const { hand, s, handle, part } = held;
    held = null;
    canvas.style.cursor = '';
    hand.up?.(s, handle, part);
  }
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  return { get held() { return !!held; }, drop: () => end() };
}
