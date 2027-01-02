// Runs, rides and walks. All routes here are made up (the middle of the sea).
import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync, deflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import * as O from '../js/outdoor.js';
import { parseGpx, parseTcx, parseFit, parseCsv, stravaList, sportOf, readFiles } from '../js/trackimport.js';
import { validateBackup } from '../js/engine.js';
import { setLang, t } from '../js/i18n.js';

const T0 = Date.parse('2026-12-20T08:00:00Z'); const LAT = 1e5 / 111195; // 1e-5 of this = 1 m to the north
const iso = (s) => new Date(T0 + s * 1000).toISOString();
/** n steps of 10 m north, every 3 s (12 km/h). */
const steps = (n, from = 0) => Array.from({ length: n + 1 }, (_, i) => ({ lat: 10 + (from + i * 10) * LAT / 1e5, lon: -30, s: i * 3 }));
const gpx = (n, { type = 'running', name = 'Morning &amp; sea' } = {}) => `<?xml version="1.0"?><gpx creator="x"><metadata><time>${iso(0)}</time></metadata><trk><name>${name}</name><type>${type}</type><trkseg>${steps(n).map((p, i) => `<trkpt lat="${p.lat}" lon="${p.lon}"><ele>${5 + i / 10}</ele><time>${iso(p.s)}</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${i % 2 ? 150 : 140}</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>`).join('')}</trkseg></trk></gpx>`;

test('GPX: distance, time, pace per km, climb, heart rate and route', () => {
  const [a] = parseGpx(gpx(250));
  assert.equal(a.type, 'run'); assert.equal(a.name, 'Morning & sea'); assert.equal(a.date, iso(0));
  assert.ok(Math.abs(a.km - 2.5) < 0.01, a.km); assert.equal(a.sec, 750); assert.deepEqual(a.splits, [300, 300]);
  assert.ok(a.up >= 20 && a.up <= 25, a.up); assert.equal(a.hr, 145); assert.equal(a.hrMax, 150);
  const r = O.decodeRoute(a.route); assert.ok(Math.abs(r[0][0] - 10) < 1e-5 && Math.abs(r[0][1] + 30) < 1e-5);
});
test('standing still and a paused watch do not count as moving', () => {
  const p = steps(100).map(x => ({ lat: x.lat, lon: x.lon, t: T0 + x.s * 1000 })); const stop = { ...p[100], t: p[100].t + 600000 };
  assert.equal(O.fromTrack({ type: 'run', pts: [...p, stop] }).sec, 300);
  const far = steps(10, 5000).map(x => ({ lat: x.lat, lon: x.lon, t: T0 + 900000 + x.s * 1000 })); far[0].gap = true; // went on 4 km further
  const a = O.fromTrack({ type: 'run', pts: [...p, ...far] }); assert.ok(Math.abs(a.km - 1.1) < 0.01, a.km); assert.equal(a.sec, 330);
});
test('without a sport in the file the speed decides', () => {
  assert.equal(parseGpx(gpx(50, { type: '' }))[0].type, 'run'); assert.equal(O.guessType(5), 'walk'); assert.equal(O.guessType(22), 'ride');
  for (const [s, x] of [['Ride', 'ride'], ['E-Bike Ride', 'ride'], ['Trail Run', 'run'], ['Koşu', 'run'], ['KOŞU', 'run'], ['Yürüyüş', 'walk'], ['Hike', 'hike'], ['Rowing', 'other'], ['9', undefined], ['', undefined]]) assert.equal(sportOf(s), x, s);
});
test('TCX: totals per lap, indoor ride without a route', () => {
  const pt = (i) => `<Trackpoint><Time>${iso(i * 10)}</Time><DistanceMeters>${i * 80}</DistanceMeters><HeartRateBpm><Value>130</Value></HeartRateBpm></Trackpoint>`;
  const [a] = parseTcx(`<TrainingCenterDatabase><Activities><Activity Sport="Biking"><Id>${iso(0)}</Id><Lap StartTime="${iso(0)}"><TotalTimeSeconds>600</TotalTimeSeconds><DistanceMeters>4800</DistanceMeters><Calories>120</Calories><Track>${Array.from({ length: 61 }, (_, i) => pt(i)).join('')}</Track></Lap></Activity></Activities></TrainingCenterDatabase>`);
  assert.equal(a.type, 'ride'); assert.equal(a.km, 4.8); assert.equal(a.sec, 600); assert.equal(a.kcal, 120); assert.equal(a.hr, 130); assert.equal(a.route, undefined); assert.equal(a.splits.length, 4);
});

