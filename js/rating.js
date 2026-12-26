// Supabase: общий рейтинг, аккаунты и облачное сохранение.
// Обращаемся напрямую, без дополнительных библиотек.
// Почта не нужна: из логина делаем служебный адрес, письма на него не отправляются.
export const LOGIN_RULE = /^[a-zа-яё0-9_-]{3,15}$/;
export const cleanLogin = s => s.trim().toLowerCase();
const emailOf = login => Array.from(new TextEncoder().encode(login), b => b.toString(16).padStart(2,'0')).join('') + '@super-bears.netlify.app';

export function createRating({ url, key, fetch = (...a) => globalThis.fetch(...a), storage = globalThis.localStorage }) {
  const SK = 'superBearsRating';
  let session = null;
  const read = () => { try { session = JSON.parse(storage.getItem(SK)); } catch {} };
  const keep = () => { try { storage.setItem(SK, JSON.stringify(session)); } catch {} };
  read();

  async function call(path, { method, body, token, headers } = {}) {
    const res = await fetch(url + path, {
      method: method || (body ? 'POST' : 'GET'),
      headers: { apikey:key, 'Content-Type':'application/json', ...(token && { Authorization:'Bearer ' + token }), ...headers },
      body: body && JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) {
      let code; try { code = JSON.parse(text).error_code || JSON.parse(text).code; } catch {}
      throw Object.assign(new Error(text || res.status), { status:res.status, code });
    }
    return text ? JSON.parse(text) : null;
  }

  function remember(s, login) {
    session = { access:s.access_token, refresh:s.refresh_token, until:Date.now() + (s.expires_in - 60)*1000, id:s.user.id, login };
    keep();
  }
  function forget() { session = null; try { storage.removeItem(SK); } catch {} }

  async function signIn() {
    read();
    if (session && Date.now() < session.until) return;
    if (session) {
      try { return remember(await call('/auth/v1/token?grant_type=refresh_token', { body:{ refresh_token:session.refresh } }), session.login); }
      catch (e) {
        if (e.status !== 400 && e.status !== 401) throw e;
        // вход в аккаунт устарел: не подменяем его новым игроком, просим войти снова
        if (session.login) { forget(); throw Object.assign(e, { code:'expired' }); }
      }
    }
    remember(await call('/auth/v1/signup', { body:{ data:{} } }));
  }

  // Очередь: запросы идут по одному, чтобы не создать двух игроков.
  let queue = Promise.resolve();
  const inTurn = fn => { const job = queue.then(fn); queue = job.catch(() => {}); return job; };
  const upsert = (table, body, back) => call(`/rest/v1/${table}?on_conflict=user_id`, {
    token: session.access,
    headers: { Prefer:'resolution=merge-duplicates,return=' + (back ? 'representation' : 'minimal') },
    body: { user_id:session.id, ...body, updated_at:new Date().toISOString() }
  });
  const account = async () => { await signIn(); if (!session.login) throw Object.assign(new Error('no account'), { code:'expired' }); };

  return {
    send: (name, d) => inTurn(async () => { await signIn(); await upsert('leaderboard', { name, wins:d.wins, bears:d.bears, coins:d.coins }); }),
    top: () => call('/rest/v1/leaderboard?select=user_id,name,wins,bears,coins&order=wins.desc,bears.desc,coins.desc&limit=20'),
    get id() { read(); return session?.id; },
    get login() { read(); return session?.login; },

    register: (login, password) => inTurn(async () => {
      read();
      const guest = session && !session.login ? session : null;
      const s = await call('/auth/v1/signup', { body:{ email:emailOf(login), password } });
      if (!s.access_token) throw Object.assign(new Error('confirm'), { code:'confirm_on' });
      // старая строчка «гостя» в рейтинге больше не нужна, чтобы не было двух одинаковых
      if (guest) await call('/rest/v1/leaderboard?user_id=eq.' + guest.id, { method:'DELETE', token:guest.access }).catch(() => {});
      remember(s, login);
    }),
    signInWith: (login, password) => inTurn(async () => {
      remember(await call('/auth/v1/token?grant_type=password', { body:{ email:emailOf(login), password } }), login);
    }),
    signOut: () => inTurn(async () => {
      read();
      if (session) await call('/auth/v1/logout?scope=local', { method:'POST', token:session.access }).catch(() => {});
      forget();
    }),
    load: () => inTurn(async () => { await account(); return (await call(`/rest/v1/saves?user_id=eq.${session.id}&select=data,updated_at`, { token:session.access }))[0] || null; }),
    store: data => inTurn(async () => { await account(); return (await upsert('saves', { data }, true))[0].updated_at; })
  };
}
