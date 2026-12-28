// Reads body measurements that come from other places: text copied from a body scan or an iPhone shortcut,
// and the export file of Apple Health. Everything happens on the phone. Nothing here saves anything.
// Both readers return the same rows as settings.body: [{ d: '2026-12-25', weight: 70, fat: 20 }], one a day, oldest first.

const round1 = (n) => Math.round(n * 10) / 10;
const pad = (n) => String(n).padStart(2, '0');
const toRows = (days) => Object.keys(days).sort().map(d => ({ d, ...days[d] }));

// ───────── text ─────────
const MONTHS = { jan: 1, oca: 1, feb: 2, şub: 2, mar: 3, apr: 4, nis: 4, may: 5, jun: 6, haz: 6, jul: 7, tem: 7, aug: 8, ağu: 8, sep: 9, eyl: 9, oct: 10, eki: 10, nov: 11, kas: 11, dec: 12, ara: 12 };
const DATES = [
  [/(?<!\d)(\d{4})-(\d\d?)-(\d\d?)(?!\d)/, (m) => [+m[1], +m[2], +m[3]]],
  // Day first, unless that is impossible (12/28/2026).
  [/(?<!\d)(\d\d?)[./](\d\d?)[./](\d{4})(?!\d)/, (m) => (+m[2] > 12 ? [+m[3], +m[1], +m[2]] : [+m[3], +m[2], +m[1]])],
  [/(?<!\d)(\d\d?)\.? (\p{L}{3})\p{L}*\.?,? (\d{4})(?!\d)/u, (m) => [+m[3], MONTHS[m[2]], +m[1]]],
  [/(?<!\p{L})(\p{L}{3})\p{L}*\.? (\d\d?),? (\d{4})(?!\d)/u, (m) => [+m[3], MONTHS[m[1]], +m[2]]],
];
/** Takes the date out of a line: { d: '2026-12-25' or null, rest: the line without the date and clock time }. */
function takeDate(line) {
  let d = null; let rest = line;
  for (const [re, read] of DATES) {
    const m = rest.match(re); if (!m) continue;
    const [y, mo, day] = read(m); const x = new Date(y, mo - 1, day);
    if (!mo || x.getMonth() !== mo - 1 || x.getDate() !== day) continue;
    d = `${y}-${pad(mo)}-${pad(day)}`; rest = rest.replace(m[0], ' '); break;
  }
  return { d, rest: rest.replace(/(?<!\d)\d\d?:\d\d(:\d\d)?(\s?[ap]\.?m\b\.?)?/g, ' ') };
}

// First match wins, so the special names come before the general ones. null = a line to leave out.
const LABELS = [
  [/goal|target|ideal|change|hedef|değişim|subcutaneous|deri altı|segment|\b(left|right|trunk|arms?|legs?)\b|sağ |sol |gövde/, null],
  [/visceral.*(area|mass)|(iç|viseral).*(alan|kütle)/, null],
  [/visceral|iç yağ|viseral/, 'visceral'],
  [/fat[- ]free|lean (body|muscle)|lean mass|yağsız/, 'lean'],
  [/body fat|fat mass|fat percent|fat %|yağ oranı|yağ yüzdesi|yağ kütlesi|vücut yağı/, 'fat'],
  [/(skeletal )?muscle mass|skeletal muscle|kas kütlesi|iskelet kası/, 'muscle'],
  [/body water|vücut suyu|toplam su/, 'water'],
  [/bio(logical)? ?age|body age|metabolic age|biyolojik yaş|vücut yaşı|metabolik yaş/, 'bioAge'],
  [/waist (circumference|size)|^\W*waist|bel çevresi/, 'waist'],
  [/^\W*(body |total )?weight(?!\p{L})|^\W*(vücut )?ağırlı[kğ]|^\W*kilo(?!\p{L})/u, 'weight'],
];
const NUMBER = /(?<![\d.,])(\d{1,3}(?:[.,]\d+)?)\s*(kg|kilogram|lbs?|pounds?|%|cm|in\b|l\b|litres?|liters?|litre)?/;
const RANGE = { weight: [25, 350], fat: [2, 75], fatKg: [1, 250], muscle: [5, 150], lean: [15, 200], water: [10, 120], visceral: [0.1, 60], bioAge: [5, 120], waist: [35, 250] };

/** Which value is this, in kg / % / L / cm? null when the unit does not fit the name. */
function reading(key, label, m) {
  let n = +m[1].replace(',', '.'); const u = m[2] || '';
  const pct = u === '%' || (!u && /%|percent|oranı|yüzde/.test(label));
  let k = key;
  if (k === 'fat') {
    if (pct || (!u && !/mass|kütle/.test(label))) { if (n > 0 && n < 1) n *= 100; } // Apple Health writes 20 % as 0.2
    else k = 'fatKg';
  } else if (pct) return null; // for example muscle or water as a share of the weight
  if (/^(lb|pound)/.test(u)) n *= 0.45359237;
  if (u === 'in') n *= 2.54;
  const [lo, hi] = RANGE[k];
  return n >= lo && n <= hi ? [k, round1(n)] : null;
}

/**
 * Reads values from copied text, such as "Body Fat % 20.5" or "Kilo: 70,5 kg". The number may stand on the line below its name.
 * A date on the same line belongs to that value, a date on its own line to all the others. No date = today.
 */