/** A small FIT file: records and one session. */
function fit(le = true) {
  const b = []; const put = (n, v) => { const d = new DataView(new ArrayBuffer(n)); d[n === 4 ? 'setInt32' : 'setUint16'](0, v, le); for (let i = 0; i < n; i++) b.push(d.getUint8(i)); };
  const def = (id, g, f) => { b.push(0x40 | id, 0, le ? 0 : 1); put(2, g); b.push(f.length, ...f.flat()); }; const t0 = T0 / 1000 - 631065600; const semi = (x) => Math.round(x * 2 ** 31 / 180);
  def(0, 20, [[253, 4, 0x86], [0, 4, 0x85], [1, 4, 0x85], [5, 4, 0x86], [2, 2, 0x84], [3, 1, 2]]);
  for (const [i, p] of steps(150).entries()) { b.push(0); put(4, t0 + p.s); put(4, semi(p.lat)); put(4, semi(p.lon)); put(4, i * 1000); put(2, (20 + 500) * 5); b.push(i ? 150 : 255); }
  def(1, 18, [[2, 4, 0x86], [7, 4, 0x86], [8, 4, 0x86], [9, 4, 0x86], [11, 2, 0x84], [5, 1, 0], [16, 1, 2]]);
  b.push(1); put(4, t0); put(4, 450000); put(4, 450000); put(4, 150000); put(2, 99); b.push(1, 148);
  const h = new DataView(new ArrayBuffer(12)); h.setUint8(0, 12); h.setUint32(4, b.length, true); h.setUint32(8, 0x2e464954, false);
  return Uint8Array.from([...new Uint8Array(h.buffer), ...b, 0, 0]);
}
test('FIT: both byte orders; empty values are left out', () => {
  for (const le of [true, false]) {
    const [a] = parseFit(fit(le).buffer);
    assert.equal(a.type, 'run'); assert.equal(a.km, 1.5); assert.equal(a.sec, 450); assert.equal(a.kcal, 99); assert.equal(a.hr, 148); assert.equal(a.hrMax, 150); assert.equal(a.date, iso(0)); assert.deepEqual(a.splits, [300]); assert.ok(a.route);
  }
  assert.throws(() => parseFit(new ArrayBuffer(20)));
});

function zip(files) { // [name, bytes]
  const parts = [], dir = []; let at = 0; const enc = new TextEncoder();
  for (const [name, data] of files) { const n = enc.encode(name), z = deflateRawSync(data); const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt16LE(n.length, 26); parts.push(h, n, z);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42); dir.push(c, n); at += 30 + n.length + z.length; }
  const d = Buffer.concat(dir); const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16); return new Blob([...parts, d, e]);
}
const CSV = `Activity ID,Activity Date,Activity Name,Activity Type,Activity Description,Elapsed Time,Distance,Filename,Moving Time,Distance,Elevation Gain
1,"Dec 20, 2026, 8:00:00 AM","Sea, slowly",Trail Run,"two
lines ""here""",750,2.50,activities/11.gpx.gz,750,2500,20
2,"Dec 21, 2026, 8:00:00 AM",Gym,Weight Training,,3600,0,activities/12.fit.gz,3600,0,
3,"Dec 22, 2026, 8:00:00 AM",Typed in,Walk,,3600,5.00,,3500,5000,
`;
test('the Strava download: names and sports from the list, gym work left out, broken files counted', async () => {
  assert.equal(parseCsv(CSV).length, 4); assert.equal(stravaList(CSV).loose.length, 1);
  const z = zip([['activities.csv', CSV], ['activities/11.gpx.gz', gzipSync(gpx(250))], ['activities/12.fit.gz', gzipSync(fit())], ['activities/13.gpx', 'nothing'], ['routes/1.gpx', gpx(50)]]);
  const res = await readFiles([z, new Blob([fit()]), new Blob(['hello'])]);
  assert.equal(res.gym, 1); assert.equal(res.bad, 2); assert.equal(res.list.length, 3);
  const run = res.list.find(a => a.name === 'Sea, slowly'); assert.equal(run.type, 'run'); assert.ok(run.route);
  const walk = res.list.find(a => a.type === 'walk'); assert.equal(walk.km, 5); assert.equal(walk.sec, 3500); assert.equal(walk.date, '2026-12-22T08:00:00.000Z');
});

