import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FLANGE as F } from '@flux/subjects/design/flange.js';

/**
 * The bolted joint in 3D, built from the drawing's dimensions. One unit is one inch and the line runs
 * along x. Every round part is made twice: whole, and as the far half that is left when it is cut open.
 */
const HOLES = Array.from({ length: F.bolts }, (_, k) => Math.PI / 2 + (k * 2 * Math.PI) / F.bolts);

/** Half a ring, from its outer edge to its bore, with the bolt holes that fall in it. */
function halfRing(ro, ri, holes = false) {
  const s = new THREE.Shape();
  const bc = F.boltCircle / 2;
  const h = F.hole / 2;
  s.moveTo(0, ro);
  s.absarc(0, 0, ro, Math.PI / 2, -Math.PI / 2, true);
  if (holes) {
    s.lineTo(0, -bc - h);
    s.absarc(0, -bc, h, -Math.PI / 2, Math.PI / 2, false);
  }
  s.lineTo(0, -ri);
  s.absarc(0, 0, ri, -Math.PI / 2, Math.PI / 2, false);
  if (holes) {
    s.lineTo(0, bc - h);
    s.absarc(0, bc, h, -Math.PI / 2, Math.PI / 2, false);
    for (const a of HOLES) {
      if (Math.cos(a) < 0.1) continue;
      const hole = new THREE.Path();
      hole.absarc(bc * Math.cos(a), bc * Math.sin(a), h, 0, 2 * Math.PI, true);
      s.holes.push(hole);
    }
  }
  s.closePath();
  return s;
}

/** The same ring, whole. */
function fullRing(ro, ri, holes = false) {
  const s = new THREE.Shape();
  s.absarc(0, 0, ro, 0, 2 * Math.PI, false);
  const at = holes ? HOLES.map((a) => [(F.boltCircle / 2) * Math.cos(a), (F.boltCircle / 2) * Math.sin(a), F.hole / 2]) : [];
  for (const [x, y, r] of [[0, 0, ri], ...at]) {
    const hole = new THREE.Path();
    hole.absarc(x, y, r, 0, 2 * Math.PI, true);
    s.holes.push(hole);
  }
  return s;
}

/** A solid from rings [outer, inner, from, to, holes?] along x: `whole`, and `cut` with its flat faces coloured. */
function solid(rings, material, face) {
  const group = new THREE.Group();
  const whole = new THREE.Group();
  const cut = new THREE.Group();
  for (const [ro, ri, from, to, holes] of rings) {
    for (const [shape, parent] of [[fullRing, whole], [halfRing, cut]]) {
      const geometry = new THREE.ExtrudeGeometry(shape(ro, ri, holes), { depth: to - from, bevelEnabled: false, curveSegments: 72 });
      // Extruded along z: turn it so that z runs along x and the half ring's flat side faces the reader.
      geometry.rotateY(Math.PI / 2);
      geometry.translate(from, 0, 0);
      parent.add(new THREE.Mesh(geometry, material));
    }
    const spans = holes ? [[ri, F.boltCircle / 2 - F.hole / 2], [F.boltCircle / 2 + F.hole / 2, ro]] : [[ri, ro]];
    for (const [a, b] of spans) for (const g of [1, -1]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(to - from, b - a), face);
      plate.position.set((from + to) / 2, (g * (a + b)) / 2, 0.003);
      cut.add(plate);
    }
  }
  group.add(whole, cut);
  return { group, whole, cut };
}

