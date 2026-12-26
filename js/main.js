// Связывает правила, картинку, интерфейс и управление.
import { worlds, skins, supabase } from './config.js';
import { createRating, LOGIN_RULE, cleanLogin } from './rating.js';
import { createSync } from './sync.js';
import { createNet } from './net.js';
import { createParty, cleanName, MAX_PLAYERS } from './multi.js';
import { portrait } from './skins.js';
import { createGame, SPEED as speed } from './game.js';
import { createScene, KEY_COLORS } from './scene.js';

const $ = id => document.getElementById(id);
const SK = 'superBears07';   // тот же ключ, что и раньше: прогресс не теряется
let data = { coins:0, bears:0, wins:0, rebirth:0, worlds:['town'], chests:[], skins:['classic'], skin:'classic', name:'Игрок' };
try { data = { ...data, ...JSON.parse(localStorage.getItem(SK) || '{}') }; } catch {}
const rating = createRating(supabase);
const sync = createSync(rating);
let sending = 0, saving = 0, reloading = false;
const save = () => {
  if (reloading) return;   // не затираем прогресс, только что загруженный из аккаунта
  try { localStorage.setItem(SK, JSON.stringify(data)); } catch {}
  if (rating.login) {
    sync.changed(); clearTimeout(saving);
    saving = setTimeout(() => sync.push(data).then(() => accountNote('Прогресс сохранён в аккаунте'), () => accountNote('Пока не получилось сохранить в аккаунт, попробуем позже')), 1500);
  }
  // в общий рейтинг попадают только те, кто сам нажал «Участвовать»
  if (data.online) { clearTimeout(sending); sending = setTimeout(() => rating.send(data.name, data).catch(() => {}), 1500); }
};
const reload = () => { reloading = true; location.reload(); };
const mults = [1,1.25,1.5,1.75,2], rebirthCosts = [500,1000,2000,4000];

let scene;
try { scene = createScene($('c')); }
catch (err) {
  const d = document.createElement('div'); d.id = 'error';
  d.textContent = 'Этот браузер не смог запустить 3D-графику. Обновите браузер или откройте игру на другом устройстве.';
  document.body.append(d);
  throw err;
}

let party, game, toast = 0, lives = 3, flash = 0;
function say(text, sec = 2.2) { $('msg').textContent = text; $('msg').classList.add('on'); toast = sec; }

