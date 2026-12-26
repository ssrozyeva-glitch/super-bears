// Общий рейтинг (Supabase). Вход без почты: только игровое имя.
// Обращаемся к Supabase напрямую, без дополнительных библиотек.
export function createRating({ url, key, fetch = (...a) => globalThis.fetch(...a), storage = globalThis.localStorage }) {
  const SK = 'superBearsRating';
  let session = null;
  try { session = JSON.parse(storage.getItem(SK)); } catch {}
  const keep = () => { try { storage.setItem(SK, JSON.stringify(session)); } catch {} };

  async function call(path, { body, token, headers } = {}) {
    const res = await fetch(url + path, {
      method: body ? 'POST' : 'GET',
      headers: { apikey:key, 'Content-Type':'application/json', ...(token && { Authorization:'Bearer ' + token }), ...headers },
      body: body && JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) throw Object.assign(new Error(text || res.status), { status:res.status });
    return text ? JSON.parse(text) : null;
  }

  function remember(s) {
    session = { access:s.access_token, refresh:s.refresh_token, until:Date.now() + (s.expires_in - 60)*1000, id:s.user.id };
    keep();
  }

  async function signIn() {
    if (session && Date.now() < session.until) return;
    if (session) {
      try { return remember(await call('/auth/v1/token?grant_type=refresh_token', { body:{ refresh_token:session.refresh } })); }
      catch (e) { if (e.status !== 400 && e.status !== 401) throw e; }   // вход устарел: заводим новый
    }
    remember(await call('/auth/v1/signup', { body:{ data:{} } }));
  }

  // Очередь: два сохранения подряд не должны создать двух игроков.
  let queue = Promise.resolve();
  function send(name, d) {
    const job = queue.then(async () => {
      await signIn();
      await call('/rest/v1/leaderboard?on_conflict=user_id', {
        token: session.access,
        headers: { Prefer:'resolution=merge-duplicates,return=minimal' },
        body: { user_id:session.id, name, wins:d.wins, bears:d.bears, coins:d.coins, updated_at:new Date().toISOString() }
      });
    });
    queue = job.catch(() => {});
    return job;
  }

  return {
    send,
    top: () => call('/rest/v1/leaderboard?select=user_id,name,wins,bears,coins&order=wins.desc,bears.desc,coins.desc&limit=20'),
    get id() { return session?.id; }
  };
}
