// Run with: npm test   (or: node --test tests/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as B from '../js/body.js';
import * as BP from '../js/bodyplan.js';
import { parseBodyText, parseScans, addsUp, healthReader, readHealthFile } from '../js/bodyimport.js';
import { deflateRawSync } from 'node:zlib';
import * as F from '../js/focus.js';
import * as C from '../js/coach.js';
import { setLang, tDyn } from '../js/i18n.js';
import { TEMPLATES, FOCUS_AREAS, STRETCHES } from '../js/data/program.js';
import * as P from '../js/progress.js';
import { finishStats, finishPages } from '../js/finish.js';
import { lineChart, barChart } from '../js/chart.js';
import { EX } from '../js/data/exercises.js';
import { LOAD } from '../js/data/joints.js';

const freshState = () => ({ sessions: [], settings: E.DEFAULT_SETTINGS(), core: E.DEFAULT_CORE(), notes: {} });

// The exercises without the stretches around them.
const lifts = (s) => s.items.filter(i => !E.isStretch(i));

// Builds a finished session the same way the app does, ticking every set at the given weight/reps.
function doSession(state, tpl, { w = 40, r = 10 } = {}) {
  const s = E.buildSession(tpl, state);
  for (const it of s.items) for (const st of it.sets) { st.w = it.block === 'core' ? st.w : w; st.r = it.block === 'core' ? it.target.r : r; st.done = true; }
  state.sessions.push(s);
  E.finishSession(s, state);
  return s;
}

test('rotation goes A → B → C → A', () => {
  const st = freshState();
  const seen = [];
  for (let i = 0; i < 4; i++) { const t = E.nextTemplate(st); seen.push(t); doSession(st, t); }
  assert.deepEqual(seen, ['A', 'B', 'C', 'A']);
});

test('main lift stays for MAIN_BLOCK sessions of that workout, then rotates', () => {
  const slot = TEMPLATES.A.slots.find(s => s.role === 'main');
  const st = freshState();
  const picks = [];
  for (let occ = 0; occ < E.MAIN_BLOCK * 2; occ++) picks.push(E.pickExercise(slot, st, occ));
  assert.equal(new Set(picks.slice(0, E.MAIN_BLOCK)).size, 1);
  assert.equal(new Set(picks.slice(E.MAIN_BLOCK)).size, 1);
  assert.notEqual(picks[0], picks[E.MAIN_BLOCK]);
});

test('a long break does not rotate the main lift', () => {
  const slot = TEMPLATES.A.slots.find(s => s.role === 'main');
  const st = freshState();
  const before = E.pickExercise(slot, st, 1);
  st.settings.startDate = new Date(Date.now() - 90 * 86400000).toISOString(); // started 3 months ago
  assert.equal(E.pickExercise(slot, st, 1), before);
});

test('gentle progression: top of the range once → same weight; twice in a row → small step up', () => {
  const st = freshState();
  const s = doSession(st, 'A', { w: 40, r: 12 });
  const main = s.items.find(i => i.block === 'main');
  let t = E.strengthTarget(main.exId, [8, 12], 'main', st);
  assert.equal(t.w, 40); assert.equal(t.r, 12);
  doSession(st, 'B'); doSession(st, 'C');
  doSession(st, 'A', { w: 40, r: 12 });
  t = E.strengthTarget(main.exId, [8, 12], 'main', st);
  assert.equal(t.w, 42.5, 'machine goes up 2.5 kg, not 5'); assert.equal(t.r, 8);
});

test('gentle progression: a top-of-range session after a weaker one does not raise the weight yet', () => {
  const st = freshState();
  const s = doSession(st, 'A', { w: 40, r: 10 });
  doSession(st, 'B'); doSession(st, 'C');
  doSession(st, 'A', { w: 40, r: 12 });
  const t = E.strengthTarget(s.items.find(i => i.block === 'main').exId, [8, 12], 'main', st);
  assert.equal(t.w, 40);
});

test('load step: 2.5 kg on machines below 100 kg, own step otherwise', () => {
  assert.equal(E.loadStep({ inc: 5 }, 40), 2.5);
  assert.equal(E.loadStep({ inc: 5 }, 120), 5);
  assert.equal(E.loadStep({ inc: 2 }, 14), 2);
});

test('double progression: inside the range → same weight, one more rep', () => {
  const st = freshState();
  const s = doSession(st, 'A', { w: 40, r: 9 });
  const main = s.items.find(i => i.block === 'main');
  const t = E.strengthTarget(main.exId, [8, 12], 'main', st);
  assert.equal(t.w, 40);
  assert.equal(t.r, 10);
});

test('core ladder levels up after 2 successful sessions, never down', () => {
  const st = freshState();
  const skill = 'brace';
  st.core.pointer = 0;
  // B has 2 core slots, so brace is hit on B every other core rotation; drive it directly.
  for (let i = 0; i < 2; i++) {
    const it = E.coreItem(skill, st);
    it.sets.forEach(x => { x.done = true; x.r = it.target.r; });
    const s = { id: 'c' + i, date: new Date().toISOString(), status: 'active', template: 'B', items: [it], startedAt: Date.now(), warmup: {} };
    st.sessions.push(s); E.finishSession(s, st);
  }
  assert.equal(st.core.levels[skill], 2);
  const it = E.coreItem(skill, st); // failed session
  const s = { id: 'fail', date: new Date().toISOString(), status: 'active', template: 'B', items: [it], startedAt: Date.now(), warmup: {} };
  st.sessions.push(s); E.finishSession(s, st);
  assert.equal(st.core.levels[skill], 2);
});

test('a session saved by the old app version still works', () => {
  // Exact shape the previous version stored in IndexedDB.
  const old = {
    id: 'abc123lq0x1', date: '2026-12-14T17:05:00.000Z', status: 'done', template: 'A', number: 1, phase: 1,
    warmup: { exId: 'treadmill', minutes: 8, done: true },
    items: [{ uid: 'u1', block: 'main', slotId: 'A_chest_main', exId: 'chest_press_machine', unit: 'reps', rest: 120, reps: [8, 12],
      target: { w: '', r: 12, note: '' }, sets: [{ w: 30, r: 12, done: true }, { w: 30, r: 12, done: true }, { w: 30, r: 11, done: true }] }],
    startedAt: 1765731900000, notes: '', durationMin: 55,
  };
  const st = { ...freshState(), sessions: [old] };
  st.settings.startDate = '2026-12-14T17:00:00.000Z';
  assert.equal(E.nextTemplate(st), 'B');
  assert.equal(E.history('chest_press_machine', st).length, 1);
  assert.equal(E.strengthTarget('chest_press_machine', [8, 12], 'main', st).w, 30);
  assert.ok(E.buildSession('A', st).items.length > 0);
});

test('backup validation accepts a real backup and rejects broken ones before anything is deleted', () => {
  const ok = { app: 'gymapp', version: 1, exportedAt: '2026-12-20T10:00:00.000Z', sessions: [{ id: 'a', date: '2026-12-14T17:05:00.000Z', items: [] }], settings: {}, core: {} };
  assert.equal(E.validateBackup(ok).sessions.length, 1);
  assert.deepEqual(E.validateBackup({ ...ok, notes: undefined }).notes, {});
  assert.throws(() => E.validateBackup({ app: 'other' }));
  assert.throws(() => E.validateBackup({ app: 'gymapp' }));
  assert.throws(() => E.validateBackup({ ...ok, sessions: [{ id: 1 }] }));
});