const messages = { bee:'Пчела укусила! Минус жизнь', brother:'Брат поймал тебя! Минус жизнь', lava:'Ой, лава! Минус жизнь' };
function on(type, v) {
  if (!game) return;
  if (type === 'start') { setTreeButton(false); scene.build(game.world); $('retry').hidden = true; $('retry').textContent = 'Начать заново'; $('worldname').textContent = v.name; say('Найди ключи и спаси медвежат!', 3); }
  if (type === 'hurt') { say(messages[v], 2); flash = .45; navigator.vibrate?.(120); }
  if (type === 'respawn') say('Ты в безопасном месте', 1.8);
  if (type === 'over') { save(); $('retry').hidden = false; $('retry').textContent = 'Начать заново'; say('Жизни закончились. Попробуй ещё раз!', 1e9); }
  if (type === 'tree') say(v ? 'Ты превратился в дерево!' : 'Ты снова медведь!', 1.5);
  if (type === 'key') say('Ключ найден! Открой клетку того же цвета');
  if (type === 'rescue') { save(); say(`Медвежонок спасён! +${v} монет`); }
  if (type === 'win') { save(); $('retry').textContent = 'Играть ещё раз'; $('retry').hidden = false; say('Брат вылечен! Вы победили! Теперь за него можно играть в «Гардеробе»', 8); }
  if (type === 'final') say('Финал! Заманивай брата в лаву 3 раза', 5);
  if (type === 'brotherLava') say(`Брат в лаве! ${v} из 3`, 2.5);
  if (type === 'defeated') say('Брат побеждён! Собери 3 лепестка клус', 5);
  if (type === 'petal') say(v < 3 ? `Лепесток клус: ${v} из 3` : 'Все лепестки собраны! Отнеси их брату', 3);
  if (type === 'enter') { setTreeButton(v === 'party'); say(v === 'party' ? (data.bears ? 'Тусовка! Танцуй и прыгай на батуте' : 'Спаси медвежат, и они придут на тусовку') : 'Ты нашёл секрет!', 3.5); }
  if (type === 'leave') { setTreeButton(false); say('Ты снова в городе', 1.5); }
  if (type === 'chest') { save(); say(`Сундук с монетами! +${v}`, 3.5); }
  if (type === 'chestEmpty') say('Сундук уже пуст', 2);
  if (type === 'goldKey') say('Золотой ключ! Найди золотой сундук', 3.5);
  if (type === 'goldLocked') say('Сундук заперт. Где-то спрятан золотой ключ', 3.5);
  if (type === 'goldChest') { save(); say(`Золотой сундук открыт! +${v} монет`, 3.5); }
  if (type === 'grow') say('Волшебный гриб! Ты огромный, пчёлы не страшны', 3);
  if (type === 'shrink') say('Ты снова обычного размера', 1.8);
  if (type === 'spot') { setTreeButton(v); if (v) say('Здесь хочется танцевать!', 2.5); }
  if (type === 'rain') { save(); scene.celebrate(); say(`Дождь из монет! +${v}`, 3.5); }
  if (type === 'rainEmpty') say('Радуга уже отдала свои монеты', 2.5);
  if (type === 'skin') { save(); scene.setSkin(v); }
  if (type === 'start' || type === 'retry') party?.again();
  if (type === 'retry') { $('retry').hidden = true; say('Финал продолжается!', 2); }
}
const treeHTML = $('tree').innerHTML;
const danceHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M9 3v11.3A3.5 3.5 0 1 0 11 17.5V8h8v4.3a3.5 3.5 0 1 0 2 3.2V3z"/></svg><span>Танцевать</span>';
function setTreeButton(party) { $('tree').innerHTML = party ? danceHTML : treeHTML; }
const action = () => game.room || game.onRainbow ? game.toggleDance() : game.toggleTree();
scene.setSkin(data.skin);
game = createGame(data, on);
on('start', worlds[game.world]);

