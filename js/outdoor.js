// Runs, rides, walks and other activities outside the gym: numbers only, no DOM.
// Saved on the phone in `kv` under the key `activities` (a list, newest first). Gym workouts and their rules never use it.
// { id, date (UTC ISO), type, name?, km?, sec? (moving), up? (m climbed), hr?, hrMax?, kcal?, route? (encoded line), ele? [[km, m]…], splits? [sec per km…], src: 'file' | 'hand' } ('strava' only in the 7-day cache, see strava.js)
import { restKcalPerHour, warmMet, warmupStats, DEFAULT_PROFILE } from './engine.js';

export const TYPES = { run: 'Run', ride: 'Ride', walk: 'Walk', hike: 'Hike', swim: 'Swim', other: 'nav:Other' };
export const TYPE_ICON = { run: '🏃', ride: '🚴', walk: '🚶', hike: '🥾', swim: '🏊', other: '⏱️' };
const DAY = 86400000;
const num = (v, lo, hi) => { const n = typeof v === 'string' ? +v.replace(',', '.') : +v; return v !== '' && v != null && n >= lo && n <= hi ? n : undefined; };
const r = (n, d) => (n == null ? undefined : Math.round(n * 10 ** d) / 10 ** d);

/** One activity with only valid fields, or null when it has no date, or neither distance nor time. */
export function clean(a) {
  const at = a && typeof a === 'object' ? new Date(a.date).getTime() : NaN;
  if (!Number.isFinite(at)) return null;
  const out = { id: typeof a.id === 'string' && a.id ? a.id : `${at}-${Math.random().toString(36).slice(2, 8)}`, date: new Date(at).toISOString(), type: Object.hasOwn(TYPES, a.type) ? a.type : 'other', src: a.src === 'hand' || a.src === 'strava' ? a.src : 'file' };
  const put = (k, v) => { if (v !== undefined) out[k] = v; };
  put('km', r(num(a.km, 0.01, 2000), 3)); put('sec', r(num(a.sec, 1, 7 * 86400), 0));
  if (!out.km && !out.sec) return null;
  put('up', r(num(a.up, 0, 20000), 0)); put('hr', r(num(a.hr, 30, 250), 0)); put('hrMax', r(num(a.hrMax, 30, 250), 0)); put('kcal', r(num(a.kcal, 1, 30000), 0));
  if (typeof a.name === 'string' && a.name.trim()) out.name = a.name.trim().slice(0, 80);
  if (typeof a.route === 'string' && a.route && decodeRoute(a.route).length > 1) out.route = a.route;
  if (Array.isArray(a.ele) && a.ele.length > 1 && a.ele.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) out.ele = a.ele.map(p => [p[0], p[1]]);
  if (Array.isArray(a.splits) && a.splits.length && a.splits.every(x => x > 0 && Number.isFinite(x))) out.splits = a.splits.slice();
  return out;
}
const newest = (l) => l.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
/** The saved list, safe to use: broken rows are left out, newest first. */
export const cleanList = (list) => newest((Array.isArray(list) ? list : []).map(clean).filter(Boolean));

/** The same activity from two files: it starts within 2 minutes and the distance (or time) is nearly equal. */
export function same(a, b) {
  if (Math.abs(new Date(a.date) - new Date(b.date)) > 120000) return false;
  const near = (x, y) => Math.abs(x - y) <= Math.max(x, y) * 0.1;
  return a.km && b.km ? near(a.km, b.km) : a.sec && b.sec ? near(a.sec, b.sec) : true;
}
/** Adds new activities. What is saved already stays exactly as it is; doubles are skipped. */
export function merge(list, add) {
  const out = list.slice(); let added = 0;
  for (const x of add.map(clean).filter(Boolean)) {
    if (out.some(y => y.id === x.id || same(x, y))) continue;
    out.push(x); added++;
  }
  return { list: newest(out), added, skipped: add.length - added };
}