test('localDay uses the local calendar day', () => {
  assert.equal(E.localDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('old saved core progress gets the new "Lower abs" skill at level 1, nothing else changes', () => {
  const saved = { levels: { brace: 3, flexion: 2, antirot: 1, lateral: 4 }, wins: { brace: 1, flexion: 0, antirot: 0, lateral: 1 }, pointer: 3, coreSessions: 7, streak: 2, best: 5, badges: ['core1', 'core5'] };
  const c = E.mergeCore(saved);
  assert.deepEqual(c.levels, { ...saved.levels, lower: 1 });
  assert.equal(c.wins.lower, 0);
  assert.equal(c.coreSessions, 7);
  assert.deepEqual(c.badges, ['core1', 'core5']);
});

test('a core-only workout counts for core but does not change the A → B → C rotation', () => {
  const st = freshState();
  doSession(st, 'A');
  const cs = E.buildCoreSession(st);
  assert.equal(cs.items.length, 5);
  for (const it of cs.items) for (const x of it.sets) { x.done = true; x.r = it.target.r; }
  st.sessions.push(cs); E.finishSession(cs, st);
  assert.equal(E.nextTemplate(st), 'B');
  assert.equal(E.buildSession('B', st).number, 2);
  assert.equal(st.core.coreSessions, 1);
});

test('an extra core move can be added to any workout and saved', () => {
  const st = freshState();
  const s = E.buildSession('A', st);
  const it = E.addedCoreItem('russian_twist', st);
  s.items.push(it);
  it.sets.forEach(x => { x.done = true; });
  st.sessions.push(s);
  assert.doesNotThrow(() => E.finishSession(s, st));
  assert.ok(E.alternatives(it, st).length > 0);
  assert.equal(E.history('russian_twist', st).length, 1);
});

test('core exercise logged with no workout today becomes a new core session in history', () => {
  const st = freshState();
  const it = E.addedCoreItem('brace', st); it.sets.forEach(x => { x.done = true; });
  const res = E.logCoreItem(it, st, Date.now() - 5 * 60000);
  assert.equal(res.where, 'new');
  assert.equal(res.session.status, 'done');
  assert.equal(E.done(st).length, 1);
  assert.equal(E.nextTemplate(st), 'A'); // a core session doesn't move the A/B/C rotation
  assert.equal(st.core.coreSessions, 1);
});

test('core exercise logged after a finished workout today is added to that workout', () => {
  const st = freshState();
  const s = doSession(st, 'A');
  const it = E.addedCoreItem('plank', st); it.sets.forEach(x => { x.done = true; });
  const res = E.logCoreItem(it, st);
  assert.equal(res.where, 'today');
  assert.equal(res.session.id, s.id);
  assert.equal(E.done(st).length, 1);
  assert.ok(s.items.some(i => i.exId === 'plank'));
});

test('core exercise logged during a workout goes into that workout', () => {
  const st = freshState();
  const a = E.buildSession('B', st); st.sessions.push(a);
  const res = E.logCoreItem(E.addedCoreItem('russian_twist', st), st);
  assert.equal(res.where, 'active');
  assert.equal(a.items[a.items.length - 1].exId, 'russian_twist');
});

test('minutes come from start/end times; old sessions keep their saved duration', () => {
  assert.equal(E.sessionMinutes({ startedAt: 0, endedAt: 50 * 60000, durationMin: 3 }), 50);
  assert.equal(E.sessionMinutes({ startedAt: 0, durationMin: 42 }), 42);
  assert.equal(E.sessionMinutes({ startedAt: 0 }), null);
});

test('calories: 60 min of weights at 68 kg ≈ 240 kcal (MET 3.5)', () => {
  const s = { template: 'A', startedAt: 0, endedAt: 60 * 60000, warmup: { exId: 'treadmill', minutes: 0, done: false } };
  assert.equal(E.sessionCalories(s, { weightKg: 68, heightCm: 169, age: 34, sex: '' }), 238);
  const male = E.sessionCalories(s, { weightKg: 68, heightCm: 169, age: 34, sex: 'm' });
  assert.ok(male > 220 && male < 250, String(male));
});

test('old saved settings (no pattern saved) keep the A → B → C order from the last workout', () => {
  const st = freshState();
  doSession(st, 'A'); doSession(st, 'B');
  // simulate settings saved by an older version: no pattern / patternPos keys
  delete st.settings.pattern; delete st.settings.patternPos;
  assert.equal(E.nextTemplate(st), 'C');
});

test('pattern A-C-A-C-B repeats with fewer leg days', () => {
  const st = freshState();
  E.setPattern(['A', 'C', 'A', 'C', 'B'], st);
  const seen = [];
  for (let i = 0; i < 7; i++) { const t = E.nextTemplate(st); seen.push(t); doSession(st, t); }
  assert.deepEqual(seen, ['A', 'C', 'A', 'C', 'B', 'A', 'C']);
});

test('doing a different workout than planned keeps the pattern going from there', () => {
  const st = freshState();
  E.setPattern(['A', 'B', 'C'], st);
  doSession(st, 'C'); // planned A, did C
  assert.equal(E.nextTemplate(st), 'A');
});

test('changing the pattern keeps the next workout when it is in the new pattern', () => {
  const st = freshState();
  doSession(st, 'A'); // next would be B
  E.setPattern(['A', 'C', 'A', 'C', 'B'], st);
  assert.equal(E.nextTemplate(st), 'B');
});

test('rest times come from settings: main lifts, other exercises, core', () => {
  const st = freshState();
  const s = E.buildSession('B', st);
  const main = s.items.find(i => i.block === 'main' && E.slotFor(i)?.role === 'main');
  const acc = s.items.find(i => i.block === 'main' && E.slotFor(i)?.role === 'acc');
  const core = s.items.find(i => i.block === 'core');
  assert.equal(E.restFor(main, st.settings), 120);
  assert.equal(E.restFor(acc, st.settings), 90);
  assert.equal(E.restFor(core, st.settings), 60);
  st.settings.rest = { main: 150, acc: 75, core: 45 };
  assert.deepEqual([E.restFor(main, st.settings), E.restFor(acc, st.settings), E.restFor(core, st.settings)], [150, 75, 45]);
  assert.equal(E.restFor(main, {}), 120); // old settings without rest
});

test('pec fly and rear delt fly machines are swap choices but never picked automatically', () => {
  const st = freshState();
  const s = E.buildSession('A', st);
  const chest = s.items.find(i => i.slotId === 'A_chest_main');
  const row = s.items.find(i => i.slotId === 'A_row');
  assert.ok(E.alternatives(chest, st).includes('pec_deck'));
  assert.ok(E.alternatives(row, st).includes('reverse_pec_deck'));
  assert.equal(chest.exId, 'chest_press_machine');
});

test('warm-up: treadmill 8 min, 1 km at 0% (7.5 km/h walk) → ACSM calories', () => {
  const r = E.warmupStats({ exId: 'treadmill', minutes: 8, km: 1, incline: 0 }, { weightKg: 68 });
  assert.equal(r.kmh, 7.5);
  assert.equal(r.pace, 8);
  // S = 125 m/min → VO2 = 3.5 + 12.5 = 16 ml/kg/min → 16 × 68 / 1000 × 5 × 8 = 43.5 kcal
  assert.equal(r.kcal, 44);
  const run = E.warmupStats({ exId: 'treadmill', minutes: 10, km: 1.5, incline: 1 }, { weightKg: 68 });
  assert.ok(run.kcal > 80 && run.kcal < 120, run.kcal);
  // no distance: MET × time like before
  assert.equal(E.warmupStats({ exId: 'treadmill', minutes: 8 }, { weightKg: 68 }).kcal, Math.round(68 * 4.3 * 8 / 60));
});

test('workout length: 30 min = 2 fewer main + 1 fewer finisher, 60 min = 2 more + 1 more', () => {
  const st = freshState();
  const count = (mins) => { st.settings.duration = mins; const s = E.buildSession('B', st);
    return [lifts(s).filter(i => i.block !== 'finisher').length, s.items.filter(i => i.block === 'finisher').length]; };
  const [m45, f45] = count(45);
  assert.deepEqual(count(30), [m45 - 2, f45 - 1]);
  assert.deepEqual(count(60), [m45 + 2, f45 + 1]);
  st.settings.duration = 30;
  const s30 = E.buildSession('A', st);
  assert.ok(s30.items.some(i => E.slotFor(i)?.role === 'main'), 'main lifts are kept');
  delete st.settings.duration; // old settings
  assert.equal(lifts(E.buildSession('B', st)).filter(i => i.block !== 'finisher').length, m45);
});

test('focus area biceps: the core slots of B become biceps exercises; core ladder untouched', () => {
  const st = freshState();
  st.settings.focus = 'biceps';
  const s = E.buildSession('B', st);
  assert.equal(s.items.filter(i => i.block === 'core').length, 0);
  const extra = s.items.filter(i => i.block === 'extra');
  assert.equal(extra.length, 2);
  assert.ok(extra.every(i => i.focus === 'biceps' && i.unit === 'reps'));
  assert.ok(E.alternatives(extra[0], st).includes('cable_curl') || extra[0].exId === 'cable_curl');
  st.sessions.push(s); E.finishSession(s, st);
  assert.equal(st.core.pointer, 0); assert.equal(st.core.coreSessions, 0);
});

test('focus exercise logged on its own becomes an extra session, not a core session', () => {
  const st = freshState(); st.settings.focus = 'triceps';
  const it = E.focusItem('rope_pushdown', 'triceps', st); it.sets[0].done = true; it.sets[0].w = 20;
  const res = E.logCoreItem(it, st, Date.now() - 5 * 60000);
  assert.equal(res.where, 'new'); assert.equal(res.session.template, 'FOCUS');
  assert.equal(st.core.coreSessions, 0);
  assert.ok(E.isCoreOnly(res.session));
  assert.ok(E.sessionCalories(res.session, st.settings.profile) > 0);
});

test('rest between different exercises: 2:00 by default and adjustable', () => {
  const st = freshState();
  const it = lifts(E.buildSession('A', st))[2];
  assert.equal(E.restFor(it, st.settings, true), 120);
  st.settings.rest.between = 150; assert.equal(E.restFor(it, st.settings, true), 150);
  assert.equal(E.restFor(it, { rest: { main: 120, acc: 90, core: 60 } }, true), 120); // saved before this setting existed
});

test('treadmill incline counts for calories even without distance', () => {
  const flat = E.warmupStats({ exId: 'treadmill', minutes: 8, incline: 0 }, { weightKg: 68 }).kcal;
  const hill = E.warmupStats({ exId: 'treadmill', minutes: 8, incline: 6 }, { weightKg: 68 }).kcal;
  assert.equal(flat, Math.round(68 * 4.3 * 8 / 60));
  assert.ok(hill > flat * 1.5, `${hill} vs ${flat}`);
});

test('added main exercise: main block, history weights, swap options', () => {
  const state = freshState();
  doSession(state, 'A', { w: 50, r: 10 });
  const it = E.addedMainItem('leg_press', state);
  assert.equal(it.block, 'main'); assert.equal(it.added, true); assert.equal(it.sets.length, 3);
  assert.ok(E.mainByGroup('Legs', state).includes('leg_press'));
  assert.equal(E.mainByGroup('Core', state).length, 0);
  const s = E.buildSession('B', state);
  assert.ok(E.mainSuggestions(s, state).length > 3);
  assert.ok(E.alternatives(it, state).length > 0);
});

test('added main exercise takes the last weight used', () => {
  const state = freshState();
  const s = doSession(state, 'A', { w: 50, r: 10 });
  const ex = s.items.find(i => i.block === 'main').exId;
  const it = E.addedMainItem(ex, state);
  assert.ok(+it.target.w >= 50);
});

test('every exercise in the library has a 3D movement that can be posed from start to end', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const { EXERCISES } = await import('../js/data/exercises.js');
  const { HAS_3D } = await import('../js/player3d.js');
  const { MOVES, at } = await import('../js/3d/moves.js');
  const { setLang, t } = await import('../js/i18n.js');
  const ids = EXERCISES.map(e => e.id).sort();
  assert.deepEqual([...HAS_3D].sort(), ids); assert.deepEqual(Object.keys(MOVES).sort(), ids);
  const finite = (v) => typeof v === 'number' ? assert.ok(Number.isFinite(v)) : v && typeof v === 'object' && Object.values(v).forEach(finite);
  setLang('tr');
  for (const [id, m] of Object.entries(MOVES)) {
    for (const p of [0, .3, .7, 1]) { const x = m.pose(p); assert.ok(x.arm && x.leg && (x.hip || x.chestAt), id); finite(x); }
    for (const s of [0, .4, 1.7, 5]) { const x = at(m, s); assert.ok(m.phases[x.phase], id); assert.ok(x.p >= 0 && x.p <= 1, id); }
    for (const n of m.phases) assert.notEqual(t(n), n, `no Turkish text for "${n}"`);
  }
  setLang('en');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of sw.match(/\['stage.js'[^\]]*\]/)[0].match(/[\w.-]+\.(json|js)/g)) assert.ok(existsSync(new URL('../js/3d/' + f, import.meta.url)), f);
});