// окна
const open = () => [...document.querySelectorAll('.overlay')].some(o => !o.hidden);
document.querySelectorAll('.overlay .close').forEach(b => b.onclick = () => b.closest('.overlay').hidden = true);
$('worlds').onclick = () => {
  const box = $('worldcards'); box.textContent = '';
  for (const [id, w] of Object.entries(worlds)) {
    const unlocked = data.worlds.includes(id), d = document.createElement('div');
    d.className = 'card';
    d.innerHTML = `<b>${w.name}</b><p><small>${unlocked ? 'Открыт' : 'Цена: ' + w.price.toLocaleString('ru-RU') + ' монет'}</small></p><button>${unlocked ? 'Играть' : 'Купить'}</button>`;
    d.querySelector('button').onclick = () => {
      if (!unlocked) {
        if (data.coins < w.price) { $('worldModal').hidden = true; say(`Не хватает ${w.price - data.coins} монет`); return; }
        data.coins -= w.price; data.worlds.push(id); save();
      }
      $('worldModal').hidden = true; game.reset(id);
    };
    box.append(d);
  }
  $('worldModal').hidden = false;
};
function wardrobe(note = '') {
  const list = $('skincards'); list.textContent = '';
  $('skinnote').textContent = note || `У вас монет: ${data.coins}`;
  for (const s of skins) {
    const owned = data.skins.includes(s.id), on = data.skin === s.id, d = document.createElement('div');
    d.className = 'card skin';
    const locked = s.needsWin && !data.wins;
    const note2 = locked ? 'Откроется, когда вылечите брата' : s.id === 'brother' ? 'Пчёлы ему не страшны' : owned ? 'Уже ваш' : 'Цена: ' + s.price + ' монет';
    const label = locked ? 'Закрыт' : on ? 'Надет' : owned || !s.price ? 'Надеть' : 'Купить';
    d.innerHTML = `<img alt="" src="${portrait(s.id)}"><b>${s.name}</b><p><small>${note2}</small></p><button ${on || locked ? 'disabled' : ''}>${label}</button>`;
    d.querySelector('button').onclick = () => {
      const missing = game.wear(s.id);
      wardrobe(missing ? `Не хватает ${missing} монет` : '');
      $('money').textContent = data.coins;
    };
    list.append(d);
  }
  $('skinModal').hidden = false;
}
$('wardrobe').onclick = () => wardrobe();
async function leaders() {
  const box = $('leaderdata'), note = $('leadernote');
  note.textContent = 'Загружаю рейтинг…'; box.textContent = '';
  try {
    if (data.online) await rating.send(data.name, data);
    const rows = await rating.top();
    note.textContent = rows.length ? '' : 'В рейтинге пока никого. Будьте первым!';
    if (rows.length) table(rows);
  } catch {
    note.textContent = 'Общий рейтинг сейчас недоступен. Ниже только ваш результат.';
    table([{ name:data.name, wins:data.wins, bears:data.bears, coins:data.coins }]);
  }
}
function table(rows) {
  const t = document.createElement('table');
  const add = (tag, values) => {
    const tr = t.insertRow();
    for (const v of values) { const c = document.createElement(tag); c.textContent = v; tr.append(c); }
    return tr;
  };
  add('th', ['№','Игрок','Победы','Медведи','Монеты']);
  rows.forEach((r,i) => { const tr = add('td', [i+1, r.name, r.wins, r.bears, r.coins]); if (r.user_id && r.user_id === rating.id) tr.className = 'me'; });
  $('leaderdata').replaceChildren(t);
}
function joinForm() {
  $('join').textContent = data.online ? 'Сменить имя' : 'Участвовать';
  if (data.online) $('nick').value = data.name;
}
$('leader').onclick = () => { $('leaderModal').hidden = false; joinForm(); leaders(); };
$('joinform').onsubmit = async e => {
  e.preventDefault();
  const name = $('nick').value.trim();
  if (name.length < 2) { $('leadernote').textContent = 'Придумайте имя хотя бы из двух букв'; return; }
  $('join').disabled = true; $('nick').blur();
  try {
    await rating.send(name, data);
    data.name = name; data.online = true; save(); joinForm(); await leaders();
  } catch { $('leadernote').textContent = 'Не получилось записать в рейтинг. Проверьте интернет и попробуйте ещё раз.'; }
  $('join').disabled = false;
};
// игра с друзьями
party = createParty(createNet(supabase), { emit:(type, v) => {
  if (type === 'joined') say(`${v} теперь в комнате`, 2);
  if (type === 'left') say(`${v} вышел из комнаты`, 2);
  if (type === 'start') {
    $('friendsModal').hidden = true;
    if (data.worlds.includes(v)) { game.reset(v); say('Гонка началась! Кто первым спасёт всех медвежат?', 4); }
    else say(`Гонка идёт в мире «${worlds[v].name}». Сначала откройте его`, 5);
  }
  if (type === 'winner') say(`Победитель гонки: ${v}! Все медвежата спасены`, 5);
  friendsView();
} });
const roomName = () => cleanName($('mpname').value);
const cubs = () => game.cages.filter(c => c.open).length;
const me = () => {
  const p = game.p, moving = p.moving && !game.over && !p.dying && !document.hidden && !open();
  return { name:data.name, skin:data.skin, x:p.x, z:p.z, vx:moving ? Math.round(p.dirX*speed*10)/10 : 0, vz:moving ? Math.round(p.dirZ*speed*10)/10 : 0,
    air:p.air, tree:p.tree, dance:!!p.dance, room:game.room?.kind || null, world:game.world, cubs:cubs() };
};
function friendsView() {
  const inRoom = !!party.code;
  $('lobby').hidden = inRoom; $('inroom').hidden = !inRoom; $('players').hidden = !inRoom;
  if (!inRoom) return;
  $('roomcode').textContent = party.code;
  const list = [{ name:data.name + ' (вы)', cubs:cubs() }, ...party.players.values()];
  const lines = list.map(p => { const li = document.createElement('li'); li.textContent = `${p.name}: ${p.cubs}/${game.cages.length}`; return li; });
  $('roomlist').replaceChildren(...lines.map(l => l.cloneNode(true)));
  const head = document.createElement('li'); head.textContent = `Комната ${party.code}`; head.className = 'code';
  $('players').replaceChildren(head, ...lines);
}
const roomErrors = {
  offline:'Не получилось подключиться. Проверьте интернет',
  empty:'В этой комнате никого нет. Проверьте код',
  full:`В комнате уже ${MAX_PLAYERS} игроков`
};
function roomNote(text) { $('roomnote').textContent = text; }
async function enter(how) {
  const name = roomName();
  if (name.length < 2) return roomNote('Придумайте имя хотя бы из двух букв');
  data.name = name; save(); $('mpname').blur();
  const buttons = [$('create'), $('join-room')];
  buttons.forEach(b => b.disabled = true); roomNote('Подключаюсь…');
  let result = await how();
  // вошли в чужую комнату: переходим в тот же мир
  const host = party.players.values().next().value;
  if (result === 'ok' && host && host.world !== game.world) {
    if (data.worlds.includes(host.world)) game.reset(host.world);
    else { party.leave(); result = `Друзья играют в мире «${worlds[host.world].name}». Сначала откройте его в «Мирах»`; }
  }
  buttons.forEach(b => b.disabled = false);
  roomNote(result === 'ok' ? '' : roomErrors[result] || result);
  friendsView();
}
$('friends').onclick = () => {
  if (!$('mpname').value) $('mpname').value = data.name !== 'Игрок' ? data.name : rating.login || '';
  roomNote(''); friendsView(); $('friendsModal').hidden = false;
};
$('create').onclick = () => enter(() => party.create());
$('lobby').onsubmit = e => {
  e.preventDefault();
  const code = $('code').value.trim();
  if (!/^\d{4}$/.test(code)) return roomNote('Код комнаты — это 4 цифры');
  enter(() => party.join(code));
};
$('race').onclick = () => party.start(game.world);
$('leave').onclick = () => { party.leave(); friendsView(); roomNote('Вы вышли из комнаты'); };
addEventListener('pagehide', () => party.leave());
setInterval(() => {
  if (!party.code) return;
  party.tick(me());
  if (game.cages.every(c => c.open)) party.finished(data.name, game.world);
  friendsView();
}, 100);

