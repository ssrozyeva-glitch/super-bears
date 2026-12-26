// Трёхмерные персонажи и предметы.
import * as THREE from '../vendor/three.module.min.js';

const cache = new Map();
export function mat(color, extra) {
  if (extra) return new THREE.MeshLambertMaterial({ color, ...extra });
  if (!cache.has(color)) cache.set(color, new THREE.MeshLambertMaterial({ color }));
  return cache.get(color);
}
const sphereGeo = new THREE.SphereGeometry(1, 24, 18);
const boxGeo = new THREE.BoxGeometry(1,1,1);
export function ball(color, sx, sy, sz, x=0, y=0, z=0, parent, m) {
  const o = new THREE.Mesh(sphereGeo, m || mat(color));
  o.scale.set(sx, sy, sz); o.position.set(x,y,z); o.castShadow = true;
  parent?.add(o); return o;
}
export function box(color, w, h, d, x=0, y=0, z=0, parent, m) {
  const o = new THREE.Mesh(boxGeo, m || mat(color));
  o.scale.set(w,h,d); o.position.set(x,y,z); o.castShadow = true; o.receiveShadow = true;
  parent?.add(o); return o;
}
export function cyl(color, r1, r2, h, x=0, y=0, z=0, parent, seg=12) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg), mat(color));
  o.position.set(x,y,z); o.castShadow = true; parent?.add(o); return o;
}

// Медведь смотрит в сторону +Z. Рост около 1.7 м.
export function makeBear({ fur='#b06f3c', light='#f0cf9f', paw='#7c4a28', scarf='#e8392f', eye='#1c130d', ear=fur } = {}) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  ball(fur, .48,.56,.42, 0,.78,0, body);
  ball(light, .32,.38,.18, 0,.75,.29, body);
  const head = new THREE.Group(); head.position.set(0,1.45,.04); body.add(head);
  ball(fur, .42,.39,.38, 0,0,0, head);
  ball(light, .2,.15,.17, 0,-.1,.31, head);
  ball(paw, .08,.06,.05, 0,-.05,.47, head);
  for (const s of [-1,1]) {
    ball(ear, .17,.17,.09, s*.3,.32,-.02, head);
    ball(light, .09,.09,.05, s*.3,.32,.05, head);
    ball(eye, .055,.065,.04, s*.15,.06,.35, head);
  }
  if (scarf) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.31,.085,10,24), mat(scarf));
    ring.rotation.x = Math.PI/2; ring.position.set(0,1.17,.02); body.add(ring);
    const tail = box(scarf, .17,.4,.06, .12,.98,-.42, body); tail.rotation.set(.25,0,.2);
  }
  ball(light, .13,.13,.11, 0,.55,-.42, body);
  const limb = (x,y,len,r) => {
    const g = new THREE.Group(); g.position.set(x,y,0); body.add(g);
    ball(fur, r,len,r, 0,-len*.75,0, g);
    ball(paw, r*1.05,r*.65,r*1.3, 0,-len*1.55,.05, g);
    return g;
  };
  const legs = [limb(-.23,.52,.26,.17), limb(.23,.52,.26,.17)];
  const arms = [limb(-.5,1.08,.25,.13), limb(.5,1.08,.25,.13)];
  arms[0].rotation.z = -.22; arms[1].rotation.z = .22;
  root.userData = { body, head, legs, arms };
  return root;
}

export function walk(bear, t, moving, speed=10) {
  const { body, legs, arms, head } = bear.userData;
  const a = moving ? Math.sin(t*speed) : 0;
  legs[0].rotation.x = a*.75; legs[1].rotation.x = -a*.75;
  arms[0].rotation.x = -a*.6; arms[1].rotation.x = a*.6;
  body.position.y = moving ? Math.abs(Math.cos(t*speed))*.09 : Math.sin(t*2)*.015;
  body.rotation.z = a*.06;
  head.rotation.y = moving ? 0 : Math.sin(t*.8)*.18;
}

// Вылеченный брат: снова обычный бурый медведь.
export function makeHealed() {
  const b = makeBear({ fur:'#8a5a34', light:'#e6c394', paw:'#5c381f', scarf:'#3fae5a' });
  b.scale.setScalar(1.95);
  return b;
}

// Лепесток цветка клус.
export function makePetal() {
  const g = new THREE.Group(), pink = mat('#ff6fd0', { emissive:'#a0247a' });
  ball(0, .24,.07,.42, 0,0,0, g, pink);
  ball('#fff3a0', .09,.09,.09, 0,0,-.38, g);
  return g;
}

export function makeBrother() {
  const b = makeBear({ fur:'#66405f', light:'#b58ab0', paw:'#3d2340', scarf:null, eye:'#f6ff5a' });
  const { body, head, arms } = b.userData;
  const goo = mat('#c23cff', { emissive:'#5d0f8a' });
  [[-.28,1.02,-.32,.2],[.3,.72,-.34,.16],[.05,.5,-.4,.12],[.38,1.05,.2,.13],[-.4,.65,.22,.11],[0,1.17,-.36,.14]]
    .forEach(([x,y,z,r]) => ball(0, r,r,r*.7, x,y,z, body, goo));
  ball(0, .17,.12,.12, -.2,.25,-.25, head, goo);
  arms.forEach(a => ball(0, .12,.14,.12, 0,-.2,-.07, a, goo));
  for (const s of [-1,1]) {
    const brow = box('#2a1430', .2,.055,.06, s*.15,.17,.37, head); brow.rotation.z = s*.45;
    ball(0,.06,.07,.045, s*.15,.06,.355, head, mat('#f6ff5a',{ emissive:'#b6c400' }));
  }
  b.scale.setScalar(1.95);
  return b;
}

