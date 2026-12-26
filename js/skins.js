// Внешний вид медведя. Только красота: на правила скины не влияют.
import * as THREE from '../vendor/three.module.min.js';
import { mat, ball, box, cyl, makeBear } from './models.js';

const colors = {
  classic:{},
  panda:{ fur:'#fbfbf6', light:'#ffffff', paw:'#22232a', ear:'#22232a', scarf:'#35c46a' },
  polar:{ fur:'#eef4fa', light:'#ffffff', paw:'#c3d2e0', scarf:'#2f8cff' },
  hero:{ fur:'#b06f3c', scarf:null },
  pirate:{ fur:'#9a5a30', scarf:'#e8392f' },
  brother:{ fur:'#66405f', light:'#b58ab0', paw:'#3d2340', scarf:'#3fae5a' }
};

export function makeSkin(id = 'classic') {
  const bear = makeBear(colors[id] || {});
  const { body, head, arms } = bear.userData;
  if (id === 'brother') bear.userData.size = 1.35;   // крупнее обычного медведя
  if (id === 'panda') {
    for (const s of [-1,1]) {
      ball('#22232a', .11,.13,.06, s*.16,.05,.32, head).rotation.z = s*.5;
      ball('#ffffff', .04,.045,.03, s*.15,.06,.38, head);
      ball('#111111', .022,.025,.015, s*.15,.06,.41, head);
    }
    ball('#22232a', .5,.17,.44, 0,1.02,0, body);
    arms.forEach(a => ball('#22232a', .14,.26,.14, 0,-.19,0, a));
  }
  if (id === 'hero') {
    const red = mat('#e8283c', { side:THREE.DoubleSide });
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(.34,.66,1.05,16,1,true, Math.PI*.6, Math.PI*.8), red);
    cape.position.set(0,.68,-.02); cape.castShadow = true; body.add(cape);
    ball('#ffd23f', .13,.13,.04, 0,.9,-.6, body);
    ball('#ffd23f', .1,.1,.04, 0,.95,.45, body);
    const mask = new THREE.Mesh(new THREE.TorusGeometry(.385,.055,8,32), mat('#2455d6'));
    mask.rotation.x = Math.PI/2; mask.position.y = .07; mask.scale.set(1,.96,1); head.add(mask);
    for (const s of [-1,1]) ball('#ffffff', .065,.06,.03, s*.15,.07,.41, head);
    for (const s of [-1,1]) ball('#1c130d', .03,.035,.02, s*.15,.07,.44, head);
  }
  if (id === 'pirate') {
    cyl('#23222b', .5,.5,.06, 0,.34,0, head, 24);
    ball('#23222b', .34,.25,.3, 0,.42,0, head);
    cyl('#e8b83a', .34,.34,.06, 0,.4,0, head, 24);
    for (const z of [-.3,.3]) ball('#ffffff', .07,.07,.03, 0,.49,z*.93, head);
    ball('#111111', .1,.1,.03, -.15,.06,.38, head);
    box('#111111', .62,.04,.04, 0,.14,.33, head).rotation.z = -.22;
    const sword = new THREE.Group(); sword.position.set(0,.85,-.5); sword.rotation.z = .7; body.add(sword);
    box('#d8dde6', .09,.8,.04, 0,.05,0, sword); box('#e8b83a', .3,.07,.08, 0,-.36,0, sword); box('#5b3b2e', .09,.2,.07, 0,-.48,0, sword);
  }
  return bear;
}

// Картинки для гардероба.
const cache = {};
let painter;
export function portrait(id) {
  if (cache[id]) return cache[id];
  if (!painter) {
    const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true, preserveDrawingBuffer:true });
    renderer.setSize(220, 240);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#ffffff', '#8a7a66', 2.2));
    const sun = new THREE.DirectionalLight('#ffffff', 1.4); sun.position.set(2,4,5); scene.add(sun);
    const camera = new THREE.PerspectiveCamera(32, 220/240, .1, 20);
    camera.position.set(0,1.45,4.4); camera.lookAt(0,1.02,0);
    painter = { renderer, scene, camera };
  }
  const bear = makeSkin(id); bear.rotation.y = -.5; painter.scene.add(bear);
  painter.renderer.render(painter.scene, painter.camera);
  painter.scene.remove(bear);
  return cache[id] = painter.renderer.domElement.toDataURL('image/png');
}
