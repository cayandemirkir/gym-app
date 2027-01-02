// Strava: fetches the activities through your own small server (server/strava-worker.js). No DOM.
// Strava's rules (API policy 6.2): what comes from its API may stay on the phone for at most 7 days. So the whole list is fetched anew each time,
// it is kept apart from your own activities, and it is not part of the backup. Files you export from Strava yourself are not affected.
// kv `strava` = the sign-in { url, access, refresh, exp (s) }; kv `stravaActs` = { at (ms), list, more: { id: { at, …details } } }.
import { clean, same, encodeRoute, decodeRoute, thinRoute } from './outdoor.js';
import { sportOf } from './trackimport.js';

export const KEEP = 7 * 86400000;
export const EMPTY = () => ({ at: 0, list: [], more: {} });
const GYM = /^(weighttraining|workout|crossfit|yoga|pilates|highintensityintervaltraining|elliptical|physicaltherapy)$/i; // gym work is logged in the app itself

/** The text copied at the end of the sign-in: "https://name.workers.dev#code". */
export function parseConnect(text) {
  const m = String(text || '').match(/https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)*\.workers\.dev)\/?#([\w-]{10,200})(?![\w-])/i);
  return m ? { url: 'https://' + m[1].toLowerCase(), code: m[2] } : null;
}
/** One row of Strava's list → our activity, or null (gym work, or nothing measured). */
export function fromStrava(x) {
  const sport = x?.sport_type || x?.type || ''; if (!x?.id || GYM.test(sport)) return null;
  return clean({ id: 's' + (x.id_str || x.id), src: 'strava', date: x.start_date, name: x.name, type: sportOf(sport) || 'other', km: x.distance > 0 ? x.distance / 1000 : undefined, sec: x.moving_time || x.elapsed_time, up: x.total_elevation_gain, hr: x.average_heartrate, hrMax: x.max_heartrate, kcal: x.calories, route: x.map?.summary_polyline || undefined });
}
/** What only the page of one activity needs: every kilometre, the height line, calories and the exact route. */
export function details(act, streams) {
  const out = {}; const s = (act?.splits_metric || []).filter(x => x.distance >= 950 && x.moving_time > 0).map(x => Math.round(x.moving_time * 1000 / x.distance)); if (s.length) out.splits = s;
  if (act?.calories > 0) out.kcal = Math.round(act.calories); if (act?.map?.polyline) out.route = encodeRoute(thinRoute(decodeRoute(act.map.polyline)));
  const d = streams?.distance?.data, h = streams?.altitude?.data;
  if (d?.length > 4 && h?.length === d.length) { const n = Math.min(80, d.length); out.ele = Array.from({ length: n }, (_, i) => Math.round(i * (d.length - 1) / (n - 1))).map(i => [Math.round(d[i] / 10) / 100, Math.round(h[i])]); }
  return out;
}
/** Takes out everything older than 7 days. Returns the same object when nothing is too old. */
export function fresh(c, now = Date.now()) {
  if (!c || !Array.isArray(c.list)) return EMPTY();
  if (now - c.at >= KEEP || c.at > now + 86400000) return EMPTY();
  const more = Object.entries(c.more || {}); const ok = more.filter(([, x]) => now - x.at < KEEP);
  return c.more && ok.length === more.length ? c : { ...c, more: Object.fromEntries(ok) };
}
/** Your own activities and those from Strava as one list, newest first. Yours win: the same one is not shown twice. */
export function together(own, cache) {
  if (!cache.list.length) return own;
  const near = new Map(); const slot = (a) => Math.floor(new Date(a.date).getTime() / 120000); for (const a of own) { const k = slot(a); near.set(k, [...(near.get(k) || []), a]); }
  const more = cache.list.filter(a => { const k = slot(a); return ![k - 1, k, k + 1].some(i => near.get(i)?.some(b => same(a, b))); }).map(a => (cache.more[a.id] ? { ...a, ...cache.more[a.id], at: undefined } : a));
  return [...own, ...more].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export class SignedOut extends Error {}
/**
 * auth: { get(), set(x) } = the saved sign-in. Strava gives a new refresh key each time and the old one stops working at once,
 * so it is saved before anything else happens, and only one request for a new key runs at a time.
 */
export function client({ get, set, fetch: go = (...a) => fetch(...a) }) {
  let busy = null;
  const ask = (url, body) => go(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  async function keys(url, body) {
    const res = await ask(url + '/token', body);
    if (res.status === 400 || res.status === 401) throw new SignedOut('token');
    if (!res.ok) throw new Error('server ' + res.status);
    const k = await res.json(); if (!k.access_token || !k.refresh_token) throw new Error('token');
    await set({ url, access: k.access_token, refresh: k.refresh_token, exp: k.expires_at });
  }
  const renew = () => (busy ||= keys(get().url, { refresh_token: get().refresh }).finally(() => { busy = null; }));
  async function read(path) {
    for (let again = false; ; again = true) {
      if (!get()) throw new SignedOut('none');
      if (again || get().exp - Date.now() / 1000 < 300) await renew();
      const a = get(); const res = await go(a.url + path, { headers: { Authorization: 'Bearer ' + a.access } });
      if (res.status === 401) { if (again) throw new SignedOut('401'); continue; }
      if (!res.ok) throw new Error('strava ' + res.status);
      return res.json();
    }
  }
  return {
    connect: ({ url, code }) => keys(url, { code }),
    /** All activities; a page holds 200. */
    async all() {
      const out = new Map();
      for (let page = 1; page <= 50; page++) { const l = await read(`/api/activities?page=${page}`); if (!Array.isArray(l)) throw new Error('list'); for (const x of l.map(fromStrava)) if (x) out.set(x.id, x); if (l.length < 200) break; }
      return [...out.values()];
    },
    async one(id) { const n = String(id).replace(/^s/, ''); const [a, s] = await Promise.all([read('/api/activities/' + n), read(`/api/activities/${n}/streams`).catch((e) => { if (e instanceof SignedOut) throw e; return null; })]); return details(a, s); }, // without a distance there are no streams
    async revoke() { const a = get(); if (a) await ask(a.url + '/revoke', { token: a.refresh }); },
  };
}
