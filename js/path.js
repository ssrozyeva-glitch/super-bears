// Как ходить вокруг стен: нужно брату (он тоже не проходит сквозь стены).
import { houses, secretRock, wallsOf, bounds } from './config.js';

export const walls = [...houses, secretRock].flatMap(wallsOf);
export const BROTHER_R = .7;   // меньше половины дверного проёма, поэтому брат заходит в дома

const gap = (x, z) => Math.min(...walls.map(([a,b,c,d]) => Math.hypot(x - Math.max(a, Math.min(b,x)), z - Math.max(c, Math.min(d,z)))));

// Можно ли пройти (или достать) по прямой, не задев стену.
export function clear(a, b, r = .01) {
  const n = Math.ceil(Math.hypot(b.x-a.x, b.z-a.z) / .15);
  for (let i = 1; i <= n; i++) if (gap(a.x + (b.x-a.x)*i/n, a.z + (b.z-a.z)*i/n) < r) return false;
  return true;
}

// Выталкивает из стен (и помогает скользить вдоль них).
export function pushOut(p, r) {
  for (const [x1,x2,z1,z2] of walls) {
    const nx = Math.max(x1, Math.min(x2, p.x)), nz = Math.max(z1, Math.min(z2, p.z));
    const dx = p.x-nx, dz = p.z-nz, d = Math.hypot(dx,dz);
    if (d > 0 && d < r) { p.x = nx + dx/d*r; p.z = nz + dz/d*r; }
  }
}

// Сетка проходимых клеток, считается один раз.
const STEP = .2, X0 = -bounds.x - .6, Z0 = bounds.z1 - 1;
const W = Math.round(-2*X0/STEP) + 1, H = Math.round((bounds.z2 + 1 - Z0)/STEP) + 1;
let open;
const point = i => ({ x:X0 + (i%W)*STEP, z:Z0 + Math.floor(i/W)*STEP });
function cell(p) {
  const cx = Math.round((p.x-X0)/STEP), cz = Math.round((p.z-Z0)/STEP);
  // ближайшая свободная клетка (цель может стоять вплотную к стене)
  for (let r = 0; r < 8; r++) {
    let best = -1, bd = 1e9;
    for (let x = cx-r; x <= cx+r; x++) for (let z = cz-r; z <= cz+r; z++) {
      if (x < 0 || z < 0 || x >= W || z >= H || !open[z*W+x]) continue;
      const q = point(z*W+x), d = Math.hypot(q.x-p.x, q.z-p.z);
      if (d < bd && clear(q, p)) { bd = d; best = z*W+x; }
    }
    if (best >= 0) return best;
  }
  return -1;
}

// Куда шагать из from, чтобы прийти в to: прямо или в обход.
export function waypoint(from, to) {
  if (clear(from, to, BROTHER_R - .02)) return to;
  open ||= Uint8Array.from({ length:W*H }, (_,i) => { const q = point(i); return gap(q.x, q.z) >= BROTHER_R ? 1 : 0; });
  const start = cell(from), goal = cell(to);
  if (start < 0 || goal < 0) return to;
  // поиск идёт от цели, поэтому next[клетка] — это следующий шаг к ней
  const next = new Int32Array(W*H).fill(-1); next[goal] = goal;
  const queue = [goal];
  for (let n = 0; n < queue.length && next[start] < 0; n++) {
    const i = queue[n], x = i%W;
    for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const j = i + dz*W + dx;
      if (x+dx < 0 || x+dx >= W || j < 0 || j >= W*H || next[j] >= 0 || !open[j]) continue;
      if (dx && dz && !(open[i+dx] && open[i+dz*W])) continue;   // не срезать углы
      next[j] = i; queue.push(j);
    }
  }
  if (next[start] < 0) return to;
  // самая дальняя точка пути, видная по прямой
  let i = next[start], best = point(i);
  while (i !== goal) {
    i = next[i];
    const q = point(i);
    if (!clear(from, q, BROTHER_R - .02)) break;
    best = q;
  }
  return best;
}