test('every 3D movement has a small moving picture and a still one, and both files use the same cache name', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const { HAS_3D, PREVIEW_CACHE, preview3d, still3d } = await import('../js/player3d.js');
  for (const id of HAS_3D) for (const u of [preview3d(id), still3d(id)]) assert.ok(existsSync(new URL('../' + u, import.meta.url)), u);
  assert.ok(readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes(`'${PREVIEW_CACHE}'`));
});

test('isRecord: best set ever, checked as soon as the set is finished', () => {
  const st = freshState();
  const first = E.buildSession('A', st); const x0 = first.items.find(i => i.block === 'main');
  Object.assign(x0.sets[0], { w: 40, r: 10, done: true });
  assert.equal(E.isRecord(first, x0, 0, st), false, 'nothing to compare with yet');
  doSession(st, 'A', { w: 40, r: 10 });
  const s = E.buildSession('A', st); st.sessions.push(s);
  const it = s.items.find(i => i.exId === x0.exId);
  Object.assign(it.sets[0], { w: 40, r: 10 });
  assert.equal(E.isRecord(s, it, 0, st), false, 'not finished');
  it.sets[0].done = true; assert.equal(E.isRecord(s, it, 0, st), false, 'same as before');
  it.sets[0].r = 12; assert.equal(E.isRecord(s, it, 0, st), true);
  Object.assign(it.sets[1], { w: 40, r: 12, done: true }); assert.equal(E.isRecord(s, it, 1, st), false, 'same as the set before');
  it.sets[1].w = 45; assert.equal(E.isRecord(s, it, 1, st), true);
  const core = s.items.find(i => i.block === 'core');
  if (core) { Object.assign(core.sets[0], { w: 200, r: 20, done: true }); assert.equal(E.isRecord(s, core, 0, st), false); }
});

test('warm-up sets: two light sets, apart from the real ones; none without a weight', () => {
  const st = freshState(); doSession(st, 'A', { w: 50, r: 10 });
  const it = lifts(E.buildSession('A', st))[0];
  assert.deepEqual(E.warmSets({ ...it, exId: 'chest_press_machine', target: { w: 50 } }).map(x => [x.w, x.r]), [[20, 6], [40, 6]]);
  assert.deepEqual(E.warmSets({ ...it, target: { w: '' } }), []);
  assert.deepEqual(E.warmSets({ ...it, target: { w: 6 } }), []);
});

test('superset: partner first, rest after both, uneven sets still finish', () => {
  const st = freshState(); const s = E.buildSession('A', st); const [a, , c] = lifts(s);
  a.sets.length = 3; c.sets.length = 2; E.pairItems(s, a, c);
  assert.equal(lifts(s)[1], c); assert.equal(E.mateOf(s, a), c);
  const log = []; let cur = a;
  for (let k = 0; k < 5; k++) { cur.sets.find(x => !x.done).done = true; const n = E.supersetNext(s, cur); log.push((cur === a ? 'a' : 'c') + (n ? (n.rest ? '+rest' : '') : ' end')); if (n) cur = n.go; }
  assert.deepEqual(log, ['a', 'c+rest', 'a', 'c+rest', 'a end']);
  assert.equal(E.swapItem(a, 'pec_deck', st).ss, a.ss, 'swapping keeps the pair');
  assert.equal(E.pairScore('chest_press_machine', 'seated_cable_row'), 2); assert.equal(E.pairScore('chest_press_machine', 'pec_deck'), 0);
});

test('body: weekly sets, rest estimate and measurements', () => {
  const st = freshState(); const now = new Date(2026, 11, 25, 12);
  const set = { w: 40, r: 10, done: true };
  const mk = (id, day, exId, n, w = 40) => ({ id, template: 'A', status: 'done', date: new Date(2026, 11, day, 10).toISOString(), startedAt: +new Date(2026, 11, day, 10), endedAt: +new Date(2026, 11, day, 11), items: [{ exId, block: 'main', unit: 'reps', sets: Array.from({ length: n }, () => ({ ...set, w })) }] });
  st.sessions = [mk('1', 18, 'chest_press_machine', 3), mk('2', 21, 'leg_press', 3), mk('3', 24, 'chest_press_machine', 3, 50)];
  const w = B.weekSummary(st, 0, now); // Mon 21 – Sun 27 December
  assert.deepEqual([w.workouts, w.minutes, w.sets, w.records, w.volume], [2, 120, 6, 1, 2700]);
  assert.equal(B.weekSummary(st, -1, now).workouts, 1);
  assert.equal(B.muscleSets(w.sessions, ['chest']), 3); assert.equal(B.muscleSets(w.sessions, ['triceps']), 1.5);
  assert.equal(B.restLeft(st, ['chest'], +now), 23); assert.equal(B.restLeft(st, ['quads'], +now), 0); assert.equal(B.restLeft(st, ['calves'], +now), 0);
  let log = B.setBodyEntry(undefined, '2026-12-25', { weight: '68,4', waist: '' });
  assert.deepEqual(log, [{ d: '2026-12-25', weight: 68.4 }]);
  log = B.setBodyEntry(log, '2026-12-01', { weight: 70, waist: 84 });
  assert.deepEqual(B.bodyPoints(log, 'weight').map(p => p.value), [70, 68.4]);
  assert.equal(B.setBodyEntry(log, '2026-12-01', {}).length, 1);
});

test('warm-up: the treadmill is the default machine in every workout, unless it is excluded', () => {
  const st = freshState();
  for (let i = 0; i < 4; i++) assert.equal(doSession(st, E.nextTemplate(st)).warmup.exId, 'treadmill');
  st.settings.excluded = ['treadmill'];
  assert.notEqual(E.buildSession('A', st).warmup.exId, 'treadmill');
});

test('warm-up kcal: the distance counts on the bike, rower and cross trainer too', () => {
  const base = { minutes: 10, sec: 600 };
  for (const exId of ['bike', 'recumbent_bike', 'rower', 'cross_trainer']) {
    const slow = E.warmupStats({ ...base, exId, km: 1 }).kcal;
    const fast = E.warmupStats({ ...base, exId, km: 4 }).kcal;
    assert.ok(fast > slow, exId + ' faster → more kcal');
  }
  assert.equal(E.warmMet('bike', 0), null);
  assert.equal(E.warmMet('bike', 20), 8.0);
  assert.equal(E.warmMet('rower', 3.6 * Math.cbrt(100 / 2.8)), 7.0); // 100 W
  // no distance: same as before
  assert.equal(E.warmupStats({ ...base, exId: 'bike' }).kcal, E.warmupStats({ ...base, exId: 'bike', km: 0 }).kcal);
  // the treadmill keeps the ACSM equations
  assert.ok(E.warmupStats({ ...base, exId: 'treadmill', km: 1 }).kmh === 6);
});

