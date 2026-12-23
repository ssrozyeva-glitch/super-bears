// Внешний вид миров. Только украшения: на правила они не влияют.
import * as THREE from '../vendor/three.module.min.js';
import { mat, ball, box, cyl } from './models.js';

export const themes = {
  town: {
    light:['#ffffff','#6f8a55',2.1], sun:['#fff3d6',1.7], fog:[35,85], fence:'#fbf3df', flower:['#ff7aa8','#ffd23f','#ffffff']
  },
  snow: {
    light:['#eef6ff','#8fa6c4',1.9], sun:['#fff0dc',1.35], fog:[30,82], fence:'#8a6446', flower:['#e8394a','#e8394a','#ffffff'],
    walls:['#a9714a','#b9805a','#99633f'], roofs:['#4a6fa5','#a3404a','#3f7a6e']
  },
  beach: {
    light:['#d9c9ff','#7a5a3a',1.75], sun:['#ffb36b',1.6], fog:[28,78], fence:'#7a5b44', flower:['#c56bff','#5ff0d0','#ff8a3d'],
    walls:['#d8a860','#6fb0a8','#d98a6c'], roofs:['#8c6a36','#6e4f2e','#9a7a3c'], sky:['#3b2a68','#d8708a','#ffb067']
  }
};

function group(parent, x, z, rot=0, s=1) {
  const g = new THREE.Group(); g.position.set(x,0,-z); g.rotation.y = rot; g.scale.setScalar(s); parent.add(g); return g;
}
function cone(color, r, h, y, parent, seg=10, x=0, z=0, m) {
  const o = new THREE.Mesh(new THREE.ConeGeometry(r,h,seg), m || mat(color));
  o.position.set(x,y,z); o.castShadow = true; parent.add(o); return o;
}
const glow = c => mat(c, { emissive:c });

