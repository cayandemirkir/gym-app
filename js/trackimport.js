// Reads activity files on the phone: GPX, TCX and FIT (also packed as .gz), and Strava's own download of everything (.zip).
// Loaded only when needed. Saves nothing and sends nothing. Every reader returns activities as described in outdoor.js.
import { fromTrack } from './outdoor.js';

// ───────── which sport ─────────
const SPORTS = [
  [/trail ?run|run|jog|koşu/, 'run'], [/hik|doğa yürüyüşü/, 'hike'], [/walk|yürüyüş|snowshoe/, 'walk'], [/swim|yüzme/, 'swim'],
  [/bik|cycl|ride|velomobile|bisiklet|sürüş/, 'ride'],
];
/** Our type for the sport named in a file; undefined when it names none. */
export function sportOf(text) {
  const low = String(text || '').trim().toLowerCase(); if (!low) return undefined;
  const tr = String(text).toLocaleLowerCase('tr'); // KOŞU, SÜRÜŞ
  return (SPORTS.find(([re]) => re.test(low) || re.test(tr)) || [])[1] || (/^\d+$|^(generic|unknown|other)$/.test(low) ? undefined : 'other');
}
const GYM = /weight|strength|workout|yoga|pilates|crossfit|elliptical|ağırlık|antrenman|eliptik/i; // gym work is logged in the app itself

// ───────── GPX and TCX ─────────
const unxml = (s) => s.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff))).replace(/&amp;/g, '&').trim();
const inner = (xml, tag) => { const m = xml.match(new RegExp(`<(?:\\w+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${tag}>`)); return m ? unxml(m[1]) : undefined; };
const numIn = (xml, tag) => { const v = inner(xml, tag); return v == null || v === '' ? undefined : +v; };
const time = (s) => { const n = Date.parse(s || ''); return Number.isFinite(n) ? n : undefined; };