test('days a week: 3 = the classic A/B/C; other choices rotate their own balanced plan; history stays', () => {
  const st = freshState();
  assert.deepEqual(E.patternOf(st), ['A', 'B', 'C']); assert.equal(E.daysOf(st), 3);
  doSession(st, 'A'); doSession(st, 'B');
  const before = JSON.stringify(st.sessions);
  E.setDays(st, 4); assert.equal(E.nextTemplate(st), 'U2'); // the last one was B (legs), so it goes on after it
  const seen = []; for (let i = 0; i < 8; i++) { const k = E.nextTemplate(st); seen.push(k); doSession(st, k); }
  assert.deepEqual(seen, ['U2', 'L2', 'U1', 'B', 'U2', 'L2', 'U1', 'B']);
  assert.equal(JSON.stringify(st.sessions.slice(0, 2)), before);
  for (const n of [2, 5, 6]) { E.setDays(st, n); const s = E.buildSession(E.nextTemplate(st), st); assert.ok(s.items.length >= 5, n + ' days: a full workout'); assert.ok(s.number > 10); }
  E.setDays(st, 3); assert.ok(['A', 'B', 'C'].includes(E.nextTemplate(st)));
  // every muscle group is trained in each weekly plan
  for (const n of [2, 3, 4, 5, 6]) {
    E.setDays(st, n); const groups = new Set();
    for (const k of E.patternOf(st)) for (const it of E.buildSession(k, st).items) groups.add(EX[it.exId].group);
    for (const g of ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core']) assert.ok(groups.has(g), `${n} days: ${g}`);
  }
});

test('injuries: only exercises that load the area a lot are left out (holding a dumbbell is fine for the wrist)', () => {
  const st = freshState();
  st.settings.injuries = [{ area: 'wrist', kind: 'perm' }];
  assert.ok(E.isOut('ez_curl', st)); assert.ok(E.isOut('lat_pulldown_underhand', st));
  assert.ok(!E.isOut('db_hammer_curl', st)); assert.ok(!E.isOut('db_lateral', st)); assert.ok(!E.isOut('goblet_squat', st));
  for (const k of ['A', 'B', 'C']) for (let o = 0; o < 6; o++) { const s = E.buildSession(k, st); for (const it of s.items) assert.equal(E.hurts(it.exId, st).length, 0, it.exId); doSession(st, k); }
  // strict: any load on it
  st.settings.injuries = [{ area: 'wrist', kind: 'perm', strict: true }];
  assert.ok(E.isOut('chest_press_machine', st)); assert.ok(!E.isOut('pec_deck', st));
  // knee: the session still has legs work that is easy on the knee
  st.settings.injuries = [{ area: 'knee', kind: 'temp', at: E.strengthDone(st).length }];
  const b = E.buildSession('B', st); assert.ok(b.items.every(it => !E.hurts(it.exId, st).length)); assert.ok(b.items.some(it => EX[it.exId].group === 'Legs'));
  assert.equal(E.injuriesToCheck(st).length, 0);
  for (let i = 0; i < 10; i++) doSession(st, E.nextTemplate(st));
  assert.equal(E.injuriesToCheck(st).length, 1);
  // alternatives never offer a move that hurts
  st.settings.injuries = [{ area: 'elbow', kind: 'perm' }];
  const it = E.buildSession('C', st).items.find(i => i.block === 'main');
  assert.ok(E.alternatives(it, st).every(id => !E.hurts(id, st).length));
});

test('week goal and streak: weeks in a row with your number of workouts', () => {
  const st = freshState(); st.settings.days = 2;
  const add = (daysAgo) => { const s = E.buildSession('F1', st); s.status = 'done'; s.date = new Date(Date.now() - daysAgo * 86400000).toISOString(); st.sessions.push(s); };
  const now = new Date(); const dow = (now.getDay() + 6) % 7; // days since Monday
  add(dow + 1); add(dow + 3); add(dow + 8); add(dow + 9); // 2 weeks before this one: 2 each
  let g = E.weekGoal(st); assert.equal(g.goal, 2); assert.equal(g.done, 0); assert.equal(g.streak, 2);
  add(0); add(0); g = E.weekGoal(st); assert.equal(g.done, 2); assert.equal(g.streak, 3);
});

test('every exercise has a body-area load entry', async () => {
  const { LOAD, AREAS } = await import('../js/data/joints.js');
  const ids = new Set(AREAS.map(a => a.id));
  for (const e of Object.values(EX)) { assert.ok(LOAD[e.id], `missing LOAD for ${e.id}`); for (const [k, v] of Object.entries(LOAD[e.id])) { assert.ok(ids.has(k), `${e.id}: unknown area ${k}`); assert.ok(v === 1 || v === 2); } }
});

test('stretches: 1 at the end for 30 min, 2 for 45 and 60 min, in every plan, after everything else', () => {
  for (const tpl of Object.keys(TEMPLATES)) for (const [mins, warm, end] of [[30, 2, 1], [45, 3, 2], [60, 3, 2]]) {
    const st = freshState(); st.settings.duration = mins; const s = E.buildSession(tpl, st);
    const at = (b) => s.items.map((it, i) => (it.block === b ? i : -1)).filter(i => i >= 0);
    assert.deepEqual(at('mobility'), [...Array(warm).keys()], `${tpl} ${mins} warm-up`);
    assert.deepEqual(at('stretch'), Array.from({ length: end }, (_, i) => s.items.length - end + i), `${tpl} ${mins} end`);
    const str = s.items.filter(E.isStretch).map(i => i.exId); assert.equal(new Set(str).size, str.length, `${tpl} ${mins} no stretch twice`);
    for (const it of s.items.filter(E.isStretch)) assert.ok(it.sets.every(x => x.w === '' && +x.r >= 15 && +x.r <= 60), it.exId);
  }
  const st = freshState(); st.settings.stretch = false;
  assert.ok(!E.buildSession('A', st).items.some(E.isStretch), 'can be turned off');
});

test('stretches: no planned move leans on the wrists; none that loads a sore joint', () => {
  const area = (id) => LOAD[id];
  for (const tpl of Object.keys(TEMPLATES)) for (const a of ['wrist', 'shoulder', 'knee', 'lower_back', 'hip', 'neck']) for (let n = 0; n < 4; n++) {
    const st = freshState(); st.settings.injuries = [{ area: a, kind: 'perm' }];
    for (let i = 0; i < n; i++) doSession(st, tpl);
    const s = E.buildSession(tpl, st), str = s.items.filter(E.isStretch);
    assert.ok(!str.some(i => ['cat_cow', 'down_dog'].includes(i.exId)));
    assert.equal(s.items.filter(i => i.block === 'stretch').length, 2, `${tpl} ${a}: something suitable comes instead`);
    for (const i of str) assert.ok(!(area(i.exId)?.[a] >= 2), `${i.exId} with ${a}`);
  }
});

test('stretches go round: never the same as last time, and every one gets its turn', () => {
  const auto = Object.keys(STRETCHES).filter(id => STRETCHES[id].auto !== false); const holds = auto.filter(id => STRETCHES[id].kind === 'hold');
  for (const days of [2, 3, 4, 5, 6]) for (const mins of [30, 45, 60]) for (const skip of [false, true]) {
    const st = freshState(); st.settings.days = days; st.settings.duration = mins; let last = []; const seen = new Set(), warm = new Set();
    for (let i = 0; i < (mins === 30 ? 17 : 9); i++) {
      const s = E.buildSession(E.nextTemplate(st), st); const ids = s.items.filter(E.isStretch).map(x => x.exId);
      assert.ok(!ids.some(id => last.includes(id)), `${days} days ${mins} min: ${ids} after ${last}`); last = ids;
      for (const it of s.items) { (it.block === 'stretch' ? seen : it.block === 'mobility' ? warm : new Set()).add(it.exId); for (const x of it.sets) x.done = !(skip && E.isStretch(it)); }
      s.date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString(); st.sessions.push(s); E.finishSession(s, st);
    }
    assert.deepEqual([...seen].sort(), [...holds].sort(), `${days} days ${mins} min: every held stretch came`);
    assert.equal(warm.size, 8, `${days} days ${mins} min: every warm-up move came`);
  }
});

test('a skipped stretch comes again before the ones you did', () => {
  const st = freshState(); const pool = ['chest_wall', 'quad_stand', 'sphinx'];
  const add = (day, id, ok) => { const it = E.stretchItem(id); it.sets.forEach(x => { x.done = ok; }); st.sessions.push({ id: 's' + day, status: 'done', template: 'A', date: new Date(Date.UTC(2026, 0, day)).toISOString(), items: [it] }); };
  add(1, 'chest_wall', true); add(2, 'quad_stand', false); add(3, 'sphinx', true);
  assert.deepEqual(E.stretchRound(pool, 'stretch', st), { turn: { chest_wall: 2, quad_stand: 1, sphinx: 2 }, last: ['sphinx'] });
  add(4, 'quad_stand', true); assert.deepEqual(E.stretchRound(pool, 'stretch', st).turn, {}, 'all done: a new round');
});

test('stretches never touch records, volume, muscle sets or the next target', () => {
  const run = (stretch) => { const st = freshState(); st.settings.stretch = stretch; doSession(st, 'A', { w: 50, r: 10 }); doSession(st, 'A', { w: 50, r: 10 }); return st; };
  const a = run(true), b = run(false); const pick = (st) => E.sessionStats(st.sessions[0], st);
  assert.ok(a.sessions[0].items.some(E.isStretch)); const x = pick(a), y = pick(b);
  for (const k of ['volume', 'sets', 'reps']) if (k in y) assert.equal(x[k], y[k], k);
  assert.deepEqual(x.prs, y.prs);
  assert.deepEqual(lifts(E.buildSession('A', a)).map(i => [i.exId, i.target]), lifts(E.buildSession('A', b)).map(i => [i.exId, i.target]));
  assert.equal(B.muscleSets(a.sessions, ['chest_mid', 'chest', 'glutes', 'quads', 'hams']), B.muscleSets(b.sessions, ['chest_mid', 'chest', 'glutes', 'quads', 'hams']));
});

test('add a stretch in the middle, swap it, and a workout saved before stretches existed still works', () => {
  const st = freshState(); const s = E.buildSession('A', st); const cur = lifts(s)[1]; const n = s.items.length;
  const it = E.addStretch(s, 'hip_flexor_kneel', cur.uid);
  assert.equal(s.items.length, n + 1); assert.equal(s.items[s.items.indexOf(it) + 1], cur, 'before the open exercise, so you carry on with it afterwards'); assert.deepEqual(it.sets.map(x => x.side), ['L', 'R']);
  assert.ok(E.alternatives(it, st, s).length > 0);
  const old = E.buildSession('A', { ...st, settings: { ...st.settings, stretch: false } }); old.items[0].sets[0] = { w: 40, r: 10, done: true };
  const back = JSON.parse(JSON.stringify(old)); E.addStretch(back, 'childs_pose', back.items[0].uid);
  assert.deepEqual(lifts(back), old.items); E.finishSession(back, st);
  assert.ok(st.sessions.length === 0 || st.sessions.every(x => x.items));
});

test('pull-up: only a swap or added choice, and its target follows your own body weight', () => {
  const st = freshState();
  for (const k of ['A', 'F1', 'U1', 'U2', 'PL']) assert.ok(E.buildSession(k, st).items.every(i => i.exId !== 'pull_up'), k);
  const a = E.buildSession('A', st); const down = a.items.find(i => i.exId.includes('pulldown'));
  assert.ok(E.alternatives(down, st).includes('pull_up'));
  const it = E.swapItem(down, 'pull_up', st); assert.equal(it.target.w, ''); assert.equal(it.target.r, 5);
  const log = (w, r) => st.sessions.push({ id: 'p' + st.sessions.length, date: new Date(Date.now() - (9 - st.sessions.length) * 86400000).toISOString(), template: 'A', status: 'done', items: [{ ...it, sets: [1, 2, 3].map(() => ({ w, r, done: true })) }] });
  log('', 3); assert.equal(E.strengthTarget('pull_up', [8, 12], 'main', st).r, 4); // 3 reps → aim for 4, not for the bottom of the range
  log('', 12); assert.equal(E.strengthTarget('pull_up', [8, 12], 'main', st).w, '');
  log('', 12); assert.equal(E.strengthTarget('pull_up', [8, 12], 'main', st).w, 2.5); // twice at the top → a little extra weight
});

// Made-up numbers only: the repo is public.
test('body composition: old entries stay, imports never replace a saved value', () => {
  const old = [{ d: '2026-01-05', weight: 80, waist: 90 }];
  const m = B.mergeBody(old, [{ d: '2026-01-05', weight: 81, fat: 20 }, { d: '2026-01-06', weight: 80.5 }]);
  assert.deepEqual(m, { list: [{ d: '2026-01-05', weight: 80, waist: 90, fat: 20 }, { d: '2026-01-06', weight: 80.5 }], added: 2, days: 2 });
  assert.equal(B.mergeBody(m.list, [{ d: '2026-01-05', weight: 81, fat: 20 }]).added, 0);
  assert.deepEqual(B.makeup([{ d: '2026-01-05', weight: 80, fat: 20, muscle: 36 }]), { d: '2026-01-05', weight: 80, fat: 16, muscle: 36, other: 28 });
  assert.equal(B.makeup(old), null);
});

test('body text: scan results, units, dates and Turkish', () => {
  const today = '2026-02-10'; const one = (x) => parseBodyText(x, today);
  assert.deepEqual(one('Scan date 3 Feb 2026\nWeight\n80.0 kg\nBody Fat % 20.5\nBody Fat Mass 16.4 kg\nSkeletal Muscle Mass: 36.1kg\nLean Body Mass 63.6 kg\nTotal Body Water 46 L\nVisceral Fat Level 6\nVisceral Fat Area 70 cm2\nBio Age 40\nWeight goal 75 kg'),
    [{ d: '2026-02-03', weight: 80, fat: 20.5, fatKg: 16.4, muscle: 36.1, lean: 63.6, water: 46, visceral: 6, bioAge: 40 }]);
  assert.deepEqual(one('Kilo: 80,5 kg\nYağ oranı %20,4\nKas kütlesi 36 kg\nİç yağ 5'), [{ d: today, weight: 80.5, fat: 20.4, muscle: 36, visceral: 5 }]);
  assert.deepEqual(one('Weight 80.2 kg 9 Feb 2026 at 08:15\nBody fat 0.205 % 08.02.2026 07:10\nLean mass 140 lb 2026-02-09'), [{ d: '2026-02-08', fat: 20.5 }, { d: '2026-02-09', weight: 80.2, lean: 63.5 }]);
  assert.deepEqual(one('hello 12\nBody water 55 %\nWeight 9 kg'), []);
  assert.deepEqual(one(''), []);
});

const XML = `<?xml version="1.0"?><HealthData>
 <Record type="HKQuantityTypeIdentifierBodyMassIndex" unit="count" startDate="2026-01-05 08:00:00 +0100" value="25"/>
 <Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Scale" unit="kg" creationDate="2026-01-05 21:00:00 +0100" startDate="2026-01-05 21:00:00 +0100" endDate="2026-01-05 21:00:00 +0100" value="80.44"/>
 <Record type="HKQuantityTypeIdentifierBodyMass" unit="kg" startDate="2026-01-05 08:00:00 +0100" value="79"/>
 <Record type="HKQuantityTypeIdentifierBodyMass" unit="lb" startDate="2026-01-07 08:00:00 +0100" value="176.4"/>
 <Record type="HKQuantityTypeIdentifierBodyFatPercentage" unit="%" startDate="2026-01-05 08:00:00 +0100" value="0.205"/>
 <Record type="HKQuantityTypeIdentifierLeanBodyMass" unit="kg" startDate="2026-01-05 08:00:00 +0100" value="63.9"><MetadataEntry key="a" value="1"/></Record>
</HealthData>`;
const ROWS = [{ d: '2026-01-05', weight: 80.4, fat: 20.5, lean: 63.9 }, { d: '2026-01-07', weight: 80 }];

test('Apple Health: the export is read in pieces of any size', () => {
  for (const size of [1, 7, 100, 5000]) { const r = healthReader(); for (let i = 0; i < XML.length; i += size) r.push(XML.slice(i, i + size)); assert.deepEqual(r.end(), ROWS); }
});

test('Apple Health: export.zip and export.xml', async () => {
  const files = [['apple_health_export/export_cda.xml', '<x/>'.repeat(5000)], ['apple_health_export/Export.xml', XML]]; const parts = []; const dir = []; let at = 0;
  for (const [name, text] of files) {
    const n = Buffer.from(name); const raw = Buffer.from(text); const z = deflateRawSync(raw);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, z); dir.push(c, n); at += 30 + n.length + z.length;
  }
  const d = Buffer.concat(dir); const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
  assert.deepEqual(await readHealthFile(new Blob([...parts, d, e])), ROWS);
  assert.deepEqual(await readHealthFile(new Blob([XML])), ROWS);
  await assert.rejects(readHealthFile(new Blob([Buffer.from([0x50, 0x4b, 3, 4]), 'broken'])));
});