export function mountJoint(host) {
  const canvas = host.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 6, 7);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  const metal = (color, roughness) => new THREE.MeshStandardMaterial({ color, metalness: 0.92, roughness });
  const flat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const steel = metal(0xc9ced4, 0.34);
  const mate = metal(0x7d8792, 0.42);
  const bolts = metal(0xc79a4a, 0.36);
  const seal = new THREE.MeshStandardMaterial({ color: 0x83c167, roughness: 0.6 });
  const [g, tube] = [F.groove, 0.9];
  const lap = 0.02; // the rings beside the groove reach into the body, so no line shows between them

  // x = 0 is the sealing face. Our flange lies to the left of it and the engine's to the right.
  const flange = solid([
    [g.id / 2, F.bore / 2, -g.depth - lap, 0], [F.od / 2, g.od / 2, -g.depth - lap, 0, true],
    [F.od / 2, F.bore / 2, -F.thickness, -g.depth, true], [F.hub / 2, F.bore / 2, -F.length - tube, -F.thickness],
  ], steel, flat(0x58c4dd));
  const engine = solid([[F.od / 2, F.bore / 2, 0, F.matePlate, true], [F.hub / 2, F.bore / 2, F.matePlate, F.matePlate + 0.5 + tube]], mate, flat(0x59636e));
  const ring = solid([[g.od / 2 - 0.02, g.id / 2 + 0.02, -g.depth, 0]], seal, flat(0x83c167));

  const heads = new THREE.Group();
  const nuts = new THREE.Group();
  const frontBolts = [];
  const cyl = (r, l, sides) => new THREE.CylinderGeometry(r, r, l, sides).rotateZ(Math.PI / 2);
  for (const a of HOLES) {
    const put = (group, geometry, x) => {
      const m = new THREE.Mesh(geometry, bolts);
      m.position.set(x, (F.boltCircle / 2) * Math.sin(a), (F.boltCircle / 2) * Math.cos(a));
      group.add(m);
      if (Math.cos(a) > 0.1) frontBolts.push(m);
    };
    const r = F.bolt.d / 2;
    put(heads, cyl(r, 1.42, 24), 0.1);
    put(heads, cyl(0.24, 0.05, 32), -F.thickness - 0.025);
    put(heads, cyl(0.25, 0.17, 6), -F.thickness - 0.135);
    put(nuts, cyl(0.24, 0.05, 32), F.matePlate + 0.025);
    put(nuts, cyl(0.25, 0.2, 6), F.matePlate + 0.15);
  }
  scene.add(flange.group, engine.group, ring.group, heads, nuts);

  const labels = [
    ['Our flange', () => [flange.group.position.x - 0.45, F.od / 2 + 0.32, 0], 'blue'],
    ['Seal', () => [ring.group.position.x + 0.15, F.od / 2 + 0.32, 0], 'green'],
    ['Engine’s flange', () => [engine.group.position.x + 0.7, -F.od / 2 - 0.5, 0], ''],
    ['Bolts', () => [heads.position.x - 0.7, -F.boltCircle / 2 - 0.45, 0], 'gold'],
  ].map(([name, at, cls]) => {
    const el = Object.assign(document.createElement('span'), { textContent: name, className: cls });
    host.querySelector('.tags').append(el);
    return { el, at };
  });

  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, minPolarAngle: 0.5, maxPolarAngle: 2.2 });
  canvas.style.touchAction = 'pan-y'; // a finger still scrolls the page over the picture

  const apart = host.querySelector('#apart');
  const cutButton = host.querySelector('#cut');
  const at = new THREE.Vector3();
  let queued = false;

  function draw() {
    queued = false;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const e = Number(apart.value);
    const open = cutButton.getAttribute('aria-pressed') === 'true';
    flange.group.position.x = -1.15 * e;
    engine.group.position.x = 1.15 * e;
    heads.position.x = -2.5 * e;
    nuts.position.x = 2.1 * e;
    for (const part of [flange, engine, ring]) {
      part.whole.visible = !open;
      part.cut.visible = open;
    }
    for (const m of frontBolts) m.visible = !open;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Far enough back for the joint's width when it is apart, and its height always.
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const reach = Math.max(2.75 / half, (3 + 1.7 * e) / (half * camera.aspect));
    camera.position.setLength(reach);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    for (const { el, at: where } of labels) {
      at.set(...where()).project(camera);
      el.style.transform = `translate(${((at.x + 1) / 2) * w}px, ${((1 - at.y) / 2) * h}px) translate(-50%, -50%)`;
      el.style.opacity = Math.max(0, Math.min(1, 3 * e - 1));
    }
  }
  const redraw = () => {
    if (!queued) queued = !!requestAnimationFrame(draw);
  };

  camera.position.set(-5.2, 3.2, 8.6);
  controls.update();
  controls.addEventListener('change', redraw);
  new ResizeObserver(redraw).observe(canvas);
  cutButton.addEventListener('click', () => {
    cutButton.setAttribute('aria-pressed', String(cutButton.getAttribute('aria-pressed') !== 'true'));
    redraw();
  });

  // It opens apart and comes together once, unless motion is turned down or the reader takes over.
  let start = null;
  let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  apart.addEventListener('input', () => {
    playing = false;
    redraw();
  });
  function join(now) {
    if (!playing) return;
    start ??= now;
    const t = Math.min(1, Math.max(0, now - start - 700) / 1800);
    apart.value = String(1 - t * t * (3 - 2 * t));
    draw();
    if (t < 1) requestAnimationFrame(join);
  }
  if (playing) {
    apart.value = '1';
    requestAnimationFrame(join);
  }
  redraw();
}
