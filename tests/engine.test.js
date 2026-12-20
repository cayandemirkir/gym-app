// Run with: npm test   (or: node --test tests/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { TEMPLATES } from '../js/data/program.js';

const freshState = () => ({ sessions: [], settings: E.DEFAULT_SETTINGS(), core: E.DEFAULT_CORE(), notes: {} });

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

test('double progression: all sets at the top of the range → weight up', () => {
  const st = freshState();
  const s = doSession(st, 'A', { w: 40, r: 12 });
  const main = s.items.find(i => i.block === 'main');
  const t = E.strengthTarget(main.exId, [8, 12], 'main', st);
  assert.ok(t.w > 40, `expected more than 40, got ${t.w}`);
  assert.equal(t.r, 8);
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
