/**
 * The hand. A lab's `hand` lists what can be held; each part moves along one axis of the scene.
 * A press on anything else turns the view.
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
    const u = AXES[part.axis];
    const { origin, direction: d } = ray.ray;
    const b = u.dot(d);
    if (1 - b * b < 1e-4) return null; // looking straight down the axis
    w.copy(held.from).sub(origin);
    return (b * d.dot(w) - u.dot(w)) / (1 - b * b);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || held) return;
    const got = under(e);
    if (!got) return;
    e.stopImmediatePropagation();
    canvas.setPointerCapture(e.pointerId);
    got.part.grip.getWorldPosition(pos);
    held = { ...got, id: e.pointerId, from: pos.clone(), offset: 0 };
    held.offset = along(e, got.part) ?? 0;
    got.hand.down(got.s, got.handle, got.part);
    canvas.style.cursor = 'grabbing';
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!held) {
      if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = under(e) ? 'grab' : '';
      return;
    }
    if (e.pointerId !== held.id) return;
    const d = along(e, held.part);
    if (d == null) return;
    const value = held.from[held.part.axis] + d - held.offset;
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