// ───────── route ─────────
/** Points [lat, lon] ⇄ a short text (Google's encoded polyline, 5 digits = about 1 m). */
export function encodeRoute(pts) {
  let out = ''; let a = 0, b = 0;
  const put = (v) => { v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { out += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } out += String.fromCharCode(v + 63); };
  for (const [lat, lon] of pts) { const x = Math.round(lat * 1e5), y = Math.round(lon * 1e5); put(x - a); put(y - b); a = x; b = y; }
  return out;
}
export function decodeRoute(s) {
  const out = []; let i = 0, a = 0, b = 0;
  const get = () => { let v = 0, sh = 0, c; do { c = s.charCodeAt(i++) - 63; v |= (c & 31) << sh; sh += 5; } while (c >= 32 && i < s.length); return v & 1 ? ~(v >> 1) : v >> 1; };
  while (i < s.length) { a += get(); b += get(); const p = [a / 1e5, b / 1e5]; if (Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180) out.push(p); }
  return out;
}
/** Metres between two points [lat, lon]. */
export function metres(p, q) {
  const k = Math.PI / 180; const s = Math.sin((q[0] - p[0]) * k / 2) ** 2 + Math.cos(p[0] * k) * Math.cos(q[0] * k) * Math.sin((q[1] - p[1]) * k / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(s)));
}
/** Web map position, 0…1 over the whole world. */
export const project = ([lat, lon]) => { const s = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180); return [(lon + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; };
/** Leaves out points that hardly change the line (Douglas-Peucker), until at most `max` are left. */
export function thinRoute(pts, max = 400) {
  if (pts.length <= max) return pts;
  const p = pts.map(project);
  // importance of every point: how far it lies from the line between its neighbours that matter more
  const w = new Float64Array(p.length); w[0] = w[p.length - 1] = Infinity; const stack = [[0, p.length - 1, Infinity]];
  while (stack.length) {
    const [a, b, top] = stack.pop(); if (b - a < 2) continue;
    const dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1]; const len = dx * dx + dy * dy; let at = a + 1, far = -1;
    for (let i = a + 1; i < b; i++) {
      const u = len ? Math.max(0, Math.min(1, ((p[i][0] - p[a][0]) * dx + (p[i][1] - p[a][1]) * dy) / len)) : 0;
      const d = Math.hypot(p[i][0] - p[a][0] - u * dx, p[i][1] - p[a][1] - u * dy); if (d > far) { far = d; at = i; }
    }
    w[at] = Math.min(far, top); stack.push([a, at, w[at]], [at, b, w[at]]);
  }
  const keep = new Set([...w.keys()].sort((i, j) => w[j] - w[i] || i - j).slice(0, max));
  return pts.filter((_, i) => keep.has(i));
}
/** Where the route lies in a box: the line as an SVG path, start, end, and the map pictures behind it (zoom + position). */
export function routeView(route, W, H, pad = 18) {
  const pts = decodeRoute(route).map(project); if (pts.length < 2) return null;
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const scale = Math.min((W - 2 * pad) / Math.max(x1 - x0, 1e-9), (H - 2 * pad) / Math.max(y1 - y0, 1e-9), 256 * 2 ** 17); // px for the whole world
  const ox = W / 2 - (x0 + x1) / 2 * scale, oy = H / 2 - (y0 + y1) / 2 * scale;
  const f = (n) => Math.round(n * 10) / 10; const line = pts.map(([x, y]) => [f(x * scale + ox), f(y * scale + oy)]);
  const z = Math.max(1, Math.min(17, Math.round(Math.log2(scale / 256)))); const size = scale / 2 ** z; const n = 2 ** z; const tiles = [];
  for (let ty = Math.max(0, Math.floor(-oy / size)); ty * size + oy < H && ty < n; ty++) for (let tx = Math.floor(-ox / size); tx * size + ox < W; tx++) tiles.push({ z, x: ((tx % n) + n) % n, y: ty, left: f(tx * size + ox), top: f(ty * size + oy) });
  return { d: line.map((q, i) => (i ? 'L' : 'M') + q.join(',')).join(''), start: line[0], end: line[line.length - 1], tiles, size: Math.ceil(size * 10) / 10 + 0.3 };
}

// ───────── one recorded track → one activity ─────────
const STOP = { run: 0.6, walk: 0.3, hike: 0.2, ride: 1, swim: 0.1, other: 0.3 }; // slower than this (m/s) = standing still
/** Without a name for the sport in the file: a careful guess from the average speed. */
export const guessType = (kmh) => (kmh > 14 ? 'ride' : kmh > 7.2 ? 'run' : 'walk');
/**
 * track: { type?, name?, date?, pts: [{ lat, lon, ele, t (ms), hr, d (metres so far) }], km?, sec?, up?, kcal?, hr?, hrMax? }.
 * Totals written in the file win over the ones worked out from the points.
 */