export function parseGpx(xml) {
  const out = [];
  for (const [, trk] of xml.matchAll(/<trk(?:\s[^>]*)?>([\s\S]*?)<\/trk>/g)) {
    const pts = [];
    for (const [, part] of trk.matchAll(/<trkseg(?:\s[^>]*)?>([\s\S]*?)<\/trkseg>/g)) {
      let first = true;
      for (const [, attr, , body = ''] of part.matchAll(/<trkpt\s([^>]*?)(\/>|>([\s\S]*?)<\/trkpt>)/g)) {
        const at = (k) => +(attr.match(new RegExp(`\\b${k}\\s*=\\s*["']([^"']*)["']`))?.[1] ?? NaN);
        pts.push({ lat: at('lat'), lon: at('lon'), ele: numIn(body, 'ele'), t: time(inner(body, 'time')), hr: numIn(body, 'hr'), gap: first && pts.length > 0 }); first = false;
      }
    }
    const head = trk.replace(/<trkseg[\s\S]*/, '');
    const a = fromTrack({ pts, name: inner(head, 'name'), type: sportOf(inner(head, 'type')), date: pts.some(p => p.t) ? undefined : inner(xml.slice(0, 3000), 'time') }); if (a) out.push(a);
  }
  return out;
}
export function parseTcx(xml) {
  const out = [];
  for (const [, attr, act] of xml.matchAll(/<Activity(\s[^>]*)>([\s\S]*?)<\/Activity>/g)) {
    const laps = [...act.matchAll(/<Lap[\s>][\s\S]*?<\/Lap>/g)].map(m => m[0]); const pts = [];
    for (const [, p] of act.matchAll(/<Trackpoint>([\s\S]*?)<\/Trackpoint>/g)) pts.push({ lat: numIn(p, 'LatitudeDegrees'), lon: numIn(p, 'LongitudeDegrees'), ele: numIn(p, 'AltitudeMeters'), d: numIn(p, 'DistanceMeters'), t: time(inner(p, 'Time')), hr: numIn(inner(p, 'HeartRateBpm') || '', 'Value') });
    const sum = (tag) => laps.reduce((n, l) => n + (numIn(l.replace(/<Track>[\s\S]*?<\/Track>/g, ''), tag) || 0), 0);
    const a = fromTrack({ pts, type: sportOf(attr.match(/Sport="([^"]*)"/)?.[1]), date: pts.some(p => p.t) ? undefined : inner(act, 'Id'), km: sum('DistanceMeters') / 1000, kcal: sum('Calories'), sec: pts.length > 1 ? undefined : sum('TotalTimeSeconds') }); if (a) out.push(a);
  }
  return out;
}

// ───────── FIT (the format of watches and bike computers) ─────────
const FIT_EPOCH = 631065600; // seconds from 1970 to 31 Dec 1989
const FIT_TYPES = { 0: [1, 'Uint8', 0xff], 1: [1, 'Int8', 0x7f], 2: [1, 'Uint8', 0xff], 3: [2, 'Int16', 0x7fff], 4: [2, 'Uint16', 0xffff], 5: [4, 'Int32', 0x7fffffff], 6: [4, 'Uint32', 0xffffffff], 8: [4, 'Float32', NaN], 10: [1, 'Uint8', 0], 11: [2, 'Uint16', 0], 12: [4, 'Uint32', 0], 13: [1, 'Uint8', 0xff] };
const FIT_SPORT = { 1: 'run', 2: 'ride', 5: 'swim', 11: 'walk', 17: 'hike', 21: 'ride' };
const FIT_GYM = new Set([4, 10]); // fitness equipment, training
export function parseFit(buf) {
  const v = new DataView(buf); const size = v.getUint8(0);
  if (size < 12 || v.getUint32(8, false) !== 0x2e464954) throw new Error('fit'); // ".FIT"
  const end = Math.min(v.byteLength, size + v.getUint32(4, true)); let p = size; const defs = {}; const pts = []; const sessions = []; let clock = 0; let type = 'activity';
  while (p < end) {
    const h = v.getUint8(p++); const short = h & 0x80;
    if (!short && h & 0x40) { // what the next messages look like
      const le = v.getUint8(p + 1) === 0; const g = v.getUint16(p + 2, le); const n = v.getUint8(p + 4); p += 5; const f = [];
      for (let i = 0; i < n; i++, p += 3) f.push([v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2) & 0x1f]);
      let extra = 0; if (h & 0x20) { const k = v.getUint8(p++); for (let i = 0; i < k; i++, p += 3) extra += v.getUint8(p + 1); }
      defs[h & 15] = { le, g, f, extra, len: f.reduce((s, x) => s + x[1], 0) + extra }; continue;
    }
    const d = defs[short ? (h >> 5) & 3 : h & 15]; if (!d) throw new Error('fit');
    if (p + d.len > v.byteLength) break; // cut off: keep what is there
    const m = {};
    for (const [id, len, t] of d.f) { const T = FIT_TYPES[t]; if (T && len === T[0]) { const x = v['get' + T[1]](p, d.le); if (!(x === T[2] || Number.isNaN(x))) m[id] = x; } p += len; }
    p += d.extra;
    if (short) { const o = h & 31; clock += (o - (clock & 31) + 32) & 31; m[253] = clock; } else if (m[253]) clock = m[253];
    if (d.g === 0 && m[0] !== undefined) type = m[0] === 4 ? 'activity' : 'no';
    if (d.g === 20) pts.push({ lat: m[0] === undefined ? undefined : m[0] * 180 / 2 ** 31, lon: m[1] === undefined ? undefined : m[1] * 180 / 2 ** 31, ele: (m[78] ?? m[2]) === undefined ? undefined : (m[78] ?? m[2]) / 5 - 500, d: m[5] === undefined ? undefined : m[5] / 100, hr: m[3], t: m[253] ? (m[253] + FIT_EPOCH) * 1000 : undefined });
    if (d.g === 18) sessions.push(m);
  }
  if (type === 'no') return []; // a course or a planned workout, nothing that was done
  if (!sessions.length) { const a = fromTrack({ pts }); return a ? [a] : []; }
  return sessions.map((s) => {
    const from = s[2] ? (s[2] + FIT_EPOCH) * 1000 : pts.find(x => x.t)?.t; const to = from + (s[7] || 0); // s[7] is in 1/1000 s
    if (!from || FIT_GYM.has(s[5]) && !s[9]) return null;
    const mine = sessions.length > 1 ? pts.filter(x => x.t >= from && x.t <= to) : pts;
    return fromTrack({ pts: mine, date: new Date(from).toISOString(), type: s[5] === undefined || s[5] === 0 ? undefined : FIT_SPORT[s[5]] || 'other', km: s[9] ? s[9] / 1e5 : undefined, sec: s[59] ? s[59] / 1000 : mine.length > 1 ? undefined : (s[8] || s[7]) / 1000, kcal: s[11], hr: s[16], hrMax: s[17], up: s[22] });
  }).filter(Boolean);
}

// ───────── one file, packed or not ─────────
const unpack = async (blob, how) => new Response(blob.stream().pipeThrough(new DecompressionStream(how))).arrayBuffer();
/** Reads one activity file. The content decides what it is, not the name. */
export async function readTrack(blob) {
  let buf = await blob.arrayBuffer(); const b = new Uint8Array(buf);
  if (b[0] === 0x1f && b[1] === 0x8b) { buf = await unpack(blob, 'gzip'); }
  const u = new Uint8Array(buf); if (u.length > 12 && u[8] === 0x2e && u[9] === 0x46 && u[10] === 0x49 && u[11] === 0x54) return parseFit(buf);
  const text = new TextDecoder().decode(buf);
  if (/<gpx[\s>]/.test(text)) return parseGpx(text);
  if (/<TrainingCenterDatabase/.test(text)) return parseTcx(text);
  throw new Error('type');
}

// ───────── Strava: download of everything ─────────
/** The files inside a zip: [{ name, open() → Blob }]. Only the parts that are needed are read. */
export async function zipFiles(file) {
  const view = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer());
  const from = Math.max(0, file.size - 65557); const tail = await view(from, file.size);
  let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  const start = tail.getUint32(e + 16, true); if (start === 0xffffffff) throw new Error('zip');
  const dir = await view(start, start + tail.getUint32(e + 12, true)); const out = [];
  for (let p = 0; p + 46 <= dir.byteLength && dir.getUint32(p, true) === 0x02014b50;) {
    const [nl, xl, cl] = [28, 30, 32].map(o => dir.getUint16(p + o, true)); const how = dir.getUint16(p + 10, true); const len = dir.getUint32(p + 20, true); const at = dir.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, nl)); p += 46 + nl + xl + cl;
    out.push({ name, open: async () => { const h = await view(at, at + 30); const s = at + 30 + h.getUint16(26, true) + h.getUint16(28, true); const part = file.slice(s, s + len); return how ? new Blob([await unpack(part, 'deflate-raw')]) : part; } });
  }
  return out;
}
/** Rows of a CSV file; commas and line breaks inside quotes are fine. */
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
/** Strava's activities.csv: per file its name and sport, and the activities that have no file. The first columns are always number, date, name, sport. */
export function stravaList(text) {
  const [head = [], ...rows] = parseCsv(text.replace(/^\ufeff/, '')); const last = (n) => head.lastIndexOf(n); const files = new Map(); const loose = [];
  const two = head.indexOf('Distance') !== last('Distance'); // the second "Distance" is in metres
  for (const x of rows) {
    if (x.length < 5) continue; const path = x.find(c => /^activities\/.+\.(gpx|tcx|fit)(\.gz)?$/i.test(c)); const gym = GYM.test(x[3]); const info = { name: x[2], type: sportOf(x[3]), gym };
    if (path) { files.set(path, info); continue; }
    const t = Date.parse(x[1] + ' UTC'); const km = two ? +x[last('Distance')] / 1000 : 0; const sec = +x[last('Moving Time')] || +x[last('Elapsed Time')];
    if (Number.isFinite(t) && km > 0 && !gym) loose.push({ date: new Date(t).toISOString(), name: info.name, type: info.type || 'other', km, sec, up: +x[last('Elevation Gain')] || undefined, kcal: +x[last('Calories')] || undefined, src: 'file' });
  }
  return { files, loose };
}
async function readZip(file, onProgress) {
  const all = await zipFiles(file); const csv = all.find(f => /(^|\/)activities\.csv$/i.test(f.name)); const list = csv ? stravaList(await (await csv.open()).text()) : { files: new Map(), loose: [] };
  const tracks = all.filter(f => /\.(gpx|tcx|fit)(\.gz)?$/i.test(f.name) && !/(^|\/)(routes|__MACOSX)\//i.test(f.name)); const out = list.loose.slice(); let bad = 0, gym = 0;
  for (let i = 0; i < tracks.length; i++) {
    const info = list.files.get(tracks[i].name.replace(/^.*?(?=activities\/)/, '')); onProgress((i + 1) / tracks.length);
    if (info?.gym) { gym++; continue; }
    try { const got = await readTrack(await tracks[i].open()); if (!got.length) bad++; for (const a of got) out.push(got.length === 1 && info ? { ...a, name: info.name || a.name, type: info.type || a.type } : a); } catch (_) { bad++; }
  }
  return { list: out, bad, gym };
}
/** Reads the chosen files. → { list, bad: files that could not be read, gym: gym workouts left out }. onProgress gets 0…1. */
export async function readFiles(files, onProgress = () => {}) {
  const res = { list: [], bad: 0, gym: 0 };
  for (let i = 0; i < files.length; i++) {
    const say = (n) => onProgress((i + n) / files.length);
    try {
      const m = new Uint8Array(await files[i].slice(0, 4).arrayBuffer());
      if (m[0] === 0x50 && m[1] === 0x4b) { const z = await readZip(files[i], say); res.list.push(...z.list); res.bad += z.bad; res.gym += z.gym; }
      else { const got = await readTrack(files[i]); if (!got.length) res.bad++; res.list.push(...got); }
    } catch (_) { res.bad++; }
    say(1);
  }
  return res;
}
