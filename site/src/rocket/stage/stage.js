import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { studio } from './metal.js';

/**
 * One renderer draws every 3D picture on the page. Each picture is a plain canvas: the scene is drawn off screen
 * and copied in. A scene is built when it comes near the window and drawn only while it can be seen.
 */
export const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const RATIO = Math.min(2, window.devicePixelRatio);

export function createStage() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  Object.assign(renderer, { localClippingEnabled: true, toneMapping: THREE.NeutralToneMapping });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const light = studio(renderer);
  const buffer = renderer.domElement;
  const views = new Set();
  let size = [0, 0];
  let queued = false;
  let last = 0;

  function paint(view) {
    const { canvas, scene, camera, tags } = view;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    const [W, H] = [Math.round(w * RATIO), Math.round(h * RATIO)];
    if (W > size[0] || H > size[1]) {
      size = [Math.max(W, size[0]), Math.max(H, size[1])];
      renderer.setSize(...size, false);
    }
    if (canvas.width !== W || canvas.height !== H) Object.assign(canvas, { width: W, height: H });
    camera.aspect = w / h;
    view.fit?.(camera, w, h);
    camera.updateProjectionMatrix();
    renderer.setViewport(0, 0, W, H);
    renderer.render(scene, camera);
    const pen = canvas.getContext('2d');
    pen.clearRect(0, 0, W, H);
    pen.drawImage(buffer, 0, size[1] - H, W, H, 0, 0, W, H);
    const at = new THREE.Vector3();
    for (const { el, where, dot, show, spot } of tags) {
      const [x, y, z, dx = 0, dy = 0] = where(w);
      at.set(x, y, z).project(camera);
      const [px, py] = [((at.x + 1) / 2) * w, ((1 - at.y) / 2) * h];
      const half = el.offsetWidth / 2;
      const tx = Math.max(half + 8, Math.min(w - half - 8, spot ? spot(w)[0] * w : px + dx));
      const ty = Math.max(el.offsetHeight / 2 + 6, Math.min(h - el.offsetHeight / 2 - 6, spot ? spot(w)[1] * h : py + dy));
      const seen = px < 0 || px > w || py < 0 || py > h ? 0 : show ? show() : 1;
      el.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
      el.style.opacity = seen;
      if (dot) {
        const l = Math.hypot(tx - px, ty - py);
        dot.style.transform = `translate(${px}px, ${py}px) rotate(${Math.atan2(ty - py, tx - px)}rad)`;
        // The line stops at the edge of the label's box.
        const [ax, ay] = [Math.abs(tx - px) / l, Math.abs(ty - py) / l];
        dot.style.width = `${Math.max(0, l - Math.min((half + 6) / (ax + 1e-6), (el.offsetHeight / 2 + 4) / (ay + 1e-6)))}px`;
        dot.style.opacity = seen;
      }
    }
  }

  function tick(now) {
    queued = false;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    let more = false;
    for (const view of views) {
      if (!view.seen) continue;
      const moving = view.frame ? view.frame(dt) : false;
      if (moving || view.dirty) paint(view);
      view.dirty = false;
      more ||= moving;
    }
    if (more) wake();
  }
  function wake() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(tick);
    }
  }

  /** Puts a scene in a figure. `make(kit)` fills the scene and may return { frame, fit }. */
  function mount(figure, make) {
    const canvas = figure.querySelector('canvas');
    let view = null;
    const build = () => {
      const scene = new THREE.Scene();
      scene.environment = light;
      const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
      const holder = figure.querySelector('.tags');
      view = { canvas, scene, camera, tags: [], dirty: true, seen: false };
      const redraw = () => {
        view.dirty = true;
        if (view.seen) wake();
      };
      const kit = {
        THREE, scene, camera, figure, redraw, find: (s) => figure.querySelector(s),
        /** A label on the picture. `where` gives its point, then how far it stands off in pixels. `spot` puts it at a share of the width and height. */
        tag(html, where, { cls = '', line = false, show, spot } = {}) {
          const el = Object.assign(document.createElement('span'), { innerHTML: html, className: cls });
          const dot = line ? Object.assign(document.createElement('i'), { className: cls }) : null;
          if (dot) holder.append(dot);
          holder.append(el);
          view.tags.push({ el, where, dot, show, spot });
          return el;
        },
        sun({ at = [-4, 9, 6], power = 1.5, reach = 5, floor } = {}) {
          const sun = new THREE.DirectionalLight(0xffffff, power);
          sun.position.set(...at);
          sun.castShadow = true;
          sun.shadow.mapSize.set(1024, 1024);
          Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 40 });
          Object.assign(sun.shadow, { bias: -0.0006, normalBias: 0.02, radius: 7 });
          scene.add(sun);
          if (floor !== undefined) {
            const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.3 }));
            ground.rotation.x = -Math.PI / 2;
            ground.position.y = floor;
            ground.receiveShadow = true;
            scene.add(ground);
          }
          return sun;
        },
        /** Lets the reader turn the picture. The camera stays far enough back to show `box` (half width, half height). */
        orbit({ from, target = [0, 0, 0], box, low = 0.35, high = 2.0, side = Infinity }) {
          camera.position.set(...from);
          const controls = new OrbitControls(camera, canvas);
          controls.target.set(...target);
          Object.assign(controls, { enableZoom: false, enablePan: false, minPolarAngle: low, maxPolarAngle: high, minAzimuthAngle: -side, maxAzimuthAngle: side, rotateSpeed: 0.7 });
          canvas.style.touchAction = 'pan-y'; // a finger still scrolls the page over the picture
          canvas.classList.add('turns');
          controls.update();
          controls.addEventListener('change', redraw);
          view.fit = (cam) => {
            const [bw, bh] = typeof box === 'function' ? box() : box;
            const half = Math.tan((cam.fov * Math.PI) / 360);
            const far = Math.max(bh / half, bw / (half * cam.aspect));
            cam.position.sub(controls.target).setLength(far).add(controls.target);
            Object.assign(cam, { near: far / 20, far: far * 5 });
          };
          return controls;
        },
      };
      Object.assign(view, make(kit) || {});
      views.add(view);
      new ResizeObserver(redraw).observe(canvas);
    };
    new IntersectionObserver((entries) => {
      const entry = entries.at(-1); // a quick jump can report leaving and arriving together
      if (entry.isIntersecting && !view) build();
      if (!view) return;
      view.seen = entry.isIntersecting;
      if (view.seen) {
        view.dirty = true;
        wake();
      }
    }, { rootMargin: '400px' }).observe(figure);
  }
  return { mount };
}

/** Moves a number toward a goal, the same way at any frame rate. Returns true while it is still moving. */
export function ease(state, key, goal, dt, rate = 5) {
  const gap = goal - state[key];
  if (Math.abs(gap) < 1e-3 || still) {
    const moved = state[key] !== goal;
    state[key] = goal;
    return moved;
  }
  state[key] += gap * (1 - Math.exp(-rate * dt));
  return true;
}
