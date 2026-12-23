// Правила игры. Здесь нет графики: этот файл решает, что происходит.
import { worlds, houses, wallsOf, lava, bounds } from './config.js';

export const SPEED = 5, JUMP_TIME = .8, BROTHER_SPEED = 1.15;
export const CATCH_R = 1.2, BEE_R = .8, KEY_R = 1.1, CAGE_R = 1.6;
const SAFE_SPOTS = [[0,2],[0,9],[0,16],[0,22],[0,28],[0,36],[0,42],[0,47]];
const dist = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
export const BEAR_R = .38;
const walls = houses.flatMap(wallsOf);
// Выталкивает медведя из стен (и помогает скользить вдоль них).
function pushOut(p) {
  for (const [x1,x2,z1,z2] of walls) {
    const nx = Math.max(x1, Math.min(x2, p.x)), nz = Math.max(z1, Math.min(z2, p.z));
    const dx = p.x-nx, dz = p.z-nz, d = Math.hypot(dx,dz);
    if (d > 0 && d < BEAR_R) { p.x = nx + dx/d*BEAR_R; p.z = nz + dz/d*BEAR_R; }
  }
}

export function createGame(data, emit = () => {}) {
  const g = { world:'town', data, over:false };

  g.reset = (world = g.world) => {
    g.world = world;
    const w = worlds[world];
    g.p = { x:0, z:2, lives:3, tree:false, jt:0, air:false, inv:3, dying:0, moving:false, dirX:0, dirZ:1 };
    g.enemy = { x:2, z:31, moving:false };
    g.bees = [[-3,10,0],[4,21,2],[-5,33,4]].map(([x,z,t]) => ({ x, z, t, bite:0 }));
    g.cages = w.cages.map(([x,z],i) => ({ x, z, i, open:false }));
    g.keys = w.keys.map(([x,z],i) => ({ x, z, i, got:false }));
    g.over = false;
    emit('start', w);
  };

  // Ближайшая цель: несобранный ключ или клетка, ключ от которой уже есть.
  g.target = () => {
    const list = [];
    g.cages.forEach(c => {
      if (c.open) return;
      list.push(g.keys[c.i].got ? { ...c, kind:'cage' } : { ...g.keys[c.i], kind:'key' });
    });
    return list.sort((a,b) => dist(g.p,a) - dist(g.p,b))[0] || null;
  };

  g.safeSpot = () => {
    const danger = [g.enemy, ...g.bees];
    const clear = ([x,z]) => Math.min(...danger.map(d => dist({x,z}, d)));
    // ближайшее к месту гибели место, где брат далеко и пчёл рядом нет
    const ok = SAFE_SPOTS.filter(([x,z]) => dist({x,z}, g.enemy) > 14 && clear([x,z]) > 4);
    // сначала места позади (ближе к старту), среди них — самое близкое
    ok.sort((a,b) => (a[1] > g.p.z) - (b[1] > g.p.z) || Math.abs(a[1]-g.p.z) - Math.abs(b[1]-g.p.z));
    return ok[0] || [...SAFE_SPOTS].sort((a,b) => clear(b) - clear(a))[0];
  };

  function hurt(cause) {
    const p = g.p;
    p.lives--; p.tree = false;
    emit('hurt', cause);
    if (p.lives <= 0) { g.over = true; emit('over'); return; }
    if (cause === 'bee') p.inv = 1.8;           // укус: остаёмся на месте
    else { p.dying = 1.3; p.inv = 1.3; }        // брат и лава: возрождение
  }

  g.jump = () => { if (!g.over && !g.p.dying && !g.p.air) { g.p.air = true; g.p.jt = 0; g.p.tree = false; emit('jump'); } };
  g.toggleTree = () => { if (!g.over && !g.p.dying && !g.p.air) { g.p.tree = !g.p.tree; emit('tree', g.p.tree); } };

  g.update = (dt, dx, dz) => {
    if (g.over) return;
    const p = g.p, e = g.enemy;
    if (p.dying > 0) {
      p.dying -= dt;
      if (p.dying <= 0) {
        const [x,z] = g.safeSpot();
        Object.assign(p, { x, z, dying:0, inv:3, air:false, jt:0, moving:false });
        emit('respawn');
      }
      return;
    }
    const m = Math.hypot(dx,dz);
    if (m > 1) { dx /= m; dz /= m; }
    p.moving = m > .05;
    if (p.moving) {
      if (p.tree) { p.tree = false; emit('tree', false); }
      p.dirX = dx; p.dirZ = dz;
    }
    p.x = Math.max(-bounds.x, Math.min(bounds.x, p.x + dx*SPEED*dt));
    p.z = Math.max(bounds.z1, Math.min(bounds.z2, p.z + dz*SPEED*dt));
    pushOut(p);
    if (p.air) { p.jt += dt; if (p.jt >= JUMP_TIME) { p.air = false; p.jt = 0; } }
    if (p.inv > 0) p.inv -= dt;

    g.keys.forEach(k => { if (!k.got && !p.tree && dist(p,k) < KEY_R) { k.got = true; emit('key', k); } });
    g.cages.forEach(c => {
      if (c.open || !g.keys[c.i].got || p.tree || dist(p,c) >= CAGE_R) return;
      c.open = true;
      g.data.bears++;
      const mults = [1,1.25,1.5,1.75,2];
      const reward = Math.round(worlds[g.world].reward * mults[Math.min(g.data.rebirth,4)]);
      g.data.coins += reward;
      emit('rescue', reward);
      if (g.cages.every(x => x.open)) { g.data.wins++; emit('win'); }
    });

    // Пчёлы кружат на месте и не преследуют.
    g.bees.forEach(b => {
      b.t += dt;
      b.x += Math.sin(b.t*.7)*dt*.25;
      b.z += Math.cos(b.t*.8)*dt*.25;
      if (b.bite > 0) b.bite -= dt;
      if (!p.tree && p.inv <= 0 && dist(p,b) < BEE_R) { b.bite = .6; hurt('bee'); }
    });
    if (g.over) return;

    // Брат идёт к медведю, дерево он не замечает.
    const ex = p.x-e.x, ez = p.z-e.z, ed = Math.hypot(ex,ez);
    e.moving = !p.tree && ed > 1;
    if (e.moving) { e.x += ex/ed*BROTHER_SPEED*dt; e.z += ez/ed*BROTHER_SPEED*dt; }
    if (!p.tree && p.inv <= 0 && dist(p,e) < CATCH_R) { hurt('brother'); return; }

    // Лава: в прыжке не опасна.
    if (!p.air && p.x < lava.x2 && p.z > lava.z1 && p.z < lava.z2 && p.inv <= 0) hurt('lava');
  };

  g.reset('town');
  return g;
}
