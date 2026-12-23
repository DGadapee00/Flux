import { FLANGE as F, flangeNumbers, jointAt, partingPsi } from '@flux/subjects/design/flange.js';
import { matte, metal } from './metal.js';
import { buildJoint, LINE, looseFlange } from './joint.js';
import { buildRocket, JOINT, TALL } from './rocket.js';
import { buildShop } from './lathe.js';
import { chartX, testAt } from '../run.js';
import { ease, still } from './stage.js';
import { mesh, rod } from './solids.js';

/** What each 3D picture shows and what its controls do. Each function fills one figure. */
const n = flangeNumbers();
const whole = (x) => Math.round(x).toLocaleString('en-US');
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const pressed = (b) => b.getAttribute('aria-pressed') === 'true';

/** A pointer: a shaft and a head, its tail at the origin, reaching along +y. `long` sets its length. */
function arrow(THREE, color, r = 0.045) {
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 16).translate(0, 0.5, 0), m);
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, r * 6, 20).translate(0, -r * 3, 0), m);
  g.add(shaft, head);
  g.long = (l) => { const k = Math.min(1, l / (r * 9)); g.visible = l > 0.02; head.scale.setScalar(k); shaft.scale.set(k, Math.max(0.001, l - r * 6 * k), k); head.position.y = l; };
  return g;
}

/** Liquid oxygen in the cut-open line: pale blue, with streaks that move at the flow. */
function oxygen({ THREE, scene }, y0, y1) {
  const r = F.bore / 2 - 0.006;
  const body = mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 64, 1, false, Math.PI / 2, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
  body.position.y = (y0 + y1) / 2;
  body.castShadow = false;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, y1 - y0), new THREE.MeshBasicMaterial({ color: 0x8fd0ea, transparent: true, opacity: 0.35, depthWrite: false }));
  face.position.set(0, (y0 + y1) / 2, 0.002);
  const streak = new THREE.PlaneGeometry(0.014, 0.34);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
  const lines = Array.from({ length: 34 }, (_, i) => {
    const m = new THREE.Mesh(streak, white);
    m.position.set(((((i * 0.618) % 1) * 2 - 1) * 0.92) * r, y0 + ((i * 0.377) % 1) * (y1 - y0), 0.01);
    return m;
  });
  scene.add(body, face, ...lines);
  return (dt) => {
    for (const m of lines) {
      const v = 3.1 * (1 - (m.position.x / r) ** 6); // slower beside the wall
      m.position.y -= v * dt;
      if (m.position.y < y0 + 0.17) m.position.y = y1 - 0.17;
    }
  };
}

