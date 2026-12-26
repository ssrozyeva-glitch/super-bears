// Правила игры. Здесь нет графики: этот файл решает, что происходит.
import { worlds, skins, houses, lava, finalLava, petalSpots, secretRock, rooms, chestCoins, bounds, secrets, GOLD_REWARD, RAIN_REWARD, GROW_TIME, MUSHROOM_WAIT, DANCE_TIME } from './config.js';
import { pushOut, clear, waypoint, BROTHER_R } from './path.js';

export const SPEED = 5, JUMP_TIME = .8, BROTHER_SPEED = 1.15;
export const CATCH_R = 1.2, BEE_R = .8, KEY_R = 1.1, CAGE_R = 1.6;
const SAFE_SPOTS = [[0,2],[0,9],[0,16],[0,22],[0,28],[0,36],[0,42],[0,47]];
const dist = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
export const LAVA_HITS = 3, STUN_TIME = 2.5, PETAL_R = 1.1, CURE_R = 2.2;
const inLava = (a, l) => a.x > l.x1 && a.x < l.x2 && a.z > l.z1 && a.z < l.z2;
export const BEAR_R = .38;
export const GIANT_R = .65;   // большой медведь всё ещё проходит в дверь
const DOORS = [{ ...houses.find(h => h.party), kind:'party' }, { ...secretRock, kind:'cave' }];

