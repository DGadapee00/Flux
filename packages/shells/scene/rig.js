/**
 * The camera for scene labs. A lab names its views; turning by hand leaves them. A flat view is the
 * same scene through a very long lens, so 3D becomes a graph without the picture being swapped.
 * It keeps the scene in the space the panels leave free.
 */
import * as THREE from 'three';

const LENS = 34;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = (sel) => {
  const el = document.querySelector(sel);
  if (!el || !el.offsetParent && getComputedStyle(el).position !== 'fixed') return null;
  const r = el.getBoundingClientRect();
  return r.width && r.height ? r : null;
};

/** The rectangle of the window with no panel over it. */
export function freeSpace() {
  const W = innerWidth;
  const H = innerHeight;
  if (W <= 720) {
    // Panels in the top half push the picture down. Those in the bottom half push it up.
    const all = ['#brand', '#toggles', '#views', '#btn-sheet', '#controls', '#eq-panel', '#readout'].map(box).filter(Boolean);
    const upper = all.filter((r) => r.top + r.bottom < H);
    const top = Math.max(0, ...upper.map((r) => r.bottom)) + 4;
    const bottom = Math.min(H, ...all.filter((r) => !upper.includes(r)).map((r) => r.top)) - 4;
    return { left: 0, right: W, top, bottom: Math.max(bottom, top + 120) };
  }
  const left = Math.max(8, ...['#eq-panel', '#problems', '#units-ref', '#notes'].map((s) => box(s)?.right ?? 0)) + 8;
  const right = Math.min(W, ...['#controls'].map((s) => box(s)?.left ?? W)) - 8;
  return { left: Math.min(left, right - 240), right, top: (box('#views')?.bottom ?? 60) + 6, bottom: H - 36 };
}

/** `foot` keeps that many pixels clear under the picture on a phone, for a line of text below its graph. */
export function createRig({ camera, controls, onView, foot = 0 }) {
  let views = {};
  let first = '';
  let view = '';
  let tween = null;
  let on = false;
  let saved = null;
  let free = { left: 0, right: 1, top: 0, bottom: 1 };
  const shift = { x: 0, y: 0, w: 0, h: 0 };

  function measure(instant) {
    free = freeSpace();
    if (foot && innerWidth <= 720) free.bottom = Math.max(free.bottom - foot, free.top + 120);
    const W = innerWidth;
    const H = innerHeight;
    const x = (free.left + free.right) / 2 - W / 2;
    const y = (free.top + free.bottom) / 2 - H / 2;
    const f = instant ? 1 : 0.2;
    const nx = shift.x + (x - shift.x) * f;
    const ny = shift.y + (y - shift.y) * f;
    if (!instant && Math.abs(nx - shift.x) + Math.abs(ny - shift.y) < 0.2 && shift.w === W && shift.h === H) return;
    Object.assign(shift, { x: nx, y: ny, w: W, h: H });
    camera.setViewOffset(W, H, -nx, -ny, W, H);
  }
  /** How far back a view's half-width and half-height need the camera, for the free space. */
  function distance(v) {
    const tan = Math.tan((v.fov * Math.PI) / 360) / innerHeight;
    return Math.max(v.h / (tan * (free.bottom - free.top)), v.w / (tan * (free.right - free.left)));
  }
  function place(dir, at, d, fov) {
    camera.fov = fov;
    camera.position.copy(at).addScaledVector(dir, d);
    controls.target.copy(at);
    camera.lookAt(at);
    camera.updateProjectionMatrix();
  }
  const name = (v) => {
    view = v;
    onView(v);
  };
  function go(to = first, instant = still()) {
    const v = views[to];
    if (!v) return;
    name(to);
    if (instant) {
      tween = null;
      place(v.dir, v.at, distance(v), v.fov);
      return;
    }
    const off = camera.position.clone().sub(controls.target);
    // Frame size, not distance, is what eases: the lens flattens without the picture jumping.
    tween = { f: 0, v, dir: off.clone().normalize(), at: controls.target.clone(), size: off.length() * Math.tan((camera.fov * Math.PI) / 360), fov: camera.fov };
  }
  const qa = new THREE.Quaternion();
  const q0 = new THREE.Quaternion();
  const fit = { w: 0, h: 0 };
  function step(dt) {
    if (!on) return;
    measure(false);
    const w = free.right - free.left;
    const h = free.bottom - free.top;
    // A panel opened or the window turned: fit the same view to the new space.
    if (view && !tween && (Math.abs(w - fit.w) > 2 || Math.abs(h - fit.h) > 2)) go(view);
    Object.assign(fit, { w, h });
    if (tween) {
      tween.f = Math.min(1, tween.f + dt / 1.15);
      const { f, v } = tween;
      const e = f * f * f * (f * (6 * f - 15) + 10);
      qa.setFromUnitVectors(tween.dir, v.dir);
      const dir = tween.dir.clone().applyQuaternion(q0.identity().slerp(qa, e));
      const fov = tween.fov * (v.fov / tween.fov) ** e;
      const size = THREE.MathUtils.lerp(tween.size, distance(v) * Math.tan((v.fov * Math.PI) / 360), e);
      place(dir, tween.at.clone().lerp(v.at, e), size / Math.tan((fov * Math.PI) / 360), fov);
      if (f === 1) tween = null;
      return;
    }
    if (!view && camera.fov < LENS - 0.1) {
      // Turned by hand out of a flat view: bring the depth back, at the same size on screen.
      const fov = camera.fov + (LENS - camera.fov) * Math.min(1, dt * 5);
      const off = camera.position.clone().sub(controls.target);
      off.multiplyScalar(Math.tan((camera.fov * Math.PI) / 360) / Math.tan((fov * Math.PI) / 360));
      camera.position.copy(controls.target).add(off);
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    controls.update();
  }
  let from = null;
  const aim = () => camera.position.clone().sub(controls.target).normalize();
  controls.addEventListener('start', () => {
    if (!on) return;
    tween = null;
    from = aim();
  });
  controls.addEventListener('change', () => {
    if (on && view && from && !tween && aim().angleTo(from) > 0.03) name('');
  });

  return {
    get on() { return on; },
    get view() { return view; },
    get free() { return free; },
    get moving() { return !!tween; },
    go,
    step,
    enter(next, start) {
      if (!on) saved = { fov: camera.fov, near: camera.near, far: camera.far, min: controls.minDistance, max: controls.maxDistance, pan: controls.enablePan, rotate: controls.enableRotate };
      on = true;
      from = null;
      views = Object.fromEntries(Object.entries(next).map(([k, v]) => [k, { fov: v.flat ? 4 : LENS, ...v, dir: new THREE.Vector3(...v.dir).normalize(), at: new THREE.Vector3(...v.at) }]));
      first = start || Object.keys(views)[0];
      Object.assign(camera, { near: 0.5, far: 1200 });
      Object.assign(controls, { minDistance: 6, maxDistance: 900, enablePan: false, enableRotate: Object.values(views).some((v) => !v.flat) });
      measure(true);
      go(first, true);
    },
    leave() {
      if (!on) return;
      on = false;
      tween = null;
      Object.assign(camera, { fov: saved.fov, near: saved.near, far: saved.far });
      Object.assign(controls, { minDistance: saved.min, maxDistance: saved.max, enablePan: saved.pan, enableRotate: saved.rotate });
      Object.assign(shift, { x: 0, y: 0 });
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
      onView('');
    },
  };
}