// ───── focus tab (js/focus.js) ─────
const ago = (d) => new Date(Date.now() - d * 86400000).toISOString();
const logged = (exId, days, w, r, block = 'extra') => ({ id: exId + days, date: ago(days), status: 'done', template: 'FOCUS', items: [{ exId, block, unit: 'reps', sets: [{ w, r, done: true }, { w, r, done: true }] }] });

test('focus tab: every area gives a mix of 3 different moves that fit the area', () => {
  for (const area of Object.keys(FOCUS_AREAS)) for (let n = 0; n < 12; n++) {
    const st = freshState(); st.settings.focus = area; const mix = F.makeMix(st, n); const all = F.focusMoves(area, st);
    assert.equal(new Set(mix.map(x => x.ex)).size, 3, area);
    for (const x of mix) { assert.ok(all.includes(x.ex)); const it = F.itemFor(x.key, area, st); assert.equal(it.exId, x.ex); assert.ok(it.sets.length); }
    assert.ok(F.mixValid({ day: E.localDay(), area, items: mix }, st));
  }
});

test('focus tab: the mix takes the move you did not do for longest, and new ones', () => {
  const st = freshState(); st.settings.focus = 'biceps';
  st.sessions = [logged('ez_curl', 30, 20, 10), logged('machine_curl', 12, 20, 10), logged('machine_curl', 5, 20, 10), logged('machine_curl', 2, 20, 10)];
  const mix = F.makeMix(st); const back = mix.find(x => x.role === 'back');
  assert.equal(new Set(mix.map(x => x.ex)).size, 3);
  assert.ok(mix.some(x => x.role === 'new' && !['ez_curl', 'machine_curl'].includes(x.ex)));
  assert.ok(!back || back.ex === 'ez_curl');
});

test('focus tab: the lowest core skill comes first, and excluded or injured moves never come', () => {
  const st = freshState(); st.core.levels = { ...st.core.levels, brace: 4, flexion: 4, antirot: 4, lateral: 1, lower: 4 };
  assert.equal(F.makeMix(st)[0].key, 'lateral');
  st.settings.excluded = ['suitcase_carry'];
  for (let n = 0; n < 20; n++) assert.ok(F.makeMix(st, n).every(x => x.ex !== 'suitcase_carry'));
  assert.ok(!F.focusMoves('core', st).includes('suitcase_carry'));
  assert.equal(F.mixValid({ day: E.localDay(), area: 'core', items: [{ key: 'lateral', ex: 'suitcase_carry' }] }, st), false);
});

test('focus tab: a move that is the current ladder step counts for the ladder', () => {
  const st = freshState();
  assert.equal(F.coreKey('dead_bug', st), 'brace');
  assert.equal(F.coreKey('russian_twist', st), 'russian_twist');
  assert.equal(F.itemFor('captain_knee_raise', 'core', st).coreSkill, undefined);
  assert.equal(F.itemFor('side_plank_knees', 'core', st).side, true); // sides come from the ladder
});

