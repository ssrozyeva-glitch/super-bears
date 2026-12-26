// Картинка: город, камера и анимация. Правила игры сюда не входят.
import * as THREE from '../vendor/three.module.min.js';
import { KEY_COLORS, houses, secretRock, rooms, lava, finalLava, worlds, DOOR, WALL_T, secrets } from './config.js';
import { mat, ball, box, cyl, walk, makeBrother, makeHealed, makePetal, makeBee, makeKey, makeCage, makeTreeForm, makeGoldChest, makeMushroom, makeRainbow } from './models.js';
import { makeSkin } from './skins.js';
import { pushOut, clear } from './path.js';
import { createRoom, dance } from './rooms.js';
import { themes, decorate, skyTexture, pine, palm } from './themes.js';

export { KEY_COLORS };
const WALL_H = 3.2;
const ROCK = secretRock;
const TREES = [[-8.4,4],[8.3,3],[-6,8],[-8.6,12],[8.7,16],[-8.8,22],[3.9,17],[8.6,23],[-4.6,28],[9.3,36],[-8.4,36],[-8.7,40.5],[7.2,45],[3.8,46]];

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, .1, 200);
  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3d6', 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left:-18, right:18, top:18, bottom:-18, far:60 });
  sun.shadow.bias = -.001;
  scene.add(sun, sun.target);

  let goldKey, goldChest, mushroom, rain = [], rainTime = 0;
  let skin = 'classic', room = null, roomKind = null, roomBear, finalPool, petals = [], healed, animate = null, id = 'town', world, bear, treeForm, brother, bees = [], cages = [], keys = [], guide, brotherRing, lavaTex, ring;
  const cam = { back:8, h:5.4, inside:-1, x:0 };
  let facing = Math.PI, time = 0;

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  function flat(color, w, d, x, z, y, parent) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color));
    m.rotation.x = -Math.PI/2; m.position.set(x, y, -z); m.receiveShadow = true;
    parent.add(m); return m;
  }
  function disc(color, r, opacity, parent, y=.03) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color, transparent:true, opacity, depthWrite:false }));
    m.rotation.x = -Math.PI/2; m.position.y = y; parent.add(m); return m;
  }
  function windowAt(g, x, y, z, rot, size = 1) {
    const w = new THREE.Group(); w.position.set(x,y,z); w.rotation.y = rot; g.add(w); w.scale.set(size, size, 1);
    box('#fffaf0', 1.02,1.02,.24, 0,0,0, w);
    box('#7cc6ee', .84,.84,.27, 0,0,0, w);
    box('#fffaf0', .07,.86,.29, 0,0,0, w);
    box('#fffaf0', .86,.07,.29, 0,0,0, w);
  }
  function house(h, i, parent, scenery) {
    const g = new THREE.Group(); g.position.set(h.x, 0, -h.z); parent.add(g);
    const { w, d } = h, t = WALL_T, door = DOOR, side = (w - door)/2;
    box(h.wall, t,WALL_H,d, -w/2+t/2, WALL_H/2,0, g);
    box(h.wall, t,WALL_H,d,  w/2-t/2, WALL_H/2,0, g);
    box(h.wall, w,WALL_H,t, 0,WALL_H/2,-d/2+t/2, g);
    for (const s of [-1,1]) box(h.wall, side,WALL_H,t, s*(door/2+side/2), WALL_H/2, d/2-t/2, g);
    box(h.wall, door,WALL_H-2.3,t, 0, 2.3+(WALL_H-2.3)/2, d/2-t/2, g);
    for (const s of [-1,1]) box('#fffaf0', .16,2.4,.3, s*(door/2), 1.2, d/2-t/2, g);
    box('#fffaf0', door+.3,.18,.3, 0,2.36,d/2-t/2, g);
    const leaf = box('#8a5330', door*.75,2.2,.1, -door/2-.35, 1.1, d/2+.38, g); leaf.rotation.y = -1.15;
    for (const s of [-1,1]) windowAt(g, s*(door/2+side/2+.04), 1.7, d/2-t/2, 0, Math.min(1, (side-.14)/1.02));
    windowAt(g, -w/2+t/2, 1.7, 0, Math.PI/2); windowAt(g, w/2-t/2, 1.7, 0, Math.PI/2);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), mat(h.roof));
    roof.geometry.rotateY(Math.PI/4);
    roof.scale.set(w+.7, 2.1, d+.7); roof.position.y = WALL_H + 1.05; roof.castShadow = true; g.add(roof);
    box(h.roof, w+.75,.16,d+.75, 0,WALL_H+.04,0, g);
    box('#9a6a55', .5,1.3,.5, w*.25, WALL_H+1.4, -d*.15, g);
    if (scenery) return g;
    // интерьер
    flat('#c99a66', w-.3, d-.3, h.x, h.z, .05, parent);
    flat('#d9546a', w*.45, d*.4, h.x, h.z, .06, parent);
    const bx = w/2-.85, bz = -d/2+1;
    box('#7b5436', 1.1,.35,1.6, -bx, .22, bz, g); box('#8fc4ee', 1,.18,1.1, -bx,.48,bz+.2, g); box('#ffffff', .8,.2,.35, -bx,.5,bz-.55, g);
    box('#7b5436', 1,.1,.8, bx,.75,bz, g);
    for (const [a,b] of [[-.4,-.3],[.4,-.3],[-.4,.3],[.4,.3]]) box('#7b5436', .09,.7,.09, bx+a,.36,bz+b, g);
    ball('#ffd66b', .14,.18,.14, bx,.97,bz, g);
    const lamp = new THREE.PointLight('#ffdca8', 5, 7); lamp.position.set(0, 2.35, 0); g.add(lamp);
    return g;
  }
  function sign(text, w, h, x, y, z, bg, fg) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const d = c.getContext('2d');
    d.fillStyle = bg; d.fillRect(0,0,512,160); d.strokeStyle = fg; d.lineWidth = 14; d.strokeRect(7,7,498,146);
    d.fillStyle = fg; d.font = 'bold 84px system-ui, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle';
    d.fillText(text, 256, 84, 470);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({ map:t }));
    m.position.set(x,y,z); world.add(m);
  }
  function partyHouse(h, i) {
    house(h, i, world, true);
    const front = -h.z + h.d/2;
    flat('#3d2a6b', h.w-.3, h.d-.3, h.x, h.z, .05, world);
    sign('ТУСОВКА', 2.6, .8, h.x, 2.85, front+.2, '#241046', '#ffe27a');
    const colors = ['#ff4d8d','#ffd23f','#35d6c0','#4d8dff'];
    for (let k = 0; k <= 12; k++) ball(colors[k%4], .12,.12,.12, h.x-h.w/2+k*h.w/12, 3.42-Math.sin(k*.9)*.1, front+.45, world, mat(colors[k%4], { emissive:colors[k%4] }));
    for (const s of [-1,1]) { ball(colors[s+1], .3,.36,.3, h.x+s*(h.w/2+.3), 2.3, front+.3, world); cyl('#ffffff', .012,.012,1.6, h.x+s*(h.w/2+.3), 1.2, front+.3, world, 5); }
  }
  function rock(worldId) {
    const c = worldId === 'beach' ? '#8a6f66' : '#868b94', r = ROCK, front = -r.z + r.d/2;
    const stone = (x,y,z,sx,sy,sz,color=c) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1,0), mat(color, { flatShading:true })); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow = true; world.add(m); };
    for (const s of [-1,1]) { stone(r.x+s*1.65, 1, front-.7, 1, 1.7, 1); stone(r.x+s*1.7, 1.1, -r.z-.9, 1.1, 2.1, 1.3); }
    stone(r.x, 1.6, -r.z-1.5, 2.3, 2.6, 1); stone(r.x, 3.5, -r.z, 2.6, 1.3, 2); stone(r.x+.5, 4.5, -r.z-.4, 1.3, 1.2, 1.2);
    if (worldId === 'snow') stone(r.x, 4.4, -r.z+.2, 2, .5, 1.6, '#ffffff');
    box('#2b2233', 1.8,2.3,.1, r.x,1.15,front-.35, world);
    box('#6b4226', 1.5,2.1,.1, r.x,1.05,front-.27, world);
    for (const y of [.55,1.55]) box('#3a2a20', 1.55,.12,.14, r.x,y,front-.25, world);
    ball('#ffd23f', .09,.09,.09, r.x+.45,1.05,front-.18, world, mat('#ffd23f', { emissive:'#a87d00' }));
  }
  function tree(x, z, leaf, parent, s=1) {
    const g = new THREE.Group(); g.position.set(x, 0, -z); g.scale.setScalar(s); parent.add(g);
    cyl('#8a5a34', .18,.28,1.5, 0,.75,0, g);
    ball(leaf, 1,.95,1, 0,2.1,0, g);
    ball(leaf, .68,.68,.68, .25,2.9,.1, g);
  }
  function lampPost(x, z, parent) {
    const g = new THREE.Group(); g.position.set(x,0,-z); parent.add(g);
    cyl('#3c4654', .07,.1,2.8, 0,1.4,0, g);
    ball('#fff0a8', .24,.28,.24, 0,2.95,0, g, mat('#fff0a8', { emissive:'#b59a2c' }));
    box('#3c4654', .5,.09,.5, 0,3.24,0, g);
  }
  function lavaTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#ff5a14'; x.fillRect(0,0,128,128);
    for (let i = 0; i < 40; i++) {
      x.fillStyle = i%3 ? '#ffb01f' : '#c92b08';
      x.beginPath(); x.arc((i*53)%128, (i*89)%128, 4 + (i*7)%11, 0, 7); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function build(worldId) {
    id = worldId;
    const theme = themes[id];
    hemi.color.set(theme.light[0]); hemi.groundColor.set(theme.light[1]); hemi.intensity = theme.light[2];
    sun.color.set(theme.sun[0]); sun.intensity = theme.sun[1];
    if (world) {
      world.traverse(o => { if (o.isMesh && o.geometry.type !== 'SphereGeometry' && o.geometry.type !== 'BoxGeometry') o.geometry.dispose(); });
      scene.remove(world);
    }
    const w = worlds[id];
    world = new THREE.Group(); scene.add(world);
    scene.background?.dispose?.();
    scene.background = theme.sky ? skyTexture(theme.sky) : new THREE.Color(w.sky);
    scene.fog = new THREE.Fog(theme.sky ? theme.sky[2] : w.sky, ...theme.fog);

    flat(w.ground, 140, 160, 0, 24, 0, world);
    flat(w.walk, 5.6, 62, 0, 24, .012, world);
    flat(w.road, 3.6, 62, 0, 24, .022, world);
    if (id === 'town') for (let z = -4; z < 54; z += 3) flat('#f7f1d8', .16, 1.3, 0, z, .032, world);
    for (const x of [-1.85, 1.85]) box('#f4ead2', .14,.08,62, x,.04,-24, world).castShadow = false;
    // тропинки к дверям
    houses.forEach(h => {
      const zz = h.z - h.d/2 - .9, len = Math.abs(h.x) - 2.3;
      flat(w.walk, len, 1.3, Math.sign(h.x)*(2.3 + len/2), zz, .042, world);
    });
    // пешеходный переход
    if (id === 'town') for (let x = -1.4; x <= 1.4; x += .7) flat('#ffffff', .38, 1.7, x, 15, .036, world);
    const look = houses.map((h,i) => theme.walls && !h.party ? { ...h, wall:theme.walls[i], roof:theme.roofs[i] } : h);
    look.forEach((h,i) => h.party ? partyHouse(h, i) : house(h, i, world, false));
    rock(id);
    animate = null;
    if (id === 'town') {
      // дальние дома за заборами
      const colors = ['#f6d38a','#bfe0b0','#d9b8e6','#f3b39a','#b7d3ea'];
      for (let i = 0; i < 9; i++) for (const s of [-1,1])
        house({ x:s*(15 + (i%2)*2), z:i*7 + (s > 0 ? 3 : 0), w:4, d:4, wall:colors[(i + (s>0?2:0))%5], roof:i%2 ? '#9a4f45' : '#566a8c' }, i, world, true);
      TREES.forEach(([x,z]) => tree(x, z, w.leaf, world));
      for (let z = -3; z < 70; z += 5) for (const s of [-1,1]) tree(s*(11.6 + (z%2)), z, w.leaf, world, 1.1);
      for (let x = -12; x <= 12; x += 3.4) tree(x, 57 + Math.abs(x%3), w.leaf, world, 1.4);
    } else animate = decorate[id](world, { trees:TREES, houses });
    for (let z = 1; z < 50; z += 2.6) for (const s of [-1,1]) {
      if (s < 0 && z > 24 && z < 31) continue;
      if (houses.some(h => Math.sign(h.x) === s && Math.abs(z - (h.z - h.d/2 - .9)) < 1.6)) continue;
      if ((z*7|0) % 3 === 0) {
        ball(id === 'snow' ? '#eaf4fa' : w.leaf, .45,.38,.45, s*2.9, .28, -z, world);
        ball(theme.flower[(z|0)%3], .09,.09,.09, s*2.75, .66, -z+.2, world);
      }
    }
    for (let z = 6; z < 50; z += 11) { lampPost(-2.55, z, world); lampPost(2.55, z + 5.5, world); }
    for (const s of [-1,1]) {
      for (let z = -2; z <= 52; z += 1.5) box(theme.fence, .12,.9,.16, s*10.1,.45,-z, world);
      for (const y of [.35,.7]) box(theme.fence, .08,.1,55, s*10.1,y,-25, world);
    }
    // указатель у старта
    cyl('#7b5436', .08,.1,1.6, 3.1,.8,-4.5, world);
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#fff3cf'; x.fillRect(0,0,512,160); x.strokeStyle = '#7b5436'; x.lineWidth = 14; x.strokeRect(7,7,498,146);
    x.fillStyle = '#4a2f1c'; x.font = 'bold 54px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(w.name, 256, 82, 470);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2,.7), new THREE.MeshBasicMaterial({ map:tex }));
    sign.position.set(3.1, 1.75, -4.45); world.add(sign);
    // лава
    lavaTex = lavaTexture(); lavaTex.repeat.set(1.3, 2.5);
    const lw = lava.x2 - lava.x1, ld = lava.z2 - lava.z1, lx = (lava.x1+lava.x2)/2, lz = (lava.z1+lava.z2)/2;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(lw, ld), new THREE.MeshBasicMaterial({ map:lavaTex }));
    pool.rotation.x = -Math.PI/2; pool.position.set(lx, .05, -lz); world.add(pool);
    for (let z = lava.z1; z <= lava.z2; z += .55) ball('#4a3a36', .22,.17,.28, lava.x2+.2, .08, -z, world);
    for (let xx = lava.x1; xx <= lava.x2; xx += .55) for (const z of [lava.z1-.2, lava.z2+.2]) ball('#4a3a36', .28,.17,.22, xx, .08, -z, world);
    cyl('#7b5436', .06,.08,1.2, -6.2,.6,-lava.z1+.6, world);
    const warn = new THREE.Mesh(new THREE.ConeGeometry(.55,.9,3), mat('#ffcc00'));
    warn.position.set(-6.2, 1.55, -lava.z1+.6); world.add(warn);
    box('#2a1a10', .1,.34,.1, -6.2,1.57,-lava.z1+1.05, world); box('#2a1a10', .1,.09,.1, -6.2,1.3,-lava.z1+1.05, world);

    // яма для финала
    finalPool = new THREE.Group(); world.add(finalPool);
    const fw = finalLava.x2 - finalLava.x1, fd = finalLava.z2 - finalLava.z1, fz = (finalLava.z1+finalLava.z2)/2;
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), new THREE.MeshBasicMaterial({ map:lavaTex }));
    pit.rotation.x = -Math.PI/2; pit.position.set(0, .07, -fz); finalPool.add(pit);
    for (let xx = finalLava.x1; xx <= finalLava.x2; xx += .52) for (const z of [finalLava.z1-.12, finalLava.z2+.12]) ball('#4a3a36', .28,.15,.18, xx, .09, -z, finalPool);
    for (let z = finalLava.z1; z <= finalLava.z2; z += .52) for (const xx of [finalLava.x1-.12, finalLava.x2+.12]) ball('#4a3a36', .18,.15,.28, xx, .09, -z, finalPool);
    finalPool.visible = false;
    petals = [0,1,2].map(() => {
      const f = new THREE.Group(), petal = makePetal(); f.add(petal); world.add(f);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,5,16,1,true),
        new THREE.MeshBasicMaterial({ color:'#ff6fd0', transparent:true, opacity:.25, depthWrite:false, side:THREE.DoubleSide }));
      beam.position.y = 2.5; f.add(beam); disc('#ff6fd0', .55, .45, f, .08);
      f.userData.petal = petal; f.visible = false; return f;
    });
    healed = makeHealed(); healed.visible = false; world.add(healed);

    // персонажи
    ring = disc('#fff6a8', .72, .5, world);
    bear = makeSkin(skin); bear.scale.setScalar(.92*(bear.userData.size || 1)); world.add(bear);
    treeForm = id === 'town' ? makeTreeForm(w.leaf) : new THREE.Group(); world.add(treeForm);
    if (id !== 'town') {
      (id === 'snow' ? pine : palm)(0, 0, treeForm, id === 'snow' ? .75 : .8);
      for (const s of [-1,1]) ball('#1c130d', .05,.06,.03, s*.09,.5,.26, treeForm);
    }
    brother = makeBrother(); world.add(brother);
    brotherRing = disc('#d11cff', 1.5, .35, world, .045);
    bees = [0,1,2].map(() => {
      const b = makeBee(); world.add(b);
      b.userData.shadow = disc('#000000', .25, .28, world, .055);
      return b;
    });
    cages = worlds[id].cages.map((_,i) => { const c = makeCage(KEY_COLORS[i]); world.add(c); return c; });
    keys = worlds[id].keys.map((_,i) => {
      const k = new THREE.Group(), key = makeKey(KEY_COLORS[i]); k.add(key); world.add(k);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,5,16,1,true),
        new THREE.MeshBasicMaterial({ color:KEY_COLORS[i], transparent:true, opacity:.22, depthWrite:false, side:THREE.DoubleSide }));
      beam.position.y = 2.5; k.add(beam);
      disc(KEY_COLORS[i], .55, .45, k, .07);
      k.userData.key = key; return k;
    });
    // секреты
    goldKey = new THREE.Group(); goldKey.add(makeKey('#ffd700')); goldKey.position.set(secrets.goldKey.x, 0, -secrets.goldKey.z); world.add(goldKey);
    disc('#ffd700', .45, .45, goldKey, .07);
    goldChest = makeGoldChest(); goldChest.position.set(secrets.goldChest.x, 0, -secrets.goldChest.z); goldChest.rotation.y = -.5; world.add(goldChest);
    disc('#ffe27a', 1.1, .4, goldChest, .06);
    mushroom = makeMushroom(); mushroom.position.set(secrets.mushroom.x, 0, -secrets.mushroom.z); world.add(mushroom);
    const bow = makeRainbow(); bow.position.set(secrets.rainbow.x, 0, -secrets.rainbow.z - .6); world.add(bow);
    disc('#fff6c8', 1.2, .55, world, .065).position.set(secrets.rainbow.x, .065, -secrets.rainbow.z);
    rain = Array.from({ length:36 }, () => { const c = ball('#ffd23f', .14,.14,.045, 0,0,0, world, mat('#ffd23f', { emissive:'#a87d00' })); c.visible = false; return c; });
    rainTime = 0;
    guide = new THREE.Group(); world.add(guide);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(.26,.6,3), new THREE.MeshBasicMaterial({ color:'#ffffff' }));
    arrow.rotation.x = -Math.PI/2; arrow.scale.z = .25; arrow.position.set(0,.14,-1.45); guide.add(arrow);
    facing = Math.PI; cam.inside = -1; cam.back = 8; cam.h = 5.4; cam.x = 0;
  }

  // Мешает ли что-то камере видеть медведя (отрезок от a до b)?
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  const obstacles = [
    ...houses.map(h => new THREE.Box3(new THREE.Vector3(h.x-h.w/2-.4, 0, -h.z-h.d/2-.4), new THREE.Vector3(h.x+h.w/2+.4, 4.3, -h.z+h.d/2+.4))),
    new THREE.Box3(new THREE.Vector3(ROCK.x-2.6, 0, -ROCK.z-2.4), new THREE.Vector3(ROCK.x+2.6, 5, -ROCK.z+2.2)),
    ...TREES.map(([x,z]) => new THREE.Box3(new THREE.Vector3(x-1.15, 1, -z-1.15), new THREE.Vector3(x+1.15, 3.6, -z+1.15)))
  ];
  function blocked(a, b) {
    const len = a.distanceTo(b);
    ray.set(a, b.clone().sub(a).normalize());
    return obstacles.some(o => o.containsPoint(b) || (ray.intersectBox(o, hit) && a.distanceTo(hit) < len));
  }

  function updateCamera(p, dt) {
    const i = houses.findIndex(h => Math.abs(p.x-h.x) < h.w/2 && Math.abs(p.z-h.z) < h.d/2);
    const tall = camera.aspect < .8;
    let fov, look;
    if (i >= 0) {
      const h = houses[i];
      const cx = THREE.MathUtils.clamp(p.x, h.x-h.w/2+.45, h.x+h.w/2-.45);
      const cz = THREE.MathUtils.clamp(p.z-3.2, h.z-h.d/2+.35, h.z+h.d/2-.35);
      camera.position.set(cx, 3.05, -cz);
      look = new THREE.Vector3(p.x, .7, -(p.z+1.5));
      fov = tall ? 96 : 82;
    } else {
      const base = tall ? 1.3 : 1;
      const options = [[8,5.4],[7,7.4],[6,9.2],[4.8,10.5],[3,10.5],[1.8,10]];
      const best = options.find(([b,h]) => [-.55,0,.55].every(dx => !blocked(new THREE.Vector3(p.x+dx, .9, -p.z), new THREE.Vector3(p.x+dx, h*base, -(p.z-b*base))))) || options[options.length-1];
      const k = cam.inside >= 0 ? 1 : 1 - Math.exp(-5*dt);
      cam.back += (best[0]-cam.back)*k; cam.h += (best[1]-cam.h)*k;
      cam.x = cam.inside >= 0 ? p.x : cam.x + (p.x-cam.x)*(1-Math.exp(-12*dt));
      camera.position.set(cam.x, cam.h*base, -(p.z-cam.back*base));
      look = new THREE.Vector3(cam.x, 1, -(p.z+3.2));
      fov = tall ? 66 : 50;
    }
    cam.inside = i;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.lookAt(look);
  }

  function renderRoom(g, dt, others) {
    const p = g.p;
    if (roomKind !== g.room) {
      room?.dispose();
      roomKind = g.room;
      room = createRoom(g.room.kind, { bears:g.data.bears, healed:g.data.wins > 0, asBrother:skin === 'brother', opened:g.data.chests?.includes(g.world) });
      roomBear = makeSkin(skin); roomBear.scale.setScalar(roomBear.userData.size || 1); room.scene.add(roomBear);
      facing = Math.PI;
    }
    if (p.moving) {
      const want = Math.atan2(p.dirX, -p.dirZ);
      facing += Math.atan2(Math.sin(want-facing), Math.cos(want-facing)) * Math.min(1, dt*12);
    }
    const y = p.air ? Math.sin(p.jt/p.jumpT*Math.PI)*p.jumpH : 0;
    const t = rooms.trampoline, onIt = g.room.kind === 'party' && Math.hypot(p.x-t.x, p.z-t.z) < t.r;
    roomBear.position.set(p.x, y + (onIt ? .45 : 0), -p.z);
    roomBear.rotation.set(0, p.dance ? Math.sin(time*2.5)*1.2 : facing, 0);
    roomBear.userData.body.rotation.x = 0;
    walk(roomBear, time, p.moving && !p.air);
    roomBear.userData.arms.forEach((a,i) => a.rotation.z = (i ? 1 : -1)*(p.air ? 2.3 : .22));
    if (p.dance) dance(roomBear, time);
    room.step(time, dt, g.data.chests?.includes(g.world));
    const tall = camera.aspect < .8, fov = tall ? 74 : 56;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const up = g.room.kind === 'cave' ? 1.6 : 0;
    camera.position.set(p.x*.35, (tall ? 8 : 6) + up, 7 - p.z*.35);
    camera.lookAt(p.x*.35, .8, -(p.z*.4 + 3.4));
    cam.inside = 99;          // после выхода камера сразу встаёт на место
    showFriends(others, g, dt);
    renderer.render(room.scene, camera);
  }

  function render(g, dt, others = []) {
    time += dt;
    if (g.room) return renderRoom(g, dt, others);
    const p = g.p, e = g.enemy;
    // медведь
    if (p.moving) {
      const want = Math.atan2(p.dirX, -p.dirZ);
      facing += Math.atan2(Math.sin(want-facing), Math.cos(want-facing)) * Math.min(1, dt*12);
    }
    const jumpY = p.air ? Math.sin(p.jt/p.jumpT*Math.PI)*p.jumpH : 0;
    const blink = p.lives < 3 && p.inv > 0 && !p.dying && !g.over && Math.floor(time*9)%2 === 0;
    bear.position.set(p.x, jumpY, -p.z); bear.rotation.y = facing;
    // после гриба медведь плавно растёт, потом уменьшается
    const size = .92*(bear.userData.size || 1)*(g.grow > 0 ? 1.7 : 1);
    bear.scale.setScalar(bear.scale.x + (size - bear.scale.x)*Math.min(1, dt*6));
    bear.visible = !p.tree && !blink;
    treeForm.position.set(p.x, 0, -p.z); treeForm.visible = p.tree && !blink;
    walk(bear, time, p.moving && !p.air);
    if (p.air) bear.userData.arms.forEach((a,i) => a.rotation.z = (i ? 1 : -1)*2.3);
    else bear.userData.arms.forEach((a,i) => a.rotation.z = (i ? 1 : -1)*.22);
    const down = p.dying > 0 || g.over;
    bear.userData.body.rotation.x = down ? -1.25 : 0;
    if (down) bear.userData.body.position.y = .1;
    if (p.dance) { dance(bear, time); bear.rotation.y = facing + Math.sin(time*2.5)*1.2; }
    ring.position.set(p.x, .08, -p.z);
    // секреты
    const opened = (g.data.golden || []).includes(g.world);
    goldKey.visible = !opened && !g.goldKey;
    goldKey.children[0].position.y = .9 + Math.sin(time*3)*.12; goldKey.children[0].rotation.y = time*2;
    goldChest.userData.lid.rotation.x = opened ? -1.9 : 0;
    mushroom.visible = !(g.grow > 0) && !(g.shroomWait > 0);
    mushroom.scale.setScalar(1 + Math.sin(time*4)*.05);
    if (rainTime > 0) rainTime -= dt;
    rain.forEach((c,i) => {
      c.visible = rainTime > 0;
      c.position.set(p.x + Math.sin(i*2.4)*(1 + i%5*.5), (6 - (time*3.5 + i*.7)%6), -p.z + Math.cos(i*2.4)*(1 + i%4*.5));
      c.rotation.y = time*5 + i;
    });
    // брат
    const dist = Math.hypot(p.x-e.x, p.z-e.z);
    brother.position.set(e.x, 0, -e.z);
    // смотрит туда, куда идёт (в обход стены), а рядом с медведем — на него
    const look = e.moving && e.dirX !== undefined && Math.hypot(p.x-e.x, p.z-e.z) > 2.5;
    brother.rotation.y = look ? Math.atan2(e.dirX, -e.dirZ) : Math.atan2(p.x-e.x, -(p.z-e.z));
    walk(brother, time, e.moving && !g.over, 5);
    // в лаве брат проваливается и трясётся; побеждённый сидит и ждёт лекарство
    const stunned = e.stun > 0 && g.final === 'fight';
    if (stunned) { brother.position.y = -.9 + Math.abs(Math.sin(time*14))*.25; brother.rotation.y = time*3; }
    if (g.final === 'petals') { brother.position.y = -.55; brother.userData.head.rotation.z = Math.sin(time*2)*.25; }
    else brother.userData.head.rotation.z = 0;
    const cured = g.final === 'cured';
    brother.visible = !cured; healed.visible = cured;
    if (cured) {
      healed.position.set(e.x, Math.abs(Math.sin(time*4))*.3, -e.z); healed.rotation.y = brother.rotation.y;
      walk(healed, time, false); healed.userData.arms[1].rotation.z = 2.5 + Math.sin(time*7)*.3;
    }
    finalPool.visible = g.final === 'fight';
    petals.forEach((f,i) => {
      const s = g.petals[i];
      f.visible = !!s && !s.got;
      if (!s) return;
      f.position.set(s.x, 0, -s.z);
      f.userData.petal.position.y = 1 + Math.sin(time*2.5+i)*.14;
      f.userData.petal.rotation.set(.9, time*2, 0);
    });
    if (dist < 5 && !p.tree) brother.userData.arms.forEach(a => a.rotation.x = -1.5 + Math.sin(time*8)*.2);
    brotherRing.visible = !g.final || g.final === 'fight';
    brotherRing.position.set(e.x, .045, -e.z);
    brotherRing.scale.setScalar(dist < 12 ? 1 + Math.sin(time*7)*.18 : 1);
    // пчёлы
    g.bees.forEach((b,i) => {
      const m = bees[i], lunge = b.bite > 0 ? Math.sin((.6-b.bite)/.6*Math.PI) : 0;
      const x = b.x + Math.sin(b.t*2.3)*.18, z = b.z + Math.cos(b.t*2.3)*.18;
      const vx = Math.sin(b.t*.7)*.25 + Math.cos(b.t*2.3)*.41, vz = Math.cos(b.t*.8)*.25 - Math.sin(b.t*2.3)*.41;
      m.position.set(x + (p.x-x)*lunge*.85, 1.25 + Math.sin(b.t*4)*.14, -(z + (p.z-z)*lunge*.85));
      m.rotation.y = lunge > 0 ? Math.atan2(p.x-x, -(p.z-z)) : Math.atan2(vx, -vz);
      m.scale.setScalar(1 + lunge*.35);
      m.userData.wings.forEach((w,s) => w.rotation.z = (s ? 1 : -1)*(.35 + Math.sin(time*55)*.55));
      m.userData.shadow.position.set(m.position.x, .055, m.position.z);
    });
    // клетки и ключи
    g.cages.forEach((c,i) => {
      const m = cages[i], { bars, cub } = m.userData;
      m.position.set(c.x, 0, -c.z);
      if (c.open) {
        bars.position.y = Math.max(-2.1, bars.position.y - dt*2.4);
        bars.visible = bars.position.y > -2.05;
        cub.position.y = .16 + Math.abs(Math.sin(time*5))*.35;
        cub.userData.arms.forEach((a,j) => a.rotation.z = (j ? 1 : -1)*2.4);
      } else {
        bars.position.y = 0; bars.visible = true; cub.position.y = .16;
        walk(cub, time + i, false);
      }
    });
    g.keys.forEach((k,i) => {
      const m = keys[i];
      m.visible = !k.got; m.position.set(k.x, 0, -k.z);
      m.userData.key.position.y = 1.05 + Math.sin(time*2.5+i)*.14;
      m.userData.key.rotation.y = time*2;
    });
    const t = g.target();
    guide.visible = !!t && !down && Math.hypot(t.x-p.x, t.z-p.z) > 2.5;
    if (guide.visible) {
      guide.position.set(p.x, 0, -p.z);
      guide.rotation.y = Math.atan2(-(t.x-p.x), t.z-p.z);
      guide.children[0].material.color.set(t.kind === 'key' || t.kind === 'cage' ? KEY_COLORS[t.i] : '#ff6fd0');
      guide.children[0].position.z = -1.45 - Math.sin(time*5)*.12;
    }
    lavaTex.offset.y = time*.08;
    animate?.(time, dt);
    updateCamera(p, dt);
    showFriends(others, g, dt);
    sun.position.set(p.x-8, 18, -p.z+9); sun.target.position.set(p.x, 0, -p.z-4);
    renderer.render(scene, camera);
  }

  function setSkin(id) {
    skin = id;
    if (bear) { world.remove(bear); bear = makeSkin(id); bear.scale.setScalar(.92*(bear.userData.size || 1)); world.add(bear); }
    if (roomBear && room) { room.scene.remove(roomBear); roomBear = makeSkin(id); roomBear.scale.setScalar(roomBear.userData.size || 1); room.scene.add(roomBear); }
  }

  // Друзья из комнаты: такие же медведи с именем над головой.
  const friends = new Map();
  function nameTag(text) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 96;
    const d = c.getContext('2d');
    d.font = 'bold 48px system-ui, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle';
    const w = Math.min(376, d.measureText(text).width + 40);
    d.fillStyle = '#1d3428cc'; d.fillRect(192-w/2, 14, w, 68);
    d.fillStyle = '#ffffff'; d.fillText(text, 192, 50, 350);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest:false }));
    s.scale.set(2, .5, 1); s.position.y = 2.45; return s;
  }
  function drop(f) {
    f.group.removeFromParent();
    f.tag.material.map.dispose(); f.tag.material.dispose();
  }
  function showFriends(list, g, dt) {
    const here = g.room ? room?.scene : world;
    const seen = new Set();
    for (const p of list) {
      if (p.world !== g.world || p.room !== (g.room?.kind || null)) continue;
      seen.add(p.id);
      const look = p.skin + '|' + p.name;
      let f = friends.get(p.id);
      if (f && f.look !== look) { drop(f); f = null; }
      if (!f) {
        const group = new THREE.Group(), body = makeSkin(p.skin), tree = makeTreeForm(worlds[g.world] ? worlds[g.world].leaf : '#3f9950'), tag = nameTag(p.name);
        body.scale.setScalar(.92*(body.userData.size || 1));
        group.add(body, tree, tag); group.position.set(p.x, 0, -p.z);
        f = { group, body, tree, tag, look, face:Math.PI, jump:0 }; friends.set(p.id, f);
      }
      if (f.group.parent !== here) { here.add(f.group); f.group.position.set(p.x, 0, -p.z); }
      // плавно догоняем, но не срезаем путь сквозь стены
      const from = { x:f.group.position.x, z:-f.group.position.z }, k = Math.min(1, dt*10);
      const to = { x:from.x + (p.x-from.x)*k, z:from.z + (p.z-from.z)*k };
      if (!g.room) { pushOut(to, .38); if (!clear(from, to) || Math.hypot(p.x-from.x, p.z-from.z) > 6) Object.assign(to, { x:p.x, z:p.z }); }
      f.group.position.set(to.x, 0, -to.z);
      if (p.vx || p.vz) { const want = Math.atan2(p.vx, -p.vz); f.face += Math.atan2(Math.sin(want-f.face), Math.cos(want-f.face)) * Math.min(1, dt*12); }
      f.jump = p.air ? Math.min(.99, f.jump + dt/.7) : 0;
      f.body.position.y = Math.sin(f.jump*Math.PI)*1.3; f.body.rotation.set(0, f.face, 0);
      walk(f.body, time + p.x, p.moving && !p.air);
      f.body.userData.arms.forEach((a,i) => a.rotation.z = (i ? 1 : -1)*(p.air ? 2.3 : .22));
      if (p.dance) dance(f.body, time);
      f.body.visible = !p.tree; f.tree.visible = p.tree;
    }
    for (const [key, f] of friends) if (!seen.has(key)) { drop(f); friends.delete(key); }
  }

  // Точка мира -> точка на экране.
  function screen(x, y, z) {
    const v = new THREE.Vector3(x, y, -z).project(camera);
    return { x:(v.x+1)/2*innerWidth, y:(1-v.y)/2*innerHeight, on: v.z < 1 && Math.abs(v.x) < .92 && Math.abs(v.y) < .88 };
  }
  return { build, render, screen, setSkin, celebrate:() => { rainTime = 3.5; }, camera };
}