// Пчела около 0.6 м: меньше головы медведя.
export function makeBee() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const yellow = '#ffd21f', black = '#1d1710';
  ball(yellow, .15,.15,.17, 0,0,.02, body);
  ball(black, .153,.153,.045, 0,0,-.08, body);
  ball(yellow, .135,.135,.07, 0,0,-.16, body);
  ball(black, .11,.11,.06, 0,0,-.23, body);
  const sting = new THREE.Mesh(new THREE.ConeGeometry(.035,.14,8), mat(black));
  sting.rotation.x = -Math.PI/2; sting.position.z = -.33; body.add(sting);
  ball(black, .115,.115,.105, 0,.02,.22, body);
  for (const s of [-1,1]) {
    ball('#ffffff', .04,.048,.025, s*.055,.05,.31, body);
    ball(black, .02,.026,.015, s*.055,.05,.335, body);
    const ant = cyl(black, .008,.008,.16, s*.06,.17,.27, body, 6); ant.rotation.set(.5,0,-s*.4);
    ball(black, .025,.025,.025, s*.095,.24,.31, body);
    for (const z of [-.1,.02,.13]) { const l = cyl(black,.012,.012,.14, s*.11,-.15,z, body, 6); l.rotation.z = s*.55; }
  }
  const wingMat = mat('#eaf9ff', { transparent:true, opacity:.75, side:THREE.DoubleSide });
  const wings = [-1,1].map(s => {
    const w = new THREE.Group(); w.position.set(s*.07,.13,0); body.add(w);
    const m = ball(0, .2,.012,.11, s*.19,0,-.02, w, wingMat); m.castShadow = false;
    return w;
  });
  body.scale.setScalar(1.15);
  root.userData = { body, wings };
  return root;
}

export function makeKey(color) {
  const g = new THREE.Group(), m = mat(color, { emissive:color, emissiveIntensity:.35 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.22,.07,10,20), m); ring.position.y = .32; g.add(ring);
  box(0,.1,.6,.1, 0,-.18,0, g, m);
  box(0,.22,.09,.1, .1,-.42,0, g, m);
  box(0,.16,.09,.1, .08,-.24,0, g, m);
  return g;
}

export function makeCage(color) {
  const g = new THREE.Group(), bars = new THREE.Group();
  box('#6b6f78', 1.9,.16,1.9, 0,.08,0, g);
  box(color, 2,.08,2, 0,.04,0, g);
  for (const i of [-.82,-.41,0,.41,.82]) for (const [x,z] of [[i,.82],[i,-.82],[.82,i],[-.82,i]])
    cyl('#4b4f57', .035,.035,1.7, x,1,z, bars, 6);
  box(color, 1.9,.18,1.9, 0,1.94,0, bars);
  box(color, .34,.4,.14, 0,.9,.9, bars);
  g.add(bars);
  const cub = makeBear({ fur:'#d59a5c', scarf:color }); cub.scale.setScalar(.62); cub.position.y = .16; g.add(cub);
  g.userData = { bars, cub };
  return g;
}

// Золотой сундук в городе.
export function makeGoldChest() {
  const g = new THREE.Group(), gold = mat('#ffd23f', { emissive:'#8a6400' });
  box(0, 1.2,.6,.8, 0,.3,0, g, gold);
  for (const s of [-.45,.45]) box('#8a5330', .12,.64,.84, s,.32,0, g);
  const lid = new THREE.Group(); lid.position.set(0,.6,-.4); g.add(lid);
  box(0, 1.2,.26,.8, 0,.13,.4, lid, gold);
  for (const s of [-.45,.45]) box('#8a5330', .12,.3,.84, s,.13,.4, lid);
  box('#5b3b2e', .2,.24,.08, 0,.02,.82, lid);
  g.userData = { lid };
  return g;
}

export function makeMushroom() {
  const g = new THREE.Group();
  cyl('#fff3dc', .17,.24,.6, 0,.3,0, g);
  const cap = ball('#e8323c', .55,.34,.55, 0,.68,0, g, mat('#e8323c', { emissive:'#5a0a10' }));
  cap.castShadow = true;
  for (const [x,y,z] of [[0,1,0],[.3,.89,.2],[-.3,.89,.18],[.22,.89,-.3],[-.2,.9,-.28],[0,.82,.45]]) ball('#ffffff', .09,.05,.09, x,y,z, g);
  for (const s of [-1,1]) ball('#1c130d', .035,.05,.025, s*.08,.34,.21, g);
  return g;
}

export function makeRainbow() {
  const g = new THREE.Group();
  ['#ff4d6d','#ffa23f','#ffe14d','#4fd16a','#3f9cff','#9a63e8'].forEach((c,i) => {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.7 - i*.12, .06, 8, 40, Math.PI), new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:.75 }));
    g.add(arc);
  });
  return g;
}

export function makeTreeForm(leaf) {
  const g = new THREE.Group();
  cyl('#8a5a34', .2,.3,1, 0,.5,0, g);
  ball(leaf, .75,.7,.75, 0,1.35,0, g);
  ball(leaf, .5,.48,.5, .1,1.95,0, g);
  for (const s of [-1,1]) ball('#1c130d', .05,.06,.03, s*.09,.65,.26, g);
  return g;
}