test('focus tab: strength gains and weekly sets', () => {
  const st = freshState(); st.settings.focus = 'biceps';
  st.sessions = [logged('ez_curl', 20, 20, 10), logged('ez_curl', 0, 22, 10), logged('ez_curl', 10, 5, 15, 'finisher')];
  assert.deepEqual(F.gains(st, 'biceps').map(g => [g.id, g.pct]), [['ez_curl', 10]]);
  assert.equal(F.weekSets(st, 'biceps').at(-1), 2);
});

// ───────── targets after breaks, getting stuck, and the Coach tab ─────────
const DAY = 86400000; const NOW = Date.UTC(2027, 5, 16, 12); // a Wednesday
const CP = 'chest_press_machine';
let logN = 0;
/** One finished workout with one exercise, `ago` days before NOW. target = what the app had asked for. */
function logAt(st, ago, exId, w, r, target = {}, sets = 3) {
  st.sessions.push({ id: 'log' + logN++, date: new Date(NOW - ago * DAY).toISOString(), status: 'done', template: 'A', number: 1,
    items: [{ uid: 'u' + logN, block: 'main', slotId: 'A_chest_main', exId, unit: 'reps', reps: [8, 12], target: { w, r, note: '', ...target }, sets: Array.from({ length: sets }, () => ({ w, r, done: true })) }] });
}
const goal = (st, exId = CP, now = NOW) => E.strengthTarget(exId, [8, 12], 'main', st, now);

test('time off: normal under 2 weeks, no increase from 2 weeks, lighter from 3 weeks and lighter still after longer', () => {
  const after = (days) => { const st = freshState(); logAt(st, days + 7, CP, 50, 9); logAt(st, days, CP, 50, 10); return goal(st); };
  assert.deepEqual([after(7).w, after(7).r], [50, 11]);
  assert.deepEqual([after(16).w, after(16).r, after(16).plan], [50, 10, 'hold']);
  const month = after(31); assert.deepEqual([month.w, month.r, month.plan, month.cut], [40, 8, 'back', 1]);
  const ws = [22, 31, 60, 120, 200].map(d => after(d).w); assert.deepEqual(ws, [45, 40, 35, 30, 25]);
});

test('after a month off the weight climbs back to the old one and then goes on as before', () => {
  const st = freshState(); for (const a of [84, 77, 70]) logAt(st, a, CP, 50, 10);
  const ws = []; for (let ago = 40; ago > 5; ago -= 7) { const t = goal(st, CP, NOW - ago * DAY); ws.push(t.w); logAt(st, ago, CP, t.w, t.r, t); }
  assert.deepEqual(ws, [40, 45, 50, 50, 50]);
  assert.equal(goal(st, CP, NOW - 4 * DAY).plan, 'rep');
});

test('coming back: too few reps keeps the weight for another workout', () => {
  const st = freshState(); logAt(st, 50, CP, 50, 10); logAt(st, 7, CP, 40, 6, { plan: 'back' });
  const t = goal(st); assert.equal(t.w, 40); assert.equal(t.plan, 'ramp');
});

test('a break shortens the workout by one set per exercise, also after a swap', () => {
  const st = freshState(); logAt(st, 40, CP, 50, 10);
  st.sessions[0].date = new Date(Date.now() - 40 * DAY).toISOString();
  const short = E.strengthItem(CP, { id: 'A_chest_main', sets: 3, reps: [8, 12] }, 'main', st);
  assert.equal(short.sets.length, 2); assert.equal(E.swapItem(short, 'pec_deck', st).sets.length, 3)
});

test('an exercise that only comes up once a month is not a break when you kept training', () => {
  const st = freshState(); for (let a = 90; a > 0; a -= 3) logAt(st, a, 'leg_press', 80, 9);
  logAt(st, 61, 'hip_adduction', 30, 10); logAt(st, 31, 'hip_adduction', 30, 10);
  assert.deepEqual([goal(st, 'hip_adduction').w, goal(st, 'hip_adduction').r], [30, 11]);
  logAt(st, 80, CP, 50, 10); assert.equal(goal(st).plan, 'back', 'chest left out for 80 days');
});

test('stuck for 3 workouts: one easier day, then the old weight with one rep more', () => {
  const st = freshState(); for (const a of [23, 16]) logAt(st, a, CP, 50, 9);
  assert.equal(goal(st).plan, 'hold'); // 16 days off
  logAt(st, 9, CP, 50, 9); const t = goal(st);
  assert.deepEqual([t.plan, t.w, t.r], ['light', 45, 12]);
  logAt(st, 2, CP, t.w, t.r, t); const u = goal(st); assert.deepEqual([u.plan, u.w, u.r], ['again', 50, 10]);
  // small dumbbells: the next lighter pair is too light, so fewer sets and reps at the same weight
  const s2 = freshState(); for (const a of [23, 16, 9]) logAt(s2, a, 'db_lateral', 6, 10);
  assert.deepEqual([goal(s2, 'db_lateral').w, goal(s2, 'db_lateral').r, goal(s2, 'db_lateral').cut], [6, 8, 1]);
});

test('a new weight with fewer reps is progress, not being stuck', () => {
  const st = freshState(); logAt(st, 16, CP, 40, 12); logAt(st, 9, CP, 42.5, 8); logAt(st, 2, CP, 42.5, 8);
  assert.equal(goal(st).plan, 'rep');
});

test('two reps over the range once is enough for a small step up', () => {
  const st = freshState(); logAt(st, 3, CP, 50, 14); assert.deepEqual([goal(st).w, goal(st).r], [52.5, 8]);
});

test('core work after a long break is shorter and does not touch the ladder', () => {
  const st = freshState(); const s = doSession(st, 'B'); s.date = new Date(Date.now() - 40 * DAY).toISOString();
  const levels = JSON.stringify(st.core.levels); const wins = JSON.stringify(st.core.wins);
  const b = E.buildSession('B', st); const c = b.items.find(i => i.block === 'core'); const normal = E.coreItem(c.coreSkill, st);
  assert.ok(c.easy && c.target.r < normal.target.r);
  c.sets.forEach(x => { x.done = true; }); st.sessions.push(b); E.finishSession(b, st);
  assert.equal(JSON.stringify(st.core.levels), levels); assert.equal(JSON.stringify(st.core.wins), wins);
});

test('every target text has a Turkish version', () => {
  setLang('tr');
  try {
    const notes = new Set();
    for (const own of [CP, 'pull_up', 'db_lateral']) for (const days of [1, 16, 31, 60]) for (const reps of [3, 9, 12, 14]) for (const n of [0, 1, 2, 3]) for (const w of ['', 6, 50]) {
      const st = freshState(); for (let i = n; i > 0; i--) logAt(st, days + (i - 1) * 7, own, w, reps); notes.add(goal(st, own).note);
      logAt(st, 100, own, 60, 9); notes.add(goal(st, own).note);
    }
    for (const n of notes) assert.notEqual(tDyn(n), n, n);
  } finally { setLang('en'); }
});

test('coach: review, mood and weekly rhythm', () => {
  const st = freshState(); assert.equal(C.mood(C.review(st, NOW)), 'start');
  for (const [a, r] of [[30, 8], [16, 9], [9, 10], [2, 11]]) logAt(st, a, CP, 50, r);
  for (const a of [16, 9, 2]) logAt(st, a, 'leg_press', 80, 9);
  const r = C.review(st, NOW); assert.equal(r.better[0].id, CP); assert.equal(r.stuck[0].id, 'leg_press'); assert.equal(r.stuck[0].swap, null);
  assert.ok(['up', 'steady', 'stuck'].includes(C.mood(r)));
  assert.equal(C.mood(C.review(st, NOW + 20 * DAY)), 'away');
  assert.equal(C.rhythm(st, 8, new Date(NOW)).length, 8);
  const back = freshState(); logAt(back, 60, CP, 50, 10); logAt(back, 53, CP, 50, 10); logAt(back, 10, CP, 40, 8, { plan: 'back' }); logAt(back, 3, CP, 45, 9, { plan: 'ramp' });
  const rb = C.review(back, NOW); assert.equal(C.mood(rb), 'back'); assert.deepEqual([rb.back.home, rb.back.of], [0, 1]);
});

test('coach: the challenge stays valid for its week and knows when it is done', () => {
  const st = freshState(); const now = new Date(NOW); const wk = B.weekRange(0, now).from;
  for (const [a, r] of [[23, 8], [16, 9], [9, 10]]) logAt(st, a, CP, 50, r);
  const seen = new Set(); for (let n = 0; n < 8; n++) { const c = C.makeChallenge(st, n, now); seen.add(c.type); assert.ok(C.challengeValid(c, st, now)); assert.equal(C.challengeState(c, st, now).done, false); }
  assert.ok(seen.size > 1);
  const c = { type: 'reps', id: CP, w: 50, r: 11, week: wk.toDateString() }; logAt(st, 1, CP, 50, 11); assert.ok(C.challengeState(c, st, now).done);
  assert.equal(C.challengeValid(c, st, new Date(NOW + 7 * DAY)), false); assert.equal(C.challengeValid({ week: wk.toDateString(), type: 'x' }, st, now), false);
});