test('adding again changes nothing that is saved', () => {
  const a = parseGpx(gpx(250)); const one = O.merge([], a); assert.equal(one.added, 1); one.list[0].name = 'My name';
  const two = O.merge(one.list, parseGpx(gpx(250))); assert.equal(two.added, 0); assert.equal(two.skipped, 1); assert.equal(two.list[0].name, 'My name');
  assert.deepEqual(O.cleanList(JSON.parse(JSON.stringify(one.list))), one.list);
  assert.deepEqual(O.cleanList(null), []); assert.deepEqual(O.cleanList([null, {}, { date: 'x', km: 1 }, { date: iso(0) }]), []);
  assert.equal(O.clean({ date: iso(0), km: 3, type: 'constructor' }).type, 'other');
});
test('a route survives packing; a long one keeps its shape with at most 400 points', () => {
  const pts = Array.from({ length: 5000 }, (_, i) => [10 + Math.sin(i / 300) / 50, -30 + i / 50000]); const few = O.thinRoute(pts);
  assert.equal(few.length, 400); assert.deepEqual(few[0], pts[0]); assert.deepEqual(few.at(-1), pts.at(-1));
  O.decodeRoute(O.encodeRoute(few)).forEach((p, i) => assert.ok(Math.abs(p[0] - few[i][0]) < 1e-5 && Math.abs(p[1] - few[i][1]) < 1e-5));
  assert.deepEqual(O.decodeRoute('_p~iF~ps|U_ulLnnqC_mqNvxq`@'), [[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]]); // Google's own example
  const v = O.routeView(O.encodeRoute(few), 340, 250); assert.ok(v.tiles.length >= 2 && v.tiles.length <= 12, String(v.tiles.length));
  for (const s of [v.start, v.end]) assert.ok(s[0] >= 0 && s[0] <= 340 && s[1] >= 0 && s[1] <= 250);
  assert.ok(Number.isFinite(O.routeView(O.encodeRoute([[10, 10], [10, 10]]), 340, 250).start[0]));
});
test('weeks run from Monday to Sunday', () => {
  const at = (d, h) => ({ id: d + h, date: new Date(2026, 11, d, h).toISOString(), type: 'run', km: 5, sec: 1500 });
  const w = O.weeks([at(20, 23), at(21, 0), at(27, 23)], 2, new Date(2026, 11, 24)); assert.deepEqual(w.map(x => x.n), [1, 2]); assert.equal(w[1].km, 10);
});
test('calories: from the file, or a marked estimate', () => {
  const p = { weightKg: 70 }; assert.deepEqual(O.kcalOf({ type: 'run', km: 10, sec: 3600, kcal: 700 }, p), { n: 700, est: false });
  const run = O.kcalOf({ type: 'run', km: 10, sec: 3600 }, p); assert.ok(run.est && run.n > 650 && run.n < 850, String(run.n)); // about 1 kcal per kg and km
  assert.equal(O.kcalOf({ type: 'other', sec: 600 }, p), null);
});
test('a backup may hold activities; an old one without them is fine', () => {
  const base = { app: 'gymapp', sessions: [] }; assert.equal(validateBackup(base).activities, undefined);
  assert.equal(validateBackup({ ...base, activities: [] }).activities.length, 0); assert.throws(() => validateBackup({ ...base, activities: {} }));
});
test('every text of the Activities tab has a Turkish translation', () => {
  const src = readFileSync(new URL('../js/outdoorview.js', import.meta.url), 'utf8'); const keys = [...src.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'"));
  const all = [...keys, ...Object.values(O.TYPES), '{n} activity', '{n} activities', 'tab:Activity']; assert.ok(all.length > 70);
  const dict = readFileSync(new URL('../js/i18n.js', import.meta.url), 'utf8'); setLang('tr');
  for (const k of all) { assert.ok(dict.includes(`'${k.replace(/'/g, "\\'")}':`), k); assert.ok(t(k)); } setLang('en');
});