// ---------- Снежная долина ----------
export function pine(x, z, parent, s=1) {
  const g = group(parent, x, z, 0, s);
  cyl('#6b4a30', .18,.25,.8, 0,.4,0, g);
  [[1.15,1.3,1.25],[.9,1.15,2.05],[.62,1,2.8]].forEach(([r,h,y]) => {
    cone('#2f6b5c', r,h,y, g);
    cone('#ffffff', r*.62,h*.55,y+h*.25, g);
  });
}
function snowman(x, z, parent, rot) {
  const g = group(parent, x, z, rot);
  ball('#ffffff', .55,.5,.55, 0,.45,0, g); ball('#ffffff', .4,.38,.4, 0,1.15,0, g); ball('#ffffff', .28,.28,.28, 0,1.7,0, g);
  for (const s of [-1,1]) { ball('#222222', .04,.045,.03, s*.1,1.78,.26, g); cyl('#6b4a30', .025,.025,.65, s*.6,1.25,0, g, 5).rotation.z = s*1.0; }
  cone('#ff8a1f', .07,.3,1.68, g, 8, 0, .38).rotation.x = Math.PI/2;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(.29,.07,8,20), mat('#2f8cff')); scarf.rotation.x = Math.PI/2; scarf.position.y = 1.47; g.add(scarf);
  cyl('#33323a', .2,.2,.3, 0,2.08,0, g); cyl('#33323a', .32,.32,.05, 0,1.93,0, g);
}
function snowScene(world, { trees, houses }) {
  trees.forEach(([x,z]) => pine(x, z, world));
  for (let z = -3; z < 70; z += 4) for (const s of [-1,1]) pine(s*(11.8 + (z%3)*.5), z, world, 1.15 + (z%2)*.2);
  for (let x = -12; x <= 12; x += 3) pine(x, 56 + Math.abs(x%4), world, 1.6);
  // горы на горизонте
  [[-34,70,17,24],[-12,84,20,30],[14,80,18,26],[36,66,16,21],[-38,30,13,17],[40,22,14,19]].forEach(([x,z,r,h]) => {
    cone('#8ba3c2', r,h,h/2-1, world, 7, x, -z).castShadow = false;
    cone('#ffffff', r*.42,h*.42,h*.79-1+.1, world, 7, x, -z).castShadow = false;
  });
  snowman(-3.6, 5.5, world, .5); snowman(3.7, 21, world, -.6); snowman(-3.7, 39, world, .7);
  // сугробы вдоль заборов и снег на крышах
  for (let z = -2; z < 54; z += 3.3) for (const s of [-1,1]) ball('#ffffff', .8+(z%2)*.2,.35,1.3, s*9.9,.05,-z, world);
  houses.forEach(h => {
    const g = group(world, h.x, h.z);
    cone('#ffffff', Math.SQRT1_2,1,4.93, g, 4).geometry.rotateY(Math.PI/4);
    g.children[0].scale.set((h.w+.7)*.5, 1.08, (h.d+.7)*.5);
    for (const s of [-1,1]) ball('#ffffff', .32,.2,.32, s*(h.w/2+.25), 3.32, h.d/2+.2, g);
  });
  // падающий снег
  const n = 700, pos = new Float32Array(n*3);
  for (let i = 0; i < n; i++) pos.set([((i*7.31)%28)-14, (i*3.77)%11, -(((i*11.93)%64)-6)], i*3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
  const flakes = new THREE.Points(geo, new THREE.PointsMaterial({ color:'#ffffff', size:.11, transparent:true, opacity:.9 }));
  flakes.frustumCulled = false; world.add(flakes);
  return (t, dt) => {
    for (let i = 0; i < n; i++) { let y = pos[i*3+1] - dt*(.8 + (i%5)*.15); if (y < 0) y += 11; pos[i*3+1] = y; }
    geo.attributes.position.needsUpdate = true;
  };
}

// ---------- Страшный пляж ----------
export function palm(x, z, parent, s=1, lean=1) {
  const g = group(parent, x, z, 0, s);
  for (let i = 0; i < 5; i++) cyl(i%2 ? '#8a6038' : '#9d7044', .15,.19,.56, lean*i*i*.025, .27+i*.52, 0, g, 8).rotation.z = -lean*i*.06;
  const top = new THREE.Group(); top.position.set(lean*.42, 2.75, 0); g.add(top);
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Group(); leaf.rotation.y = i*Math.PI/3; top.add(leaf);
    ball('#2f7d55', .8,.06,.26, .68,-.14,0, leaf).rotation.z = -.32;
  }
  for (const a of [0,2.1,4.2]) ball('#6b4526', .15,.16,.15, Math.cos(a)*.18,-.2,Math.sin(a)*.18, top);
}
function totem(x, z, parent, rot) {
  const g = group(parent, x, z, rot);
  ['#8a4b32','#a8612f','#7a3f4f'].forEach((c,i) => {
    box(c, .8,.72,.6, 0,.37+i*.74,0, g);
    for (const s of [-1,1]) box('#000', .17,.13,.06, s*.19,.5+i*.74,.31, g, glow(i%2 ? '#5ff0d0' : '#ffe14d'));
    box('#2a1710', .44,.11,.05, 0,.2+i*.74,.31, g);
  });
}
function deadTree(x, z, parent) {
  const g = group(parent, x, z, z);
  cyl('#4d3a44', .1,.28,2.6, 0,1.3,0, g, 7);
  [[-.5,2.1,.9,1.3],[.55,2.5,-.8,1.2],[.25,1.6,-1.2,.8]].forEach(([x2,y,r,len]) => cyl('#4d3a44', .03,.09,len, x2,y,0, g, 6).rotation.z = r);
}
function skyTexture(colors) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d'), gr = x.createLinearGradient(0,0,0,256);
  gr.addColorStop(0, colors[0]); gr.addColorStop(.28, colors[1]); gr.addColorStop(.45, colors[2]);
  x.fillStyle = gr; x.fillRect(0,0,4,256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function beachScene(world, { trees }) {
  trees.forEach(([x,z],i) => palm(x, z, world, 1, x < 0 ? 1 : -1));
  // море по обе стороны
  const sea = [-1,1].map(s => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(60,170), mat('#2d6f9a'));
    m.rotation.x = -Math.PI/2; m.position.set(s*44, .04, -30); world.add(m);
    return Array.from({ length:14 }, (_,i) => box('#cfeef5', .18,.05,3, s*(14.5 + (i%2)*1.1), .08, -(i*5-6), world));
  });
  for (let z = -3; z < 60; z += 7) for (const s of [-1,1]) deadTree(s*11.4, z + (s > 0 ? 3 : 0), world);
  totem(-3.7, 6, world, .5); totem(3.7, 22, world, -.6); totem(-3.6, 40, world, .6);
  // доски на дорожке
  for (let z = -4; z < 54; z += .9) box('#8a6a45', 3.6,.03,.1, 0,.04,-z, world).castShadow = false;
  // затонувший корабль
  const ship = group(world, -19, 30, .7); ship.rotation.z = .25;
  box('#5b3b2e', 3.4,2,8, 0,.7,0, ship); box('#6e4a38', 3,1,2.4, 0,2.2,2.2, ship);
  cyl('#4a3028', .14,.18,6, 0,4.4,-.6, ship); box('#cfc3b0', 2.6,1.8,.07, 0,5,-.6, ship);
  // луна
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4,24,16), new THREE.MeshBasicMaterial({ color:'#fff3c4', fog:false }));
  moon.position.set(-16, 11, -105); world.add(moon);
  // крабы и светлячки
  for (const [x,z] of [[-2.9,13],[2.9,35],[-6,45],[6.5,21]]) {
    const g = group(world, x, z, x);
    ball('#e2503c', .24,.13,.18, 0,.15,0, g);
    for (const s of [-1,1]) { ball('#e2503c', .1,.1,.07, s*.3,.2,.14, g); ball('#111111', .035,.035,.035, s*.08,.31,.1, g); }
  }
  const flies = Array.from({ length:28 }, (_,i) => ball('#000', .045,.045,.045, ((i*5.3)%17)-8.5, 1, -((i*7.9)%48), world, glow('#d8ff6a')));
  flies.forEach(f => f.castShadow = false);
  return t => {
    flies.forEach((f,i) => { f.position.y = 1.1 + Math.sin(t*1.3+i)*.6; f.visible = Math.sin(t*2+i*2.3) > -.5; });
    sea.forEach(w => w.forEach((b,i) => b.position.x += Math.sin(t*1.5+i)*.006));
  };
}

export const decorate = { snow:snowScene, beach:beachScene };
export { skyTexture };