// ───────── progress graphs ─────────
const logDay = (st, id, date, items) => st.sessions.push({ id, date, status: 'done', template: 'A', items: items.map(([exId, sets, block = 'main']) => ({ uid: id + exId + block, exId, block, unit: EX[exId].unit || 'reps', sets: sets.map(([w, r, done = true]) => ({ w, r, done })) })) });

test('progress: one point per workout, oldest first, with the best set behind it', () => {
  const st = freshState();
  logDay(st, 'b', '2026-02-08T10:00:00.000Z', [['leg_press', [[60, 10], [60, 12], [80, 5, false]]]]);
  logDay(st, 'a', '2026-02-01T10:00:00.000Z', [['leg_press', [[60, 10], ['', 10]]]]);
  const { unit, list } = P.series('leg_press', st);
  assert.equal(unit, 'kg'); assert.deepEqual(list.map(x => x.id), ['a', 'b']);
  assert.deepEqual([list[1].top.r, list[1].weight, list[1].volume], [12, 60, 1320]);
  assert.equal(P.change(list).pct, 5); // 80 → 84 estimated
});

test('progress: a light finisher does not look like a drop, holds and pull-ups count without weight', () => {
  const st = freshState();
  logDay(st, 'a', '2026-02-01T10:00:00.000Z', [['leg_press', [[100, 10]]], ['plank', [['', 30]], 'core'], ['pull_up', [['', 5]]]]);
  logDay(st, 'b', '2026-02-04T10:00:00.000Z', [['leg_press', [[50, 15]], 'finisher'], ['pull_up', [[5, 6]]]]);
  logDay(st, 'c', '2026-02-08T10:00:00.000Z', [['leg_press', [[110, 10]]], ['plank', [['', 45]], 'core']]);
  assert.deepEqual(P.series('leg_press', st).list.map(x => x.id), ['a', 'c']);
  assert.equal(P.series('plank', st).unit, 'sec'); assert.equal(P.change(P.series('plank', st).list).pct, 50);
  assert.deepEqual([P.series('pull_up', st).unit, P.series('pull_up', st).list.map(x => x.value)], ['reps', [5, 6]]);
});

test('overall strength is the average change, and a new exercise does not make it jump', () => {
  const st = freshState(); assert.equal(P.strength(P.allSeries(st)), null);
  logDay(st, 'a', '2026-02-01T10:00:00.000Z', [['leg_press', [[100, 10]]]]);
  logDay(st, 'b', '2026-02-08T10:00:00.000Z', [['leg_press', [[120, 10]]]]);
  logDay(st, 'c', '2026-02-15T10:00:00.000Z', [['chest_press_machine', [[40, 10]]]]);
  logDay(st, 'd', '2026-02-22T10:00:00.000Z', [['chest_press_machine', [[44, 10]]]]);
  const s = P.strength(P.allSeries(st));
  assert.equal(s.n, 2); assert.deepEqual(s.points.map(p => Math.round(p.value)), [0, 10, 10, 15]);
});

test('weeks: this week is last, and charts draw one, equal and zero values without broken numbers', () => {
  const st = freshState(); logDay(st, 'a', new Date().toISOString(), [['leg_press', [[100, 10]]]]);
  const w = P.weeks(st, 12); assert.equal(w.length, 12); assert.equal(w[11].workouts, 1); assert.equal(w[10].workouts, 0);
  const d = (n) => new Date(Date.UTC(2026, 1, n)).toISOString();
  for (const pts of [[{ date: d(1), value: 5 }], [{ date: d(1), value: 5 }, { date: d(2), value: 5 }], [{ date: d(1), value: 0 }, { date: d(1), value: 3 }], [{ date: d(1), value: -4 }, { date: d(9), value: 6 }]]) assert.doesNotMatch(lineChart(pts), /NaN|Infinity|undefined/);
  assert.doesNotMatch(barChart([{ value: 0, tip: '0', name: 'a' }, { value: 0, tip: '0', name: 'b' }]), /NaN|Infinity|undefined/);
});

test('Evolt screens: read from pictures, and from text with names and values apart (made-up numbers)', () => {
  const today = '2026-02-10';
  const one = '20:1 ull © @\nSelect one of the following\n3 Feb 2026\n08:30\nView Result BWI® RESULT\nSheet 7.5\nSome Gym 430, Town\nSUMMARY\nTotal Body Weight 80 kg (Optimal) @\nLean Body Mass 64.2 kg (Optimal) (A)\nTotal Body Water 46.1 kg (Optimal)\nSkeletal Muscle Mass 36.4 kg (Optimal)\nTotal Fat Mass 158 kg (High)\nBio Age 40\nHome Profile Ask More';
  const two = 'BODY COMPOSITION\nProtein 12.5 kg (Optimal)\nMineral 5 kg (Optimal)\nVisceral Fat Level 8 (Balanced)\nVisceral Fat Area 75 cm2 (Optimal) (v]\nTotal Body Fat Percentage 198% (High) @\nIntracellular Fluid (ICF) 28.6 kg\nBasal Metabolic Rate (BMR) 1700 kCal @\nSubcutaneous Fat Mass 13.1 kg\nVisceral Fat Mass 27 kg\nSEGMENTAL ANALYSIS\nLeft Arm Lean Mass 3.52 kg (Under)\nTorso Lean Mass 28.45 kg (Optimal)\nTorso Fat Mass 8.31 kg (High)\nWaist to Hip Ratio 0.90 (Optimal)';
  const all = { d: '2026-02-03', weight: 80, lean: 64.2, water: 46.1, muscle: 36.4, fatKg: 15.8, bioAge: 40, visceral: 8, fat: 19.8 };
  assert.deepEqual(parseScans([one, two], today), { rows: [all], dated: true });
  assert.deepEqual(parseScans([two, one], today).rows, [all]);
  assert.equal(parseScans([two], today).dated, false);
  assert.ok(addsUp(all)); assert.ok(!addsUp({ ...all, weight: 90 }));
  const apart = '3 Feb 2026\n08:30\nSUMMARY\nTotal Body Weight\nLean Body Mass\nTotal Body Water\nSkeletal Muscle Mass\nTotal Fat Mass\nBio Age\n80 kg (Optimal)\n64.2 kg (Optimal)\n46.1 kg (Optimal)\n36.4 kg (Optimal)\n15.8 kg (High)\n40\nBODY COMPOSITION\nProtein\nVisceral Fat Level\nBasal Metabolic Rate (BMR)\nTotal Body Fat Percentage\n12.5 kg (Optimal)\n8 (Balanced)\n1700 kCal\n19.8 % (High)\nHome\nProfile';
  assert.deepEqual(parseBodyText(apart, today), [all]);
  assert.deepEqual(parseBodyText('Total Body Weight\nLean Body Mass\n80 kg', today), []); // lists that do not match are not guessed
});

// ── measurements and the plan (made-up numbers) ──
const dayAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return E.localDay(d); };
const bodyState = (goal, rows, { since = 60, w = 80, h = 180 } = {}) => { const st = freshState(); st.settings.goal = goal; st.settings.goalAt = dayAgo(since); st.settings.profile = { ...st.settings.profile, heightCm: h, weightKg: w };
  st.settings.body = rows.map(([n, v]) => ({ d: dayAgo(n), ...v })).sort((a, b) => a.d.localeCompare(b.d)); return st; };
const plan = (...a) => BP.bodyPlan(bodyState(...a));
/** Regular training: 3 workouts a week for 4 weeks. */
function trainRegularly(st) { for (let i = 0; i < 12; i++) { const s = doSession(st, 'ABC'[i % 3], { r: 9 }); const d = new Date(); d.setDate(d.getDate() - 27 + Math.floor(i * 7 / 3)); s.date = d.toISOString(); s.startedAt = +d; s.endedAt = +d + 3600000; } return st; }