export function parseBodyText(text, today) {
  const days = {}; const loose = {}; let shared = null; let wait = null;
  for (const raw of String(text || '').split(/\r?\n/)) {
    if (!raw.trim()) continue;
    // Turkish İ becomes i + a dot mark in lower case; the mark is dropped.
    const found = takeDate(raw.toLowerCase().replace(/\u0307/g, '').replace(/[\u00a0\u202f]/g, ' '));
    const d = found.d && found.d <= today ? found.d : null; const line = found.rest;
    const label = LABELS.find(([re]) => re.test(line));
    const m = line.match(NUMBER); let got = null;
    if (label) { wait = null; if (label[1]) { if (m) got = reading(label[1], line, m); else wait = { key: label[1], line }; } }
    else if (m && wait && !/\p{L}{3}/u.test(line.replace(m[0], ''))) { got = reading(wait.key, wait.line, m); wait = null; }
    else { if (d && !m) shared ||= d; wait = null; }
    if (!got) continue;
    const to = d ? (days[d] ||= {}) : loose;
    to[got[0]] ??= got[1];
  }
  if (Object.keys(loose).length) { const d = shared || today; days[d] = { ...loose, ...days[d] }; }
  return toRows(days);
}

// ───────── Apple Health export ─────────
const RECORD = /<Record\b[^>]*?\btype="HKQuantityTypeIdentifier(BodyMass|BodyFatPercentage|LeanBodyMass|WaistCircumference)"[^>]*>/g;
const HEALTH = { BodyMass: 'weight', BodyFatPercentage: 'fat', LeanBodyMass: 'lean', WaistCircumference: 'waist' };
const UNITS = { kg: 1, g: 0.001, lb: 0.45359237, st: 6.35029318, cm: 1, m: 100, in: 2.54, ft: 30.48 };

/** Collects the body values piece by piece, because the export can be hundreds of MB. The last value of a day counts. */
export function healthReader() {
  const days = {}; const at = {}; let buf = '';
  return {
    push(text) {
      buf += text; const cut = buf.lastIndexOf('<'); // an unfinished tag waits for the next piece
      if (cut < 0) { buf = ''; return; }
      this.scan(buf.slice(0, cut)); buf = buf.slice(cut);
    },
    scan(part) {
      for (const [tag, type] of part.matchAll(RECORD)) {
        const get = (a) => tag.match(new RegExp(`\\s${a}="([^"]*)"`))?.[1];
        const k = HEALTH[type]; const start = get('startDate') || ''; const d = start.slice(0, 10);
        const n = +get('value') * (k === 'fat' ? 1 : UNITS[get('unit')]); const v = round1(k === 'fat' && n <= 1 ? n * 100 : n);
        if (!/^\d{4}-\d\d-\d\d$/.test(d) || !(v >= RANGE[k][0] && v <= RANGE[k][1])) continue;
        if (start >= (at[d + k] || '')) { at[d + k] = start; (days[d] ||= {})[k] = v; }
      }
    },
    end() { this.scan(buf); buf = ''; return toRows(days); },
  };
}

/** Finds the big XML inside export.zip and returns its unpacked stream. The names differ per phone language, so the size decides. */
async function openZip(file) {
  const bytes = async (from, to) => new DataView(await file.slice(from, to).arrayBuffer());
  const tail0 = Math.max(0, file.size - 65557); const tail = await bytes(tail0, file.size);
  let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  const size = tail.getUint32(e + 12, true); const from = tail.getUint32(e + 16, true);
  const dir = await bytes(from, from + size); let best = null;
  for (let p = 0; p + 46 <= dir.byteLength && dir.getUint32(p, true) === 0x02014b50;) {
    const [nl, xl, cl] = [28, 30, 32].map(o => dir.getUint16(p + o, true));
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, nl));
    const x = { method: dir.getUint16(p + 10, true), packed: dir.getUint32(p + 20, true), full: dir.getUint32(p + 24, true), at: dir.getUint32(p + 42, true) };
    if (/\.xml$/i.test(name) && !/cda/i.test(name) && (!best || x.full > best.full)) best = x;
    p += 46 + nl + xl + cl;
  }
  if (!best || best.packed === 0xffffffff || best.at === 0xffffffff || ![0, 8].includes(best.method)) throw new Error('zip');
  const head = await bytes(best.at, best.at + 30);
  const start = best.at + 30 + head.getUint16(26, true) + head.getUint16(28, true);
  const part = file.slice(start, start + best.packed);
  return { size: best.packed, open: (count) => { const s = part.stream().pipeThrough(count); return best.method ? s.pipeThrough(new DecompressionStream('deflate-raw')) : s; } };
}

/** Reads export.zip (or the export.xml inside it). onProgress gets 0…1. */
export async function readHealthFile(file, onProgress = () => {}) {
  const magic = new DataView(await file.slice(0, 4).arrayBuffer());
  const zip = magic.byteLength === 4 && magic.getUint32(0, true) === 0x04034b50;
  const src = zip ? await openZip(file) : { size: file.size, open: (count) => file.stream().pipeThrough(count) };
  let seen = 0;
  const count = new TransformStream({ transform(chunk, c) { seen += chunk.byteLength; onProgress(Math.min(1, seen / src.size)); c.enqueue(chunk); } });
  const reader = src.open(count).getReader(); const text = new TextDecoder(); const out = healthReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; out.push(text.decode(value, { stream: true })); }
  return out.end();
}
