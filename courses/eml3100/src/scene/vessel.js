/**
 * One kilogram in a glass cylinder, to scale: the full height is the largest volume on the path. At
 * constant pressure a loaded piston rides on the fluid. In a tank the lid is fixed.
 *
 * It has a small canvas of its own, which moves into the panel's `.vessel` figure when that is there.
 */
import * as THREE from 'three';
import { M } from '@flux/core/scene3d/manim.js';
import { tint } from './surface.js';

const R = 0.8;
const H = 3.2;

export function createVessel() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'One kilogram in its cylinder, to scale');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x303038, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(4, 7, 6);
  scene.add(key);
  const add = (geometry, material) => {
    const o = new THREE.Mesh(geometry, material);
    scene.add(o);
    return o;
  };
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9c3bd, roughness: 0.42, metalness: 0.35 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x4b4a4c, roughness: 0.75, metalness: 0.2 });
  const unit = (r) => new THREE.CylinderGeometry(r, r, 1, 64).translate(0, 0.5, 0);

  add(new THREE.LatheGeometry([[0, -0.2], [1.02, -0.2], [1.06, -0.16], [1.06, -0.08], [1.02, -0.04], [0, -0.04]].map((q) => new THREE.Vector2(...q)), 64), iron);
  const liquid = add(unit(R - 0.02), new THREE.MeshStandardMaterial({ color: M.blue, transparent: true, opacity: 0.78, roughness: 0.25 }));
  const gas = add(unit(R - 0.02), new THREE.MeshStandardMaterial({ color: M.gold, transparent: true, opacity: 0.2, roughness: 0.6, depthWrite: false }));
  const piston = new THREE.Group();
  piston.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [R - 0.03, 0], [R - 0.01, 0.03], [R - 0.01, 0.15], [R - 0.03, 0.18], [0, 0.18]].map((q) => new THREE.Vector2(...q)), 64), steel));
  const load = new THREE.Mesh(unit(0.5), iron);
  load.position.y = 0.18;
  piston.add(load);
  scene.add(piston);
  const lid = add(new THREE.LatheGeometry([[0, 0], [1, 0], [1.03, 0.03], [1.03, 0.13], [1, 0.16], [0, 0.16]].map((q) => new THREE.Vector2(...q)), 64), steel);
  lid.position.y = H;
  // Last, so that everything inside is drawn through it.
  const glass = add(new THREE.CylinderGeometry(R, R, H, 64, 1, true).translate(0, H / 2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  glass.renderOrder = 3;
  gas.renderOrder = 2;
  for (const y of [0, H]) {
    const rim = add(new THREE.TorusGeometry(R, 0.018, 10, 72), new THREE.MeshStandardMaterial({ color: 0xece6e2, transparent: true, opacity: 0.55 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
  }

  let size = '';
  function fit() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const next = `${w} ${h}`;
    if (next === size || !w || !h) return;
    size = next;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const top = H + 1.05;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const d = Math.max((top + 0.55) / 2 / tan, 1.25 / (tan * camera.aspect)) + 1;
    camera.position.set(0, top / 2 + d * 0.2, d);
    camera.lookAt(0, top / 2 - 0.2, 0);
    camera.updateProjectionMatrix();
  }

  return {
    /** `fl` is the fluid, r the state, vMax the volume at the full height, and `sealed` fixes the lid. */
    draw(fl, r, vMax, sealed, vf) {
      const slot = document.querySelector('#lab-controls .vessel');
      if (!slot) return;
      if (canvas.parentElement !== slot) slot.prepend(canvas);
      fit();
      const full = H * Math.min(1, r.v / vMax);
      const two = r.x !== undefined;
      const wet = two ? full * Math.min(1, ((1 - r.x) * vf) / r.v) : 0;
      liquid.visible = two;
      liquid.scale.y = Math.max(0.012, wet); // a film too thin to draw is still there
      gas.position.y = wet;
      gas.scale.y = Math.max(1e-4, full - wet);
      // One phase takes its colour and its thickness from its density.
      const rho = two ? r.x / Math.max(r.v - (1 - r.x) * vf, 1e-9) : 1 / r.v;
      gas.material.color.copy(tint(fl, two ? 1 : null, 1 / rho));
      gas.material.opacity = THREE.MathUtils.clamp(0.1 + 0.22 * Math.log10(1 + rho), 0.1, 0.78);
      piston.visible = !sealed;
      lid.visible = sealed;
      piston.position.y = full;
      load.scale.y = 0.18 + 0.15 * Math.max(0, Math.log10(r.p / 1e4));
      renderer.render(scene, camera);
    },
  };
}