test('body plan: no goal, or "stay fit", leaves every workout exactly as it was', () => {
  const rows = [[40, { weight: 80, waist: 90 }], [1, { weight: 83, waist: 95 }]]; const shape = (s) => [s.warmup, s.items.map(i => [i.exId, i.sets, i.plus])];
  const base = shape(E.buildSession('A', trainRegularly(freshState())));
  for (const g of [undefined, 'fit', 'nonsense']) assert.deepEqual(shape(E.buildSession('A', trainRegularly(bodyState(g, rows)))), base);
});
test('body plan: one measurement, small wobbles and old values change nothing', () => {
  const quiet = (p, id) => { assert.equal(p.id, id); assert.ok(!p.cardio && !p.sets); };
  quiet(plan('fat', []), 'none');
  const one = plan('fat', [[3, { weight: 80 }]]); quiet(one, 'need'); assert.equal(one.next, dayAgo(-11));
  quiet(plan('fat', [[10, { weight: 80 }], [3, { weight: 78 }]]), 'need'); // only a week apart
  quiet(plan('fat', [[17, { weight: 80, fat: 20 }], [1, { weight: 80.5, fat: 21 }]]), 'wait');
  quiet(plan('fat', [[120, { weight: 80 }], [90, { weight: 84 }]], { since: 130 }), 'stale');
});
test('body plan, losing fat: flat or rising adds cardio, going well keeps it, too fast takes it away', () => {
  const flat = [[56, { weight: 80, waist: 92 }], [28, { weight: 80.2, waist: 92 }]];
  const p = plan('fat', [...flat, [1, { weight: 80, waist: 91.5 }]]); assert.deepEqual([p.id, p.cardio, p.sets], ['flat', true, false]);
  const good = plan('fat', [...flat, [14, { weight: 80, waist: 92 }], [0, { weight: 78, waist: 89 }]]); assert.deepEqual([good.id, good.cardio], ['good', true]);
  assert.equal(plan('fat', [[28, { weight: 80 }], [0, { weight: 78.4 }]], { since: 0 }).cardio, false); // on track from the start: nothing added
  const fast = plan('fat', [...flat, [14, { weight: 80, waist: 92 }], [0, { weight: 76, waist: 88 }]]); assert.deepEqual([fast.id, fast.cardio, fast.sets], ['fast', false, false]);
  assert.equal(plan('fat', [[28, { weight: 80, waist: 90 }], [0, { weight: 82, waist: 93 }]]).id, 'up');
  assert.equal(plan('fat', [[28, { weight: 55 }], [0, { weight: 55 }]], { h: 180 }).id, 'low'); // underweight: never pushed to lose
});
test('body plan, building muscle: flat adds sets, losing weight does not, fat gain adds cardio', () => {
  const m = (v) => plan('muscle', [[42, { weight: 70, muscle: 32, waist: 80, arm: 33 }], [0, { weight: 70, muscle: 32, waist: 80, arm: 33, ...v }]]);
  assert.deepEqual([m({}).id, m({}).sets, m({}).cardio], ['flat', true, false]);
  assert.equal(m({ weight: 71.5 }).id, 'good'); assert.equal(m({ weight: 68 }).id, 'less'); assert.equal(m({ weight: 68 }).sets, false);
  assert.equal(m({ weight: 74 }).id, 'gainfast'); assert.deepEqual([m({ weight: 73, waist: 84 }).id, m({ weight: 73, waist: 84 }).cardio], ['gainfat', true]);
  assert.equal(m({ muscle: 30.5 }).id, 'muscle'); assert.deepEqual([m({ arm: 31.5 }).id, m({ arm: 31.5 }).parts], ['part', ['arm']]);
});
test('body plan, both: weight alone cannot tell, the waist decides between cardio and sets', () => {
  const b = (from, to) => plan('both', [[42, from], [0, to]]);
  assert.equal(b({ weight: 80 }, { weight: 80 }).id, 'blind');
  assert.equal(b({ weight: 80, fat: 24 }, { weight: 80, fat: 21 }).id, 'good');
  assert.ok(b({ waist: 95 }, { waist: 95 }).cardio); assert.ok(b({ waist: 80 }, { waist: 80 }).sets);
});
test('body plan: the workout gets the longer warm-up or the extra sets, and saved data stays the same', () => {
  const st = trainRegularly(bodyState('fat', [[28, { weight: 80, waist: 92 }], [1, { weight: 80, waist: 92 }]])); const before = JSON.stringify(st);
  const s = E.buildSession('A', st); assert.deepEqual([s.warmup.minutes, s.warmup.plan, s.warmup.mode], [15, 15, 'timed']); assert.ok(!s.items.some(i => i.plus)); assert.equal(JSON.stringify(st), before);
  const mus = trainRegularly(bodyState('muscle', [[42, { weight: 70 }], [1, { weight: 70 }]])); const twin = trainRegularly(freshState());
  for (const [mins, n] of [[30, 1], [45, 2], [60, 3]]) { mus.settings.duration = twin.settings.duration = mins; const a = E.buildSession('A', mus), b = E.buildSession('A', twin);
    assert.ok(a.items.filter(i => i.plus).length <= n && a.items.some(i => i.plus)); a.items.forEach((it, k) => assert.equal(it.sets.length, b.items[k].sets.length + (it.plus || 0))); assert.equal(a.warmup.minutes, 8); }
  const rare = bodyState('muscle', [[42, { weight: 70 }], [1, { weight: 70 }]]); doSession(rare, 'A', { r: 9 }); assert.ok(!E.buildSession('A', rare).items.some(i => i.plus)); // hardly trained: no extra sets
});
test('body plan: a corrected value corrects the plan', () => {
  const st = bodyState('fat', [[28, { weight: 80 }], [1, { weight: 80 }]]); assert.equal(BP.bodyPlan(st).id, 'flat');
  st.settings.body = B.setBodyEntry(st.settings.body, dayAgo(1), { weight: 78 }); assert.equal(BP.bodyPlan(st).id, 'good'); assert.equal(BP.bodyPlan(st).cardio, false);
});

test('swap list: at most 4, nothing from this workout, nothing outside the gym', () => {
  const st = { sessions: [], settings: E.DEFAULT_SETTINGS(), core: E.DEFAULT_CORE(), notes: {} };
  for (const k of ['A', 'B', 'C', 'F1', 'F2', 'U1', 'U2', 'L2', 'PU', 'PL']) {
    const s = E.buildSession(k, st); const have = new Set(s.items.map(i => i.exId));
    for (const it of s.items) {
      const ids = E.swapChoices(it, s, st);
      assert.ok(ids.length >= 1 && ids.length <= 4, `${k} ${it.exId}: ${ids.length}`);
      assert.ok(ids.every(id => !have.has(id)), `${k} ${it.exId}`);
      const out = { ...st, settings: { ...st.settings, excluded: [ids[0]] } };
      assert.ok(!E.swapChoices(it, s, out).includes(ids[0]));
    }
  }
});
test('withSets: corrects weight, reps and done, keeps every other field and the old object', () => {
  const st = freshState(); const s = doSession(st, 'A'); s.items[1].sets[0].own = true; const was = JSON.stringify(s); const k = 1;
  const draft = s.items.map(it => it.sets.map(x => ({ w: x.w, r: x.r, done: x.done })));
  assert.equal(JSON.stringify(E.withSets(s, draft).items.map(i => i.sets.map(x => [x.w, x.r, x.done]))), JSON.stringify(s.items.map(i => i.sets.map(x => [x.w, x.r, x.done]))), 'nothing changed');
  const n = draft[k].length; Object.assign(draft[k][0], { w: 62.5, r: 9 }); draft[k][1].r = ''; draft[k].push({ w: 50, r: 8, done: true }, { w: 50, r: 8, done: false });
  const out = E.withSets(s, draft);
  assert.equal(JSON.stringify(s), was, 'the old one is untouched'); assert.equal(out.id, s.id); assert.equal(out.endedAt, s.endedAt);
  assert.deepEqual(out.items[k].sets[0], { ...s.items[k].sets[0], w: 62.5, r: 9 }); assert.equal(out.items[k].sets[0].own, true);
  assert.equal(out.items[k].sets[1].done, false, 'no reps = not done'); assert.equal(out.items[k].sets.length, n + 1, 'an added set without a tick is left out');
  assert.equal(E.withSets(s, draft.map(l => l.map(x => ({ ...x, w: -5 })))).items[k].sets[0].w, '');
});
test('redoEvents: a correction after finishing counts the core ladder and records once', () => {
  const st = freshState(); doSession(st, 'A'); doSession(st, 'B'); doSession(st, 'C');
  const s = E.buildSession('B', st); for (const it of s.items) for (const x of it.sets) { x.w = x.w || 40; x.r = it.target?.r || 10; x.done = true; }
  st.sessions.push(s); const core = structuredClone(st.core); E.finishSession(s, st); const after = JSON.stringify(st.core); const pos = st.settings.patternPos;
  E.redoEvents(s, st, core); assert.equal(JSON.stringify(st.core), after); assert.equal(st.settings.patternPos, pos);
  const c = s.items.find(i => i.block === 'core' && i.coreSkill); c.sets.forEach(x => { x.r = 1; }); E.redoEvents(s, st, core); assert.equal(st.core.wins[c.coreSkill], 0); assert.equal(st.core.levels[c.coreSkill], core.levels[c.coreSkill]);
});
test('Finish screen: numbers, and pages also without weights or history', () => {
  const h = { exName: x => x, tplName: x => x, fmtTime: () => '', esc: x => x }; const st = freshState();
  const a = doSession(st, 'A', { w: 40 }); const x = finishStats(a, st); assert.equal(x.pct, null); assert.equal(x.sets, x.planned); assert.equal(x.heavy.w, 40);
  assert.deepEqual(finishPages(a, [], st, h).map(p => p.id), ['today', 'muscles', 'progress', 'fun', 'streak']);
  a.date = new Date(Date.now() - 7 * 86400000).toISOString(); const b = doSession(st, 'A', { w: 50 }); const y = finishStats(b, st);
  assert.ok(y.pct > 0); assert.ok(y.changes.some(c => c.pct === 25)); assert.equal(y.past.length, 2); assert.equal(y.days.filter(d => d.today).length, 1);
  const none = E.buildSession('A', st); st.sessions.push(none); E.finishSession(none, st); none.items.forEach(i => i.sets.forEach(s => { s.done = false; }));
  assert.equal(finishStats(none, st).pct, null); for (const p of finishPages(none, [], st, h)) assert.doesNotMatch(p.html, /NaN|undefined|Infinity/);
});

test('how-to guide: every entry has both languages, must do, must not do and at least two sources', async () => {
  const { GUIDE } = await import('../js/data/guide.js');
  for (const [id, g] of Object.entries(GUIDE)) {
    assert.ok(EX[id], id); assert.ok(g.do.length >= 3 && g.do.length <= 5 && g.dont.length >= 2 && g.dont.length <= 4, id);
    for (const l of [...g.do, ...g.dont]) { assert.equal(l.length, 2, id); for (const x of l) assert.ok(x.length > 8 && x.length < 170, `${id}: ${x}`); assert.notEqual(l[0], l[1]); }
    assert.ok(new Set(g.src).size >= 2, id); g.src.forEach(u => assert.match(u, /^https:\/\//, id));
  }
});
