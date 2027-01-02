// Tiny IndexedDB wrapper. All data stays on the device.
const DB_NAME = 'gymapp';
const DB_VERSION = 1;
let dbp;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('sessions')) db.createObjectStore('sessions', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const result = fn(s);
    t.oncomplete = () => resolve(result && 'result' in result ? result.result : result);
    t.onerror = () => reject(t.error);
  });
}

export const db = {
  allSessions: () => tx('sessions', 'readonly', s => s.getAll()),
  putSession: (sess) => tx('sessions', 'readwrite', s => s.put(sess)),
  deleteSession: (id) => tx('sessions', 'readwrite', s => s.delete(id)),
  get: async (key, fallback) => {
    const row = await tx('kv', 'readonly', s => s.get(key));
    return row ? row.value : fallback;
  },
  set: (key, value) => tx('kv', 'readwrite', s => s.put({ key, value })),
  allKv: () => tx('kv', 'readonly', s => s.getAll()),
  /** Replace everything with a backup in ONE transaction: if any write fails, nothing is deleted. */
  async replaceAll({ sessions, settings, core, notes, activities }) {
    const d = await open();
    return new Promise((resolve, reject) => {
      const t = d.transaction(['sessions', 'kv'], 'readwrite');
      const ss = t.objectStore('sessions'); const kv = t.objectStore('kv');
      try {
        // The Strava sign-in and its 7-day copy are never in a backup, so they stay. A backup from before the Activities tab has no activities: then the ones on this phone stay too.
        for (const k of ['strava', 'stravaActs', ...(activities ? [] : ['activities'])]) { const old = kv.get(k); old.onsuccess = () => { if (old.result) kv.put(old.result); }; }
        ss.clear(); kv.clear();
        for (const s of sessions) ss.put(s);
        kv.put({ key: 'settings', value: settings });
        kv.put({ key: 'core', value: core });
        kv.put({ key: 'notes', value: notes || {} });
        if (activities) kv.put({ key: 'activities', value: activities });
      } catch (err) { t.abort(); reject(err); return; }
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Import cancelled, nothing was changed'));
    });
  },
  async clearAll() {
    await tx('sessions', 'readwrite', s => s.clear());
    await tx('kv', 'readwrite', s => s.clear());
  },
};
