// Комната для игры с друзьями: кто в ней, где стоит, кто первым спас медвежат.
// У каждого свои ключи, клетки, жизни и брат: по сети передаётся только то, что видно.
import { worlds, skins, bounds, rooms } from './config.js';

export const MAX_PLAYERS = 10;
// Supabase бесплатно пропускает 100 сообщений в секунду, и каждое считается за всех получателей.
export const sendEvery = players => Math.max(.2, players*players/80);
const KEEPALIVE = 4, GONE_AFTER = 13;

export const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 16);
const num = (v, lim) => Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0;

export function createParty(net, { clock = () => performance.now()/1000, emit = () => {}, random = Math.random, wait = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  const players = new Map(), id = Math.floor(random()*1e12).toString(36);
  let code = null, sent = '', sentAt = -99, winner = null, announced = false, racing = null;
  const heard = new Set();   // кто отозвался: чтобы знать, что комната полна

  function receive(event, m) {
    if (!code || !m || typeof m.id !== 'string' || m.id === id) return;
    const now = clock(), known = players.get(m.id);
    if (event === 'state') heard.add(m.id);
    if (event === 'bye') { heard.delete(m.id); if (players.delete(m.id)) emit('left', known.name); return; }
    if (event === 'hello') { sentAt = -99; sent = ''; return; }   // новенькому: сразу показаться
    if (event === 'start') { if (worlds[m.world]) { winner = null; announced = false; racing = m.world; emit('start', m.world); } return; }
    if (event === 'done') { if (!winner) { winner = cleanName(m.name); emit('winner', winner); } return; }
    if (event !== 'state' || !worlds[m.world]) return;
    if (!known && players.size >= MAX_PLAYERS - 1) return;
    players.set(m.id, {
      id:m.id, name:cleanName(m.name) || 'Медведь', skin:skins.some(s => s.id === m.skin) ? m.skin : 'classic',
      x:num(m.x, bounds.x), z:num(m.z, bounds.z2), vx:num(m.vx, 8), vz:num(m.vz, 8),
      air:!!m.air, tree:!!m.tree, dance:!!m.dance, room:m.room === 'party' || m.room === 'cave' ? m.room : null,
      world:m.world, cubs:Math.round(num(m.cubs, 5)), seen:now
    });
    if (!known) emit('joined', players.get(m.id).name);
  }

  function leave() {
    if (code) net.send('bye', { id });
    code = null; players.clear(); heard.clear(); net.leave(); racing = null; sent = ''; sentAt = -99; winner = null; announced = false;
  }

  return {
    id, players, leave, receive,
    get code() { return code; },
    get winner() { return winner; },
    async create() {
      for (let i = 0; i < 4; i++) {
        const c = String(1000 + Math.floor(random()*9000));
        leave(); code = c;
        if (!await net.join(c, receive)) { leave(); return 'offline'; }
        net.send('hello', { id }); await wait(1500);
        if (!players.size) return 'ok';   // комната свободна
      }
      leave(); return 'offline';
    },
    async join(c) {
      leave(); code = c;
      if (!await net.join(c, receive)) { leave(); return 'offline'; }
      net.send('hello', { id }); await wait(3000);
      if (!players.size) { leave(); return 'empty'; }
      if (heard.size >= MAX_PLAYERS) { leave(); return 'full'; }
      return 'ok';
    },
    // вызывается часто; сам решает, пора ли отправлять
    tick(me) {
      if (!code) return;
      const now = clock();
      for (const [key, p] of players) if (now - p.seen > GONE_AFTER) { players.delete(key); emit('left', p.name); }
      if (!me) return;
      const state = { ...me, id, x:Math.round(me.x*100)/100, z:Math.round(me.z*100)/100 };
      const text = JSON.stringify(state), age = now - sentAt;
      if (age >= sendEvery(players.size + 1) && (text !== sent || age >= KEEPALIVE)) { net.send('state', state); sent = text; sentAt = now; }
    },
    start(world) { winner = null; announced = false; racing = world; net.send('start', { id, world }); emit('start', world); },
    // все мои клетки открыты
    finished(name, world) {
      if (!code || announced || world !== racing) return;
      announced = true; net.send('done', { id, name });
      if (!winner) { winner = name; emit('winner', name); }
    },
    again() { announced = false; },
    // где сейчас показывать друзей (между сообщениями продолжаем их движение)
    others() {
      const now = clock(), limit = sendEvery(players.size + 1) + .15;
      return [...players.values()].map(p => {
        const t = Math.min(limit, now - p.seen), inRoom = !!p.room;
        return { ...p,
          x:Math.max(-(inRoom ? rooms.half : bounds.x), Math.min(inRoom ? rooms.half : bounds.x, p.x + p.vx*t)),
          z:Math.max(0, Math.min(inRoom ? rooms.depth : bounds.z2, p.z + p.vz*t)),
          moving:!!(p.vx || p.vz) && now - p.seen < limit };
      });
    }
  };
}
