// Перенос прогресса между устройством и аккаунтом.
const DATA = 'superBears07';        // прогресс на этом устройстве
const META = 'superBearsSync';      // какая версия из аккаунта уже получена
const GUEST = 'superBearsGuest';    // прогресс «гостя», пока вошли в аккаунт

export function createSync(api, storage = globalThis.localStorage) {
  const meta = () => { try { return JSON.parse(storage.getItem(META)) || {}; } catch { return {}; } };
  const setMeta = m => storage.setItem(META, JSON.stringify(m));
  let changes = 0;

  async function push(data) {
    const n = changes, version = await api.store(data);
    setMeta({ version, dirty: n !== changes });
  }
  const use = row => { storage.setItem(DATA, JSON.stringify(row.data)); setMeta({ version:row.updated_at }); };

  return {
    push,
    // прогресс изменился: запоминаем, что в аккаунте пока старый
    changed() { changes++; setMeta({ ...meta(), dirty:true }); },
    async register(login, password, data) {
      await api.register(login, password);
      storage.removeItem(GUEST); setMeta({ dirty:true });
      await push(data);
    },
    // true — загружен прогресс из аккаунта, страницу надо обновить
    async login(login, password, data) {
      await api.signInWith(login, password);
      let row;
      try { row = await api.load(); } catch (e) { await api.signOut(); throw e; }
      storage.setItem(GUEST, JSON.stringify(data));
      if (!row) { await push(data); return false; }
      use(row); return true;
    },
    // при запуске игры: если играли на другом устройстве, берём оттуда
    async start(data) {
      if (!api.login) return false;
      const before = changes, row = await api.load(), m = meta();
      if (row && row.updated_at !== m.version && before === changes) { use(row); return true; }
      if (!row || meta().dirty) await push(data);
      return false;
    },
    async logout(data) {
      await push(data);            // не получилось сохранить — не выходим
      await api.signOut();
      const guest = storage.getItem(GUEST);
      if (guest) storage.setItem(DATA, guest); else storage.removeItem(DATA);
      storage.removeItem(GUEST); storage.removeItem(META);
    }
  };
}