export const SCENES = {
  /** The joint, whole. It opens apart and comes together once. */
  hero(kit) {
    const j = buildJoint();
    kit.scene.add(j.root);
    kit.sun({ power: 1.3 });
    const slide = kit.find('input');
    const cut = kit.find('button');
    const now = { apart: still ? 0 : 1 };
    let playing = !still;
    let wait = 0.7;
    slide.value = String(now.apart);
    j.apart(now.apart);
    slide.addEventListener('input', () => { playing = false; now.apart = Number(slide.value); j.apart(now.apart); kit.redraw(); });
    cut.addEventListener('click', () => { cut.setAttribute('aria-pressed', String(!pressed(cut))); j.open(pressed(cut)); kit.redraw(); });
    const show = () => clamp01(3 * now.apart - 0.6);
    const side = F.od / 2;
    kit.tag('Bolts', () => [side - 0.3, 2.9 + 0.2 * now.apart, 0, 58], { cls: 'gold', show });
    kit.tag('Our flange', () => [side, 1.25 * now.apart, 0, 62], { cls: 'blue', show });
    kit.tag('Seal', () => [1.1, 0.1 * now.apart, 0, 70], { cls: 'green', show });
    kit.tag('Engine’s flange', () => [side, -1.15 * now.apart, 0, 74], { show });
    kit.orbit({ from: [6.2, 5.4, 10], target: [0, 0.75, 0], box: () => [2.7 + 0.5 * now.apart, 2.55 + 1.05 * now.apart] });
    return {
      frame(dt) {
        if (!playing) return false;
        if ((wait -= dt) > 0) return true;
        now.apart = Math.max(0, now.apart - dt / 1.9);
        slide.value = String(now.apart);
        j.apart(now.apart ** 2 * (3 - 2 * now.apart));
        playing = now.apart > 0;
        return true;
      },
    };
  },

  /** Step 1. The joint at work: cold, full, and under pressure. */
  service(kit) {
    const j = buildJoint();
    j.open(true);
    j.frost(0.62);
    kit.scene.add(j.root);
    kit.sun({ power: 1.1 });
    const flow = oxygen(kit, -1.7, F.length + LINE);
    kit.tag(`<b>${F.flow} kg/s</b> of liquid oxygen<small>S2-014</small>`, () => [0.3, 2.7, 0], { cls: 'blue', line: true, spot: (w) => (w < 560 ? [0.82, 0.12] : [0.79, 0.16]) });
    kit.tag(`<b>${F.maximum} psi</b> at most, at <b>−297 °F</b><small>FD-031</small>`, () => [-0.81, 1.75, 0], { cls: 'blue', line: true, spot: (w) => (w < 560 ? [0.18, 0.14] : [0.19, 0.3]) });
    kit.tag('<b>1 × 10⁻⁴ cm³</b> a second is all it may leak<small>FD-033</small>', () => [1.0, 0.05, 0], { cls: 'green', line: true, spot: (w) => (w < 560 ? [0.76, 0.93] : [0.86, 0.87]) });
    kit.orbit({ from: [1.6, 3.4, 10], target: [0, 0.85, 0], box: () => [3.9, 2.45], side: 1 });
    return { frame(dt) { if (still) return false; flow(dt); return true; } };
  },

  /** Step 2. From the whole rocket to the joint, on one slider. */
  place(kit) {
    const { THREE, camera, scene } = kit;
    const { root, joint } = buildRocket();
    scene.add(root);
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(-6, 24, 12);
    scene.add(sun);
    const slide = kit.find('input');
    const near = JOINT.clone();
    const mid = new THREE.Vector3(0, TALL / 2, 0);
    const state = { t: 0, goal: 0 };
    slide.addEventListener('input', () => { state.goal = Number(slide.value); kit.redraw(); });
    for (const b of kit.figure.querySelectorAll('[data-zoom]')) b.addEventListener('click', () => { state.goal = Number(b.dataset.zoom); slide.value = b.dataset.zoom; kit.redraw(); });
    const band = (a, b) => () => clamp01((state.t - a) * 9 + 1) * clamp01((b - state.t) * 9 + 1);
    const wide = band(0, 0.09);
    const stage2 = band(0.24, 0.33);
    const close = band(0.93, 1.1);
    const edge = 0.62;
    kit.tag('Payload, 300 kg', () => [0.3, 16.1, 0, 96], { line: true, show: wide });
    kit.tag('Second stage', () => [edge, 13.4, 0, 88], { line: true, show: wide });
    kit.tag('First stage', () => [edge, 5.5, 0, 84], { line: true, show: wide });
    kit.tag('<b>Our joint</b>', () => [JOINT.x, JOINT.y, JOINT.z, 92], { cls: 'blue', line: true, show: band(0, 0.62) });
    kit.tag(`${TALL} m tall`, () => [-edge, 9, 0, -64], { show: wide });
    kit.tag('Helium', () => [-0.2, 14.98, 0.1, -118], { line: true, show: stage2 });
    kit.tag('Oxygen tank', () => [-0.4, 14.0, 0.3, -96], { line: true, cls: 'blue', show: stage2 });
    kit.tag('Methane tank', () => [-0.35, 12.5, 0.2, -104], { line: true, show: stage2 });
    kit.tag('Engine', () => [-0.12, 10.7, 0.1, -110], { line: true, show: stage2 });
    kit.tag('Oxygen line', () => [0.3, 12.5, 0.52, 116], { line: true, show: stage2 });
    kit.tag('<b>Feed team</b> owns this side', () => [JOINT.x + 0.02, JOINT.y + 0.055, JOINT.z, 150, -30], { cls: 'blue', line: true, show: close });
    kit.tag('<b>Engine team</b> owns this side', () => [JOINT.x + 0.045, JOINT.y - 0.008, JOINT.z, 130, 64], { line: true, show: close });
    kit.tag('<b>ICD-007</b> is the face between', () => [JOINT.x - 0.05, JOINT.y, JOINT.z, -118, 0], { cls: 'gold', line: true, show: close });
    joint.open(false);
    return {
      frame: (dt) => ease(state, 't', state.goal, dt, 3.2),
      fit(cam) {
        const t = state.t;
        const s = t * t * (3 - 2 * t);
        const half = Math.tan((cam.fov * Math.PI) / 360);
        const [a, b] = [9.5 / half, Math.max(0.105 / half, 0.1 / (half * cam.aspect))];
        const far = a * (b / a) ** t;
        // The aim moves in step with the distance, so that the joint stays in the picture all the way.
        const lead = (far - b) / (a - b);
        const aim = near.clone().lerp(mid, lead);
        aim.y += 2 * Math.exp(-(((t - 0.27) / 0.12) ** 2)); // looks at the whole second stage on the way
        const dir = new THREE.Vector3(0.1 + 0.34 * s, 0.05 + 0.32 * s, 1).normalize();
        camera.position.copy(aim).addScaledVector(dir, far);
        camera.lookAt(aim);
        Object.assign(cam, { near: far / 30, far: far * 4 + 4 });
      },
    };
  },

  /** Step 4. The same part in three metals. */
  metals(kit) {
    const { THREE, scene } = kit;
    const floor = -0.02;
    kit.sun({ at: [-3, 8, 5], reach: 8, floor });
    const three = [
      ['steel', { color: 0xced2d6, rough: 0.3 }, -4.6],
      ['aluminium', { color: 0xe6e8ea, rough: 0.42, rings: 0.8 }, 0],
      ['titanium', { color: 0xa49d95, rough: 0.4 }, 4.6],
    ].map(([id, look, x]) => {
      const one = new THREE.Group();
      const f = looseFlange(metal({ holes: true, ...look }), { words: false });
      one.add(f);
      one.position.x = x;
      scene.add(one);
      return { id, one };
    });
    let narrow = false;
    kit.orbit({ from: [0, 6, 9], target: [0, 0.35, 0], box: () => [narrow ? 6.1 : 7.1, 2], low: 0.5, high: 1.4, side: 0.5 });
    const words = [['316L steel', n.mass.lb], ['Aluminium', n.mass.aluminium], ['Titanium', n.mass.titanium]];
    three.forEach(({ one }, i) => kit.tag(`<b>${words[i][0]}</b><br>${words[i][1].toFixed(2)} lb`, (w) => [one.position.x, 0, 1.9, 0, w < 560 ? 26 : 34]));
    return { frame() { const s = kit.figure.clientWidth < 560; if (s === narrow) return false; narrow = s; three.forEach(({ one }, i) => { one.position.x = (i - 1) * (s ? 3.6 : 4.6); one.scale.setScalar(s ? 0.82 : 1); }); return true; } };
  },

  /** Step 5. Turn the pressure up until the plates let go. */
  size(kit) {
    const { THREE, scene } = kit;
    const j = buildJoint();
    j.open(true);
    scene.add(j.root);
    kit.sun({ power: 1.2 });
    const slide = kit.find('input');
    const say = kit.find('output');
    const parts = partingPsi();
    const T = F.thickness;
    const LBF = 0.0007; // inches of arrow for each pound, the same for both forces
    const push = [];
    // The pressure's push on each plate, inside the seal.
    for (const s of [1, -1]) for (const x of [-1.07, 1.07]) {
      const a = arrow(THREE, 0x2f9cbd, 0.05);
      a.position.set(x, 0, 0.12);
      if (s < 0) a.rotation.z = Math.PI;
      scene.add(a);
      push.push(a);
    }
    const grip = [];
    for (const x of [-1.5, 1.5]) for (const s of [1, -1]) {
      const a = arrow(THREE, 0x4f9a35, 0.045);
      a.position.set(x + Math.sign(x) * 0.36, 0, 0.12);
      if (s > 0) a.rotation.z = Math.PI;
      scene.add(a);
      grip.push([a, s]);
    }
    const set = () => {
      const psi = Number(slide.value);
      const at = jointAt(psi);
      const gap = at.gap * 400;
      j.flange.position.y = gap;
      j.bolts.position.y = gap;
      j.seal.position.y = gap / 2;
      push.forEach((a, i) => { a.long(at.each * LBF); a.position.y = i < 2 ? T + 0.02 + gap : -F.matePlate - 0.02; });
      for (const [a, s] of grip) { const l = at.clamp * LBF; a.long(l); a.position.y = s > 0 ? T + 0.12 + l + gap : -F.matePlate - 0.12 - l; }
      const room = !psi ? 'empty' : psi <= F.operating ? 'in flight' : psi <= F.maximum ? 'the most it sees in use' : psi <= n.proof.psi ? 'up to the proof test' : at.open ? 'parted, and leaking' : 'far past the test';
      say.innerHTML = `<div><dt>Pressure</dt><dd>${whole(psi)} <small>psi, ${room}</small></dd></div><div class="blue"><dt>Pull on each bolt’s share</dt><dd>${whole(at.each)} <small>lbf</small></dd></div><div class="${at.open ? 'bad' : 'green'}"><dt>Clamp left on the plates</dt><dd>${at.open ? 'None' : `${whole(at.clamp)} <small>lbf a bolt</small>`}</dd></div>`;
      kit.redraw();
    };
    slide.addEventListener('input', set);
    kit.tag('Pressure pulls it apart', () => [-1.07, 0.68, 0.1], { cls: 'blue', line: true, spot: (w) => (w < 560 ? [0.17, 0.14] : [0.17, 0.24]) });
    kit.tag('Bolts press it shut', () => [1.86, 0.75, 0.1], { cls: 'green', line: true, spot: (w) => (w < 560 ? [0.83, 0.2] : [0.85, 0.3]) });
    kit.tag('The gap is drawn 400 times too wide', () => [0, 0, 0], { cls: 'bad', spot: () => [0.2, 0.92], show: () => (Number(slide.value) > parts ? 1 : 0) });
    kit.orbit({ from: [1.2, 2.2, 10], target: [0, 0.35, 0], box: () => [3.3, 2.7], side: 0.9 });
    set();
    return {};
  },

  /** Step 8. The bar becomes the part, one operation at a time. The traveler beside it is the control. */
  shop(kit) {
    const shop = buildShop();
    kit.scene.add(shop.root);
    kit.sun({ at: [-3, 9, 7], reach: 6, power: 1.6 });
    const state = { op: 'hub', p: still ? 0.55 : 0, spin: 0 };
    const time = { bar: 0.01, hub: 7, face: 5, drill: 6, mark: 1.2, probe: 5, bath: 0.01, bag: 0.01 };
    const buttons = [...document.querySelectorAll('[data-op]')];
    const say = kit.find('output');
    const look = { bar: [2.7, 2.3], hub: [3.9, 3.1], face: [3.9, 3.1], drill: [3.0, 3.0], mark: [2.5, 2.1], probe: [2.8, 2.7], bath: [3.3, 2.7], bag: [3.4, 2.7] };
    const box = { w: 4, h: 3.1 };
    const choose = (op) => {
      Object.assign(state, { op, p: still ? (op === 'hub' ? 0.55 : op === 'drill' ? 0.55 : 1) : 0 });
      for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.op === op));
      say.textContent = buttons.find((b) => b.dataset.op === op).dataset.say;
      kit.redraw();
    };
    for (const b of buttons) b.addEventListener('click', () => choose(b.dataset.op));
    kit.orbit({ from: [5.2, 4.2, 8], target: [-0.35, 0.35, 0], box: () => [box.w, box.h] });
    choose('hub');
    return {
      frame(dt) {
        const [w, h] = look[state.op];
        const a = ease(box, 'w', w, dt, 4);
        const b = ease(box, 'h', h, dt, 4);
        const running = state.p < 1 && !still;
        state.p = still ? state.p : Math.min(1, state.p + dt / time[state.op]);
        if (running) state.spin += dt * 9;
        shop.set(state.op, state.p, state.spin);
        return running || a || b;
      },
    };
  },

  /** Step 10. The joint on the test stand, cold and closed off, with the chart below as its control. */
  test(kit) {
    const { THREE, scene } = kit;
    const j = buildJoint();
    scene.add(j.root);
    const floor = -2.6;
    kit.sun({ at: [-4, 9, 6], reach: 7, floor });
    const blue = matte(0x2d5f8a, 0.5);
    const steel = metal({ color: 0xb4b9bf, rough: 0.4, rings: 0.3 });
    // A cap welded on the line, the fill tube, and the stand that holds the engine's side.
    const top = F.length + LINE;
    scene.add(rod(F.hub / 2, top, top + 0.22, steel, { c: 0.05 }), rod(0.19, top + 0.22, top + 0.5, steel));
    const tube = new THREE.CatmullRomCurve3([[0, top + 0.4, 0], [0, top + 0.95, 0], [-0.5, top + 1.25, 0], [-2.6, top + 1.25, 0], [-3.1, top + 0.8, 0], [-3.1, 0.6, 0], [-3.1, floor, 0]].map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.12);
    scene.add(mesh(new THREE.TubeGeometry(tube, 160, 0.07, 14), steel));
    const plate = mesh(new THREE.BoxGeometry(5.6, 0.22, 3.6), blue);
    plate.position.y = -1.82;
    scene.add(plate);
    for (const [x, z] of [[-2.5, -1.5], [2.5, -1.5], [-2.5, 1.5], [2.5, 1.5]]) { const leg = mesh(new THREE.BoxGeometry(0.24, 0.7, 0.24), blue); leg.position.set(x, -2.25, z); scene.add(leg); }
    // The gauge.
    const gauge = new THREE.Group();
    const face = Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
    const pen = face.getContext('2d');
    const map = new THREE.CanvasTexture(face);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const dial = (psi) => {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.fillStyle = '#fbfaf6'; pen.fillRect(0, 0, 512, 512); pen.translate(256, 256);
      const at = (p) => (-225 + (p / 1000) * 270) * (Math.PI / 180);
      pen.strokeStyle = pen.fillStyle = '#1d1c1a'; pen.textAlign = 'center';
      for (let p = 0; p <= 1000; p += 50) { const a = at(p); const l = p % 250 ? 20 : 38; pen.lineWidth = p % 250 ? 4 : 8; pen.beginPath(); pen.moveTo(210 * Math.cos(a), 210 * Math.sin(a)); pen.lineTo((210 - l) * Math.cos(a), (210 - l) * Math.sin(a)); pen.stroke(); if (!(p % 250)) { pen.font = '600 46px Arial'; pen.fillText(p, 132 * Math.cos(a), 132 * Math.sin(a) + 16); } }
      pen.font = '500 40px Arial'; pen.fillText('psi', 0, 100);
      const a = at(psi); pen.strokeStyle = '#b3261e'; pen.lineWidth = 11; pen.beginPath(); pen.moveTo(-40 * Math.cos(a), -40 * Math.sin(a)); pen.lineTo(180 * Math.cos(a), 180 * Math.sin(a)); pen.stroke();
      pen.beginPath(); pen.arc(0, 0, 20, 0, 7); pen.fill(); map.needsUpdate = true;
    };
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.78, 64), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    glass.position.z = 0.24;
    const rim = rod(0.88, -0.22, 0.22, metal({ color: 0x33373d, rough: 0.35, rings: 0 }), { c: 0.05 });
    rim.rotation.x = Math.PI / 2;
    gauge.add(rim, glass);
    const stem = rod(0.09, -3.4, -0.8, steel);
    gauge.add(stem);
    gauge.position.set(2.85, 1.75, 0.4);
    scene.add(gauge);
    const slide = kit.find('input');
    const say = kit.find('output');
    const play = kit.find('button');
    const mark = document.querySelector('#now');
    let going = false;
    const set = () => {
      const at = testAt(Number(slide.value));
      j.frost(at.cold);
      dial(at.psi);
      say.innerHTML = `<b>${at.name}</b> ${at.what}`;
      mark?.setAttribute('transform', `translate(${chartX(Number(slide.value))} 0)`);
      kit.redraw();
    };
    slide.addEventListener('input', () => { going = false; play.textContent = 'Run the test'; set(); });
    play.addEventListener('click', () => { going = !going; if (going && Number(slide.value) >= 1) slide.value = '0'; play.textContent = going ? 'Pause' : 'Run the test'; kit.redraw(); });
    kit.orbit({ from: [2.4, 3, 10], target: [0, 1.45, 0], box: () => [4.35, 3.95], side: 0.8, high: 1.5 });
    set();
    return { frame(dt) { if (!going) return false; slide.value = String(Math.min(1, Number(slide.value) + dt / 14)); if (Number(slide.value) >= 1) { going = false; play.textContent = 'Run the test'; } set(); return going; } };
  },
};