export function fromTrack(tr) {
  const pts = tr.pts || []; const geo = pts.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon) && !(p.lat === 0 && p.lon === 0));
  const t0 = pts.find(p => p.t)?.t; const date = tr.date || (t0 ? new Date(t0).toISOString() : null); if (!date) return null;
  // distance and time between each two points
  const seg = []; let prev = null; let total = 0;
  for (const p of pts) {
    const here = Number.isFinite(p.lat) && Number.isFinite(p.lon) && !(p.lat === 0 && p.lon === 0);
    if (!here && !Number.isFinite(p.d)) continue;
    if (prev) { const m = Number.isFinite(p.d) && Number.isFinite(prev.d) ? Math.max(0, p.d - prev.d) : here && prev.here && !p.gap ? metres([prev.lat, prev.lon], [p.lat, p.lon]) : 0; total += m; seg.push({ m, s: p.t && prev.t && !p.gap ? Math.max(0, (p.t - prev.t) / 1000) : 0, at: total, ele: p.ele }); }
    prev = { ...p, here };
  }
  const allSec = seg.reduce((n, x) => n + x.s, 0); const km = tr.km || total / 1000;
  const type = tr.type || guessType(allSec ? km / (allSec / 3600) : 0); const stop = STOP[type];
  const moving = seg.reduce((n, x) => n + (x.s && x.m / x.s >= stop ? x.s : 0), 0);
  // seconds for each full kilometre, standing still left out
  const splits = []; let m = 0, s = 0;
  for (const x of seg) {
    let dm = x.m, ds = x.s && x.m / x.s >= stop ? x.s : 0;
    while (m + dm >= 1000) { const part = (1000 - m) / dm; splits.push(Math.round(s + ds * part)); ds -= ds * part; dm -= 1000 - m; m = 0; s = 0; }
    m += dm; s += ds;
  }
  // height: at most 80 points, smoothed; climbing counts from 3 m on, so that GPS noise does not
  const raw = [{ at: 0, ele: pts.find(p => Number.isFinite(p.ele))?.ele }, ...seg].filter(x => Number.isFinite(x.ele));
  let ele; let up = 0;
  if (raw.length > 4) {
    const sm = raw.map((x, i) => { const l = raw.slice(Math.max(0, i - 2), i + 3); return { at: x.at, ele: l.reduce((n, y) => n + y.ele, 0) / l.length }; });
    let low = sm[0].ele; for (const x of sm) { if (x.ele < low) low = x.ele; else if (x.ele - low >= 3) { up += x.ele - low; low = x.ele; } }
    const n = Math.min(80, sm.length); ele = Array.from({ length: n }, (_, i) => sm[Math.round(i * (sm.length - 1) / (n - 1))]).map(x => [r(x.at / 1000, 2), r(x.ele, 0)]);
  }
  const hrs = pts.map(p => p.hr).filter(h => h >= 30 && h <= 250);
  return clean({
    date, type, name: tr.name, km, sec: tr.sec || moving || allSec, up: tr.up ?? (ele ? up : undefined), kcal: tr.kcal,
    hr: tr.hr || (hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : undefined), hrMax: tr.hrMax || (hrs.length ? hrs.reduce((a, b) => Math.max(a, b), 0) : undefined),
    route: geo.length > 1 ? encodeRoute(thinRoute(geo.map(p => [p.lat, p.lon]))) : undefined, ele, splits: splits.every(x => x > 0) ? splits : undefined, src: 'file',
  });
}

// ───────── numbers to show ─────────
/** Average speed in km/h and seconds per km, when distance and time are known. */
export const speed = (a) => (a.km && a.sec ? { kmh: a.km / (a.sec / 3600), pace: a.sec / a.km } : null);
/** Calories: from the file, else the same estimate as for the warm-up machines. est = worked out here. */
export function kcalOf(a, profile = DEFAULT_PROFILE()) {
  if (a.kcal) return { n: a.kcal, est: false };
  if (!a.sec) return null;
  let n;
  if (a.km && ['run', 'walk', 'hike'].includes(a.type)) n = warmupStats({ exId: 'treadmill', km: a.km, sec: a.sec, incline: a.up ? Math.min(15, a.up / (a.km * 10)) : 0 }, profile).kcal;
  else { const met = a.type === 'ride' ? warmMet('bike', speed(a)?.kmh) || 6.8 : a.type === 'swim' ? 5.8 : a.type === 'run' ? 8.5 : a.type === 'hike' ? 5.3 : a.type === 'walk' ? 3.5 : 0; if (!met) return null; n = Math.round(restKcalPerHour(profile) * met * a.sec / 3600); }
  return { n, est: true };
}
export const totals = (list) => list.reduce((o, a) => ({ n: o.n + 1, km: o.km + (a.km || 0), sec: o.sec + (a.sec || 0), up: o.up + (a.up || 0) }), { n: 0, km: 0, sec: 0, up: 0 });
const monday = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
/** The last n weeks (Monday to Sunday), oldest first; the last one is this week. */
export function weeks(list, n = 12, now = new Date()) {
  const m = monday(now);
  return Array.from({ length: n }, (_, i) => { const from = new Date(m.getFullYear(), m.getMonth(), m.getDate() - 7 * (n - 1 - i)); const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
    return { from, ...totals(list.filter(a => { const d = new Date(a.date); return d >= from && d < to; })) }; });
}