// аккаунт
function accountNote(text) { $('accountnote').textContent = text; }
function accountView() {
  const name = rating.login;
  $('loginform').hidden = !!name; $('profile').hidden = !name;
  if (name) $('who').textContent = name;
}
const errors = {
  user_already_exists:'Такой логин уже занят. Придумайте другой или нажмите «Войти»',
  invalid_credentials:'Неверный логин или пароль',
  weak_password:'Пароль слишком простой. Придумайте подлиннее',
  over_request_rate_limit:'Слишком много попыток. Подождите несколько минут',
  confirm_on:'Аккаунты ещё не настроены: в Supabase нужно выключить Confirm email'
};
const failText = e => errors[e.code] || (e.status ? `Не получилось. Код ошибки: ${e.code || e.status}` : 'Нет связи с сервером. Проверьте интернет');
$('account').onclick = () => {
  accountView(); accountNote(rating.login ? 'Прогресс сохраняется сам' : '');
  $('accountModal').hidden = false;
};
$('loginform').onsubmit = async e => {
  e.preventDefault();
  const name = cleanLogin($('login').value), password = $('password').value, isNew = e.submitter?.id === 'register';
  if (!LOGIN_RULE.test(name)) return accountNote('Логин: от 3 до 15 букв или цифр, без пробелов');
  if (password.length < 6) return accountNote('Пароль: не меньше 6 знаков');
  const buttons = [...$('loginform').querySelectorAll('button')];
  buttons.forEach(b => b.disabled = true); accountNote('Подождите…');
  try {
    if (isNew) {
      if (data.name === 'Игрок') data.name = name;
      await sync.register(name, password, data);
      if (data.online) rating.send(data.name, data).catch(() => {});
      save(); accountView(); accountNote('Аккаунт создан, прогресс сохранён');
    } else if (await sync.login(name, password, data)) return reload();
    else { accountView(); accountNote('Вы вошли'); }
    $('password').value = '';
  } catch (err) { accountView(); accountNote(failText(err)); }
  buttons.forEach(b => b.disabled = false);
};
$('logout').onclick = async () => {
  clearTimeout(saving); $('logout').disabled = true; accountNote('Сохраняю…');
  try { await sync.logout(data); return reload(); }
  catch (err) { accountNote('Не получилось сохранить прогресс, поэтому вы остались в аккаунте. ' + failText(err)); }
  $('logout').disabled = false;
};
$('rebirth').onclick = () => {
  const n = data.rebirth + 1, el = $('rebirthdata');
  if (n > 4) el.innerHTML = '<b>Максимальный множитель x2.00 достигнут!</b>';
  else {
    const price = rebirthCosts[n-1];
    el.innerHTML = `<div class="card"><b>Перерождение ${n}</b><p>Множитель: x${mults[n].toFixed(2)}<br>Цена: ${price} монет</p><button>Переродиться</button></div>`;
    el.querySelector('button').onclick = () => {
      $('rebirthModal').hidden = true;
      if (data.coins < price) { say('Не хватает монет'); return; }
      data.coins -= price; data.rebirth = n; save(); say(`Новый множитель x${mults[n].toFixed(2)}`);
    };
  }
  $('rebirthModal').hidden = false;
};
$('retry').onclick = () => { if (game.final === 'cured') game.reset(); else game.retry(); };

