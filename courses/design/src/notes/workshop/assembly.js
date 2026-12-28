import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// One on-demand renderer for the workbook. Keep the camera when a dimension changes.
export function assemblyView() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x152735);
  const camera = new THREE.OrthographicCamera(-70,70,50,-50,1,500);
  camera.up.set(0,0,1);
  camera.position.set(55,-120,82);
  const renderer = new THREE.WebGLRenderer({antialias:true});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label','Drag to rotate the plate, sensor and two pins');
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(700,500,false);
  const controls = new OrbitControls(camera,canvas);
  controls.enablePan = false;
  controls.minZoom = 0.6;
  controls.maxZoom = 6;
  const draw = () => renderer.render(scene,camera);
  const key = new THREE.DirectionalLight(0xfff6e1,2.6);
  key.position.set(20,-30,50);
  scene.add(key,new THREE.HemisphereLight(0xe2f6ff,0xabbace,1.7));
  const group = new THREE.Group();
  scene.add(group);
  const stock = new THREE.MeshStandardMaterial({color:0x75bfd8,roughness:0.55});
  const pin = new THREE.MeshStandardMaterial({color:0xf5b94f});
  const sensor = new THREE.MeshStandardMaterial({color:0x89c99e});
  controls.update();
  controls.addEventListener('change',draw);
  function update(host,{w,h,t,d,p,base},lift) {
    for(const child of group.children) child.geometry.dispose();
    group.clear();
    group.position.z = -lift - t/2;
    const shape = new THREE.Shape();
    shape.moveTo(-w/2,-h/2);
    shape.lineTo(-w/2,h/2);
    shape.lineTo(w/2,h/2);
    shape.lineTo(w/2,-h/2);
    shape.closePath();
    for(const sign of [-1,1]) {
      const hole = new THREE.Path();
      hole.absarc(sign*p/2,0,d/2,0,Math.PI*2,false);
      shape.holes.push(hole);
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.5,t+4,64),pin);
      peg.rotation.x=Math.PI/2;
      peg.position.set(sign*base/2,0,t/2);
      group.add(peg);
    }
    const part = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:48}),stock);
    part.position.z=lift;
    const box = new THREE.Mesh(new THREE.BoxGeometry(24,16,5),sensor);
    box.position.z=t+2.5+2*lift;
    group.add(part,box);
    host.append(canvas);
    draw();
  }
  return {update,reset:()=>controls.reset()};
}