export function createGame(data, emit = () => {}) {
  const g = { world:'town', data, over:false };

  g.reset = (world = g.world) => {
    g.world = world;
    const w = worlds[world];
    g.p = { x:0, z:2, lives:3, tree:false, jt:0, air:false, inv:3, dying:0, moving:false, dirX:0, dirZ:1 };
    g.enemy = { x:2, z:31, moving:false, stun:0 };
    g.bees = [[-3,10,0],[4,21,2],[-5,33,4]].map(([x,z,t]) => ({ x, z, t, bite:0 }));
    g.cages = w.cages.map(([x,z],i) => ({ x, z, i, open:false }));
    g.keys = w.keys.map(([x,z],i) => ({ x, z, i, got:false }));
    g.over = false;
    g.room = null;
    g.final = null;      // null → 'fight' → 'petals' → 'cured'
    g.hits = 0;
    g.petals = [];
    g.goldKey = false;                // золотой ключ у медведя
    g.grow = 0; g.shroomWait = 0;     // волшебный гриб
    g.onRainbow = false; g.danced = 0; g.near = {};
    emit('start', w);
  };

  g.lavas = () => g.final === 'fight' ? [lava, finalLava] : [lava];

  // «Начать заново». В финале клетки и успехи в бою сохраняются.
  g.retry = () => {
    if (!g.final) return g.reset();
    Object.assign(g.p, { x:0, z:12, lives:3, tree:false, air:false, jt:0, inv:3, dying:0 });
    Object.assign(g.enemy, { x:0, z:36, moving:false, stun:0 });
    g.over = false;
    g.room = null;
    g.grow = 0;
    emit('retry');
  };

  function startFinal() {
    g.final = 'fight';
    // брат появляется по другую сторону ямы
    Object.assign(g.enemy, { x:0, z:g.p.z > (finalLava.z1+finalLava.z2)/2 ? 8 : 38, moving:false, stun:0 });
    g.p.inv = 3;
    if (inLava(g.p, finalLava)) g.p.z = finalLava.z1 - 1.5;
    emit('final');
  }

  // Ближайшая цель: несобранный ключ или клетка, ключ от которой уже есть.
  g.target = () => {
    if (g.final === 'fight') {
      // встать так, чтобы яма оказалась между медведем и братом
      const south = g.enemy.z > (finalLava.z1+finalLava.z2)/2;
      return { x:0, z:south ? finalLava.z1-2 : finalLava.z2+2, i:0, kind:'trap' };
    }
    if (g.final === 'petals') {
      const left = g.petals.filter(f => !f.got).sort((a,b) => dist(g.p,a) - dist(g.p,b));
      return left[0] ? { ...left[0], i:0, kind:'petal' } : { x:g.enemy.x, z:g.enemy.z, i:0, kind:'cure' };
    }
    if (g.final === 'cured') return null;
    const list = [];
    g.cages.forEach(c => {
      if (c.open) return;
      list.push(g.keys[c.i].got ? { ...c, kind:'cage' } : { ...g.keys[c.i], kind:'key' });
    });
    return list.sort((a,b) => dist(g.p,a) - dist(g.p,b))[0] || null;
  };

  // Комната: войти через дверь, выйти через дверь.
  function enter(door) {
    g.room = { kind:door.kind, door, told:false };
    g.onRainbow = false;
    Object.assign(g.p, { x:0, z:1.6, tree:false, air:false, jt:0, dance:false, moving:false, dirX:0, dirZ:1 });
    emit('enter', door.kind);
  }
  function leave() {
    const d = g.room.door;
    g.room = null;
    Object.assign(g.p, { x:d.x, z:d.z-d.d/2-1.4, air:false, jt:0, dance:false, inv:2.5, dirX:0, dirZ:-1 });
    emit('leave');
  }
  function updateRoom(dt, dx, dz) {
    const p = g.p;
    p.moving = Math.hypot(dx,dz) > .05;
    if (p.moving) { p.dance = false; p.dirX = dx; p.dirZ = dz; }
    p.x = Math.max(-rooms.half, Math.min(rooms.half, p.x + dx*SPEED*dt));
    p.z = Math.max(0, Math.min(rooms.depth, p.z + dz*SPEED*dt));
    if (p.air) { p.jt += dt; if (p.jt >= p.jumpT) { p.air = false; p.jt = 0; } }
    if (g.room.kind === 'party') {
      const t = rooms.trampoline;
      if (!p.air && dist(p,t) < t.r) { Object.assign(p, { air:true, jt:0, jumpT:1.1, jumpH:2.8, dance:false }); emit('bounce'); }
    } else {
      const c = rooms.chest;
      // сундук твёрдый: медведь останавливается перед ним
      if (dist(p,c) < 2) { const d = dist(p,c) || 1; p.x = c.x + (p.x-c.x)/d*2; p.z = c.z + (p.z-c.z)/d*2; }
      if (dist(p,c) < 2.4 && !g.room.told) {
        g.room.told = true;
        const got = (g.data.chests ||= []);
        if (got.includes(g.world)) emit('chestEmpty');
        else { got.push(g.world); g.data.coins += chestCoins[g.world]; emit('chest', chestCoins[g.world]); }
      }
    }
    if (p.z < .5 && Math.abs(p.x) < 1) leave();
  }
  g.toggleDance = () => {
    const can = g.room ? g.room.kind === 'party' : g.onRainbow && !g.over && !g.p.dying;
    if (can && !g.p.air) { g.p.dance = !g.p.dance; g.p.tree = false; g.danced = 0; emit('dance', g.p.dance); }
  };

  // Купить (если ещё не куплен) и надеть скин. Возвращает, сколько монет не хватает,
  // или 'locked', если скин ещё закрыт.
  g.wear = id => {
    const skin = skins.find(s => s.id === id), owned = (g.data.skins ||= ['classic']);
    if (skin.needsWin && !g.data.wins) return 'locked';
    if (!owned.includes(id)) {
      if (g.data.coins < skin.price) return skin.price - g.data.coins;
      g.data.coins -= skin.price; owned.push(id);
    }
    g.data.skin = id;
    emit('skin', id);
    return 0;
  };

  g.safeSpot = () => {
    const danger = [g.enemy, ...g.bees];
    const clear = ([x,z]) => Math.min(...danger.map(d => dist({x,z}, d)));
    // ближайшее к месту гибели место, где брат далеко и пчёл рядом нет
    const ok = SAFE_SPOTS.filter(([x,z]) => !(g.final === 'fight' && z > finalLava.z1-1 && z < finalLava.z2+1) && dist({x,z}, g.enemy) > 14 && clear([x,z]) > 4);
    // сначала места позади (ближе к старту), среди них — самое близкое
    ok.sort((a,b) => (a[1] > g.p.z) - (b[1] > g.p.z) || Math.abs(a[1]-g.p.z) - Math.abs(b[1]-g.p.z));
    return ok[0] || [...SAFE_SPOTS].sort((a,b) => clear(b) - clear(a))[0];
  };

  // Секреты: золотой ключ и сундук, гриб, радуга.
  function updateSecrets(dt) {
    const p = g.p, d = g.data;
    const opened = (d.golden || []).includes(g.world);
    if (!opened && !g.goldKey && !p.tree && dist(p, secrets.goldKey) < KEY_R) { g.goldKey = true; emit('goldKey'); }
    const atChest = !p.tree && dist(p, secrets.goldChest) < 1.6;
    if (atChest && !g.near.chest) {
      if (opened) emit('chestEmpty');
      else if (!g.goldKey) emit('goldLocked');
      else { (d.golden ||= []).push(g.world); d.coins += GOLD_REWARD; g.goldKey = false; emit('goldChest', GOLD_REWARD); }
    }
    g.near.chest = atChest;

    if (g.grow > 0) {
      g.grow -= dt;
      if (g.grow <= 0) { g.grow = 0; g.shroomWait = MUSHROOM_WAIT; emit('shrink'); }
    } else if (g.shroomWait > 0) g.shroomWait -= dt;
    else if (!p.tree && dist(p, secrets.mushroom) < 1) { g.grow = GROW_TIME; pushOut(p, GIANT_R); emit('grow'); }

    const on = dist(p, secrets.rainbow) < 1.5;
    if (on !== g.onRainbow) { g.onRainbow = on; if (!on) { p.dance = false; g.danced = 0; } emit('spot', on); }
    if (on && p.dance) {
      const before = g.danced; g.danced += dt;
      if (before < DANCE_TIME && g.danced >= DANCE_TIME) {
        if ((d.rainbow || []).includes(g.world)) emit('rainEmpty');
        else { (d.rainbow ||= []).push(g.world); d.coins += RAIN_REWARD; emit('rain', RAIN_REWARD); }
      }
    }
  }

  function hurt(cause) {
    const p = g.p;
    p.lives--; p.tree = false; p.dance = false;
    if (g.grow > 0) { g.grow = 0; g.shroomWait = MUSHROOM_WAIT; }
    emit('hurt', cause);
    if (p.lives <= 0) { g.over = true; emit('over'); return; }
    if (cause === 'bee') p.inv = 1.8;           // укус: остаёмся на месте
    else { p.dying = 1.3; p.inv = 1.3; }        // брат и лава: возрождение
  }

  g.jump = () => { if (!g.over && !g.p.dying && !g.p.air) { Object.assign(g.p, { air:true, jt:0, jumpT:JUMP_TIME, jumpH:1.7, tree:false, dance:false }); g.danced = 0; emit('jump'); } };
  g.toggleTree = () => { if (!g.room && !g.over && !g.p.dying && !g.p.air) { g.p.tree = !g.p.tree; emit('tree', g.p.tree); } };

  g.update = (dt, dx, dz) => {
    if (g.over) return;
    const p = g.p, e = g.enemy;
    if (g.room) {
      const k = Math.hypot(dx,dz); if (k > 1) { dx /= k; dz /= k; }
      return updateRoom(dt, dx, dz);   // снаружи всё замирает
    }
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
      p.dance = false; g.danced = 0;
      p.dirX = dx; p.dirZ = dz;
    }
    p.x = Math.max(-bounds.x, Math.min(bounds.x, p.x + dx*SPEED*dt));
    p.z = Math.max(bounds.z1, Math.min(bounds.z2, p.z + dz*SPEED*dt));
    pushOut(p, g.grow > 0 ? GIANT_R : BEAR_R);
    const door = DOORS.find(d => Math.abs(p.x-d.x) < d.w/2-.3 && p.z > d.z-d.d/2+.6 && p.z < d.z+d.d/2);
    if (door) return enter(door);
    if (p.air) { p.jt += dt; if (p.jt >= p.jumpT) { p.air = false; p.jt = 0; } }
    if (p.inv > 0) p.inv -= dt;

    g.keys.forEach(k => { if (!k.got && !p.tree && dist(p,k) < KEY_R && clear(p,k)) { k.got = true; emit('key', k); } });
    g.cages.forEach(c => {
      if (c.open || !g.keys[c.i].got || p.tree || dist(p,c) >= CAGE_R || !clear(p,c)) return;
      c.open = true;
      g.data.bears++;
      const mults = [1,1.25,1.5,1.75,2];
      const reward = Math.round(worlds[g.world].reward * mults[Math.min(g.data.rebirth,4)]);
      g.data.coins += reward;
      emit('rescue', reward);
      if (g.cages.every(x => x.open)) startFinal();
    });

    updateSecrets(dt);

    // Пчёлы кружат на месте и не преследуют.
    g.bees.forEach(b => {
      b.t += dt;
      b.x += Math.sin(b.t*.7)*dt*.25;
      b.z += Math.cos(b.t*.8)*dt*.25;
      if (b.bite > 0) b.bite -= dt;
      // Игроку за брата пчёлы не страшны.
      if (g.data.skin !== 'brother' && !(g.grow > 0) && !p.tree && p.inv <= 0 && dist(p,b) < BEE_R) { b.bite = .6; hurt('bee'); }
    });
    if (g.over) return;

    if (g.final === 'petals') {
      g.petals.forEach(f => { if (!f.got && !p.tree && dist(p,f) < PETAL_R) { f.got = true; emit('petal', g.petals.filter(x => x.got).length); } });
      if (g.petals.every(f => f.got) && !p.tree && dist(p,e) < CURE_R) {
        g.final = 'cured'; g.data.wins++; emit('win');
      }
    } else if (g.final !== 'cured') {
      if (e.stun > 0) {                       // брат обжёгся и приходит в себя
        e.stun -= dt;
        if (e.stun <= 0) { e.x = 0; e.z = p.z > 24 ? 6 : 40; emit('brotherBack'); }
      } else {
        // Брат идёт к медведю, дерево он не замечает. Дома он обходит или заходит в дверь.
        e.moving = !p.tree && dist(p,e) > 1;
        if (e.moving) {
          const to = waypoint(e, p), ex = to.x-e.x, ez = to.z-e.z, ed = Math.hypot(ex,ez);
          if (ed > .01) {
            const step = Math.min(BROTHER_SPEED*dt, ed);
            e.x += ex/ed*step; e.z += ez/ed*step; e.dirX = ex/ed; e.dirZ = ez/ed;
            pushOut(e, BROTHER_R);
          }
        }
        if (g.final === 'fight' && g.lavas().some(l => inLava(e,l))) {
          g.hits++; e.moving = false;
          if (g.hits >= LAVA_HITS) {
            g.final = 'petals'; e.x = 0; e.z = 31; e.stun = 0;
            g.petals = petalSpots.map(([x,z]) => ({ x, z, got:false }));
            emit('defeated');
          } else { e.stun = STUN_TIME; emit('brotherLava', g.hits); }
          return;
        }
        if (!p.tree && p.inv <= 0 && dist(p,e) < CATCH_R && clear(e,p)) { hurt('brother'); return; }
      }
    }

    // Лава: в прыжке не опасна.
    if (!p.air && p.inv <= 0 && g.lavas().some(l => inLava(p,l))) hurt('lava');
  };

  g.reset('town');
  return g;
}