// управление: по расположению клавиш, поэтому работает и в русской раскладке
const pressed = new Set();
let joy = { x:0, y:0 };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;   // в поле имени клавиши печатают буквы
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'Space' && !e.repeat && !open()) game.jump();
  pressed.add(e.code);
});
addEventListener('keyup', e => pressed.delete(e.code));
addEventListener('blur', () => { pressed.clear(); joyReset(); });
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); game.jump(); });
$('tree').addEventListener('pointerdown', e => { e.preventDefault(); action(); });
// нажатие кнопки с клавиатуры (Enter)
$('jump').addEventListener('click', e => { if (!e.detail) game.jump(); });
$('tree').addEventListener('click', e => { if (!e.detail) action(); });
const stick = $('stick'), nub = $('nub');
function joyMove(e) {
  const r = stick.getBoundingClientRect(), x = e.clientX - r.left - r.width/2, y = e.clientY - r.top - r.height/2;
  const k = Math.min(1, 48/(Math.hypot(x,y) || 1));
  joy = { x:x*k/48, y:y*k/48 };
  nub.style.transform = `translate(${joy.x*36}px,${joy.y*36}px)`;
}
function joyReset() { joy = { x:0, y:0 }; nub.style.transform = ''; }
stick.onpointerdown = e => { stick.setPointerCapture(e.pointerId); joyMove(e); };
stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) joyMove(e); };
stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = joyReset;
const axis = (a, b) => (pressed.has(a) || pressed.has(b)) ? 1 : 0;

