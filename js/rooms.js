// Комнаты за дверями: тусовка и секретная пещера. Только картинка.
import * as THREE from '../vendor/three.module.min.js';
import { rooms } from './config.js';
import { mat, ball, box, cyl, makeBear, makeHealed, walk } from './models.js';

export function dance(bear, t, phase = 0) {
  const { body, arms, legs, head } = bear.userData, a = Math.sin(t*7 + phase);
  arms[0].rotation.z = -1.7 - a*.9; arms[1].rotation.z = 1.7 - a*.9;
  body.position.y = Math.abs(a)*.18; body.rotation.z = a*.2; head.rotation.y = a*.35;
  legs[0].rotation.x = a*.4; legs[1].rotation.x = -a*.4;
}

export function createRoom(kind, { bears, healed, asBrother, opened }) {
  const scene = new THREE.Scene(), party = kind === 'party';
  scene.background = new THREE.Color(party ? '#241046' : '#14121c');
  scene.add(new THREE.HemisphereLight(party ? '#d9b8ff' : '#9fb4ff', '#3a2a30', party ? 1.6 : 2.6));
  const sun = new THREE.DirectionalLight('#ffffff', party ? 1.1 : 1.4); sun.position.set(3,9,4); scene.add(sun);
  const { half, depth } = rooms;
  const floorColor = party ? '#3d2a6b' : '#8d7d8c', wall = party ? '#6c3fb5' : '#8a7c9c';
  const flat = (color, w, d, x, z, y=0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w,d), mat(color));
    m.rotation.x = -Math.PI/2; m.position.set(x,y,-z); scene.add(m); return m;
  };
  flat(floorColor, half*2+1, depth+6, 0, depth/2-2);
  box(wall, half*2+1, 5, .4, 0,2.5,-depth-.6, scene);
  for (const s of [-1,1]) box(wall, .4, 5, depth+1, s*(half+.6), 2.5, -depth/2, scene);
  // дверь на выход
  for (const s of [-1,1]) box('#ffe27a', .18,2.2,.18, s*1,1.1,.45, scene);
  flat('#ffe27a', 1.9, .7, 0, -.05, .02);

  let step;
  if (party) {
    const colors = ['#ff4d8d','#ffd23f','#35d6c0','#4d8dff','#a95cff'];
    const tiles = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      const m = flat('#000', 1.05, 1.05, -3.6+i*1.15, 3+j*1.15, .02);
      m.material = new THREE.MeshBasicMaterial(); tiles.push(m);
    }
    const disco = ball('#dfe8ff', .6,.6,.6, 0,3.7,-5, scene, mat('#dfe8ff', { emissive:'#6c7390', flatShading:true }));
    cyl('#888888', .02,.02,1.4, 0,4.9,-5, scene);
    const lights = colors.slice(0,3).map((c,i) => { const l = new THREE.PointLight(c, 18, 11); l.position.set((i-1)*3, 3.2, -5); scene.add(l); return l; });
    for (let i = 0; i < 17; i++) ball(colors[i%5], .14,.14,.14, -half+i*(half/8), 3.9-Math.sin(i*.8)*.18, -depth-.3, scene, mat(colors[i%5], { emissive:colors[i%5] }));
    // батут
    const tr = rooms.trampoline;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(tr.r,.16,10,32), mat('#2f8cff'));
    ring.rotation.x = Math.PI/2; ring.position.set(tr.x,.42,-tr.z); scene.add(ring);
    cyl('#20242e', tr.r,tr.r,.08, tr.x,.4,-tr.z, scene, 32);
    for (let i = 0; i < 6; i++) { const a = i*Math.PI/3; cyl('#c9ced8', .07,.07,.4, tr.x+Math.cos(a)*tr.r, .2, -tr.z+Math.sin(a)*tr.r, scene, 8); }
    // гости
    const spots = [[-3.6,7.6],[-2,8.4],[-.3,8.8],[1.2,8.4],[-4,5.4],[4,3.2],[-4,3],[4.1,8.8]];
    const scarves = ['#ff4d6d','#2f8cff','#ffb000','#35c46a','#b05cff'];
    const guests = spots.slice(0, Math.min(bears, spots.length)).map(([x,z],i) => {
      const c = makeBear({ fur:'#d59a5c', scarf:scarves[i%5] }); c.scale.setScalar(.62); c.position.set(x,0,-z); scene.add(c); return c;
    });
    // если играем за брата, вместо него на тусовке танцует наш обычный медведь
    if (healed) { const b = asBrother ? makeBear() : makeHealed(); b.scale.setScalar(asBrother ? 1 : 1.6); b.position.set(-4,0,-9.2); scene.add(b); guests.push(b); }
    step = t => {
      tiles.forEach((m,i) => m.material.color.set(colors[(i*3 + Math.floor(t*2.2)) % 5]).multiplyScalar(.8));
      disco.rotation.y = t*1.2;
      lights.forEach((l,i) => l.position.x = Math.sin(t*1.4 + i*2.1)*4);
      guests.forEach((g,i) => dance(g, t, i*1.3));
    };
  } else {
    // пещера с кристаллами и сундуком
    const gems = ['#59e0ff','#b77bff','#6dffb0'];
    for (let i = 0; i < 18; i++) {
      const s = i%2 ? 1 : -1, c = gems[i%3];
      const m = new THREE.Mesh(new THREE.ConeGeometry(.22,.9+(i%3)*.3,5), mat(c, { emissive:c, emissiveIntensity:.55 }));
      m.position.set(s*(half-.1-(i%4)*.18), .4, -(1 + (i*1.37)%(depth-1))); m.rotation.z = s*.3; scene.add(m);
    }
    for (let i = 0; i < 16; i++) ball('#4a4352', .9,.6,.8, -half+(i%8)*1.45, (i<8 ? .2 : 4.6), -depth-.3, scene);
    const { x, z } = rooms.chest, g = new THREE.Group(); g.position.set(x,0,-z); g.scale.setScalar(1.45); scene.add(g);
    box('#8a5330', 1.6,.8,1, 0,.4,0, g);
    for (const s of [-.6,.6]) box('#e8b83a', .14,.84,1.04, s,.42,0, g);
    const lid = new THREE.Group(); lid.position.set(0,.8,-.5); g.add(lid);
    box('#9b6038', 1.6,.32,1, 0,.16,.5, lid);
    for (const s of [-.6,.6]) box('#e8b83a', .14,.36,1.04, s,.16,.5, lid);
    box('#e8b83a', .26,.3,.1, 0,.02,1.01, lid);
    const gold = mat('#ffd23f', { emissive:'#a87d00' });
    const coins = Array.from({ length:18 }, (_,i) => ball(0, .13,.05,.13, -.55+(i%6)*.22, .8+(i%3)*.04, -.25+(i%3)*.22, g, gold));
    const glow = new THREE.PointLight('#ffd76a', 0, 7); glow.position.set(x,1.6,-z); scene.add(glow);
    let open = opened ? 1 : 0;
    step = (t, dt, isOpen) => {
      open = Math.min(1, open + (isOpen ? dt*2 : 0));
      lid.rotation.x = -open*2;
      glow.intensity = open*22;
      coins.forEach(c => c.visible = open > .2);
    };
  }
  const dispose = () => scene.traverse(o => { if (o.isMesh && !['SphereGeometry','BoxGeometry'].includes(o.geometry.type)) o.geometry.dispose(); });
  return { scene, step, dispose };
}