function hud() {
  const p = game.p, e = game.enemy;
  if (game.room) {
    $('warn').classList.remove('on'); $('pointer').style.display = 'none'; $('bite').style.display = 'none';
    $('goal').textContent = 'Выход — через дверь позади';
    $('goal').style.setProperty('--goal', '#ffb000');
    $('money').textContent = data.coins;
    return;
  }
  if (p.lives !== lives) { [...$('hearts').children].forEach((h,i) => h.classList.toggle('lost', i >= p.lives)); lives = p.lives; }
  const set = (id, v) => { if ($(id).textContent !== String(v)) $(id).textContent = v; };
  set('keys', `${game.keys.filter(k => k.got).length}/${game.keys.length}`);
  set('bears', data.bears); set('money', data.coins); set('mult', mults[Math.min(data.rebirth,4)].toFixed(2));
  const t = game.target();
  const meters = t ? Math.round(Math.hypot(t.x-p.x, t.z-p.z)) : 0;
  const petalsGot = game.petals.filter(f => f.got).length;
  set('goal', !t ? 'Брат вылечен!'
    : t.kind === 'trap' ? `Заманивай брата в лаву: ${game.hits}/3`
    : t.kind === 'petal' ? `Лепестки клус ${petalsGot}/3: ${meters} м`
    : t.kind === 'cure' ? `Отнеси лепестки брату: ${meters} м`
    : `${t.kind === 'key' ? 'Найди ключ' : 'Открой клетку'}: ${meters} м`);
  $('goal').style.setProperty('--goal', !t || t.kind === 'key' || t.kind === 'cage' ? KEY_COLORS[t?.i ?? 0] : '#ff6fd0');

  // предупреждения
  const d = Math.hypot(p.x-e.x, p.z-e.z), danger = (!game.final || game.final === 'fight') && !(e.stun > 0);
  const near = danger && d < 12 && !game.over && !p.dying && !p.tree;
  const lavaNear = !game.over && !p.dying && game.lavas().some(l => p.x > l.x1-1.5 && p.x < l.x2+1.5 && p.z > l.z1-1.5 && p.z < l.z2+1.5);
  $('warn').classList.toggle('on', near || lavaNear);
  $('warn').classList.toggle('lava', lavaNear);
  if (lavaNear) set('warn', 'Лава! Её можно перепрыгнуть');
  else if (near) set('warn', game.final ? `Брат близко: ${Math.round(d)} м. Встань за лавой!` : `Брат близко: ${Math.round(d)} м. Беги или стань деревом!`);
  const s = scene.screen(e.x, 1.8, e.z), ptr = $('pointer');
  if (near && !s.on) {
    const a = Math.atan2(e.x-p.x, e.z-p.z);
    const x = innerWidth/2 + Math.sin(a)*(innerWidth/2 - 44);
    const y = innerHeight/2 - Math.cos(a)*(innerHeight/2 - 170);
    ptr.style.display = 'block';
    ptr.style.transform = `translate(${x}px,${y}px)`;
    ptr.firstElementChild.style.transform = `rotate(${a}rad)`;
  } else ptr.style.display = 'none';
  const bee = game.bees.find(b => b.bite > 0);
  if (bee) {
    const q = scene.screen(p.x, 2.5, p.z);
    Object.assign($('bite').style, { display:'block', left:q.x+'px', top:q.y+'px' });
  } else $('bite').style.display = 'none';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, Math.max(0, (now-last)/1000)); last = now;
  if (!open() && !document.hidden) {
    game.update(dt,
      axis('KeyD','ArrowRight') - axis('KeyA','ArrowLeft') + joy.x,
      axis('KeyW','ArrowUp') - axis('KeyS','ArrowDown') - joy.y);
    if (toast > 0 && (toast -= dt) <= 0) $('msg').classList.remove('on');
    if (flash > 0) flash -= dt;
  }
  $('flash').classList.toggle('on', flash > 0);
  scene.render(game, dt, party.others());
  hud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
sync.start(data).then(changed => changed && reload(), () => {});
if (location.hash === '#debug') window.__game = game;
