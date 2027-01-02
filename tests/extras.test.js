// Extra plans (js/extras.js, js/data/extras.js): every plan at every place and length, and that they leave the normal program alone.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../js/engine.js'; import * as X from '../js/extras.js';
import { PLANS, CATS, REPS, fitsPlace } from '../js/data/extras.js';
import { EX, BODY_ONLY, EACH_SIDE } from '../js/data/exercises.js';
import { TEMPLATES, STRETCHES } from '../js/data/program.js';
import { LOAD } from '../js/data/joints.js';
import { GUIDE } from '../js/data/guide.js'; import { GUIDE_HOME } from '../js/data/guide-home.js';
import { t, setLang } from '../js/i18n.js';
import { finishStats, finishPages } from '../js/finish.js';
import { strengthTarget } from '../js/target.js';

const fresh = () => ({ sessions: [], settings: E.DEFAULT_SETTINGS(), core: E.DEFAULT_CORE(), notes: {} });
const PLACES = ['gym', 'db', 'home'];
const all = (fn) => { for (const [id, p] of Object.entries(PLANS)) for (const place of PLACES) if (!p.places || p.places.includes(place)) for (const mins of CATS[p.cat].mins) fn(id, p, place, mins); };
function train(state, id, opt, tick = () => ({})) {
  const s = X.buildExtra(id, opt, state); s.items.forEach(it => it.sets.forEach(x => Object.assign(x, { done: true }, tick(it)))); s.warmup.done = true;
  s.startedAt = Date.now() - 20 * 60000; state.sessions.push(s); const ev = E.finishSession(s, state); return { s, ev };
}

test('extra plans: known exercises, right place, about the right length', () => {
  const st = fresh();
  all((id, p, place, mins) => {
    const s = X.buildExtra(id, { place, mins }, st); const name = `${id} ${place} ${mins}`;
    if (!s.items.length) { assert.ok(p.cat === 'muscle' && place === 'home' && !p.home, name); return; }
    assert.ok(Math.abs(X.minutesOf(s) - mins) <= Math.max(5, mins * 0.22), `${name}: ${X.minutesOf(s)}`);
    for (const it of s.items) { assert.ok(EX[it.exId] && LOAD[it.exId], `${name} ${it.exId}`); assert.ok(fitsPlace(EX[it.exId], place), `${name} ${it.exId}`); assert.ok(it.sets.length && it.target.r > 0, name); assert.ok(it.block !== 'cardio' || it.rest); }
    assert.equal(new Set(s.items.map(i => i.exId)).size, s.items.length, name + ': an exercise comes twice');
    assert.equal(!!s.noWarm, place !== 'gym' || p.cat === 'stretch' || !!p.moves, name); if (!s.noWarm) assert.ok(s.warmup.plan >= 5);
  });
  for (const id of Object.keys(PLANS)) assert.ok(!TEMPLATES[id]);
});

test('extra plans: nothing that loads a sore joint, and an excluded machine is left out in the gym', () => {
  for (const area of ['shoulder', 'wrist', 'knee', 'lower_back', 'hip']) {
    const st = fresh(); st.settings.injuries = [{ area, kind: 'perm', strict: true, at: 0 }];
    all((id, p, place, mins) => X.buildExtra(id, { place, mins }, st).items.forEach(it => assert.equal(E.hurts(it.exId, st).length, 0, `${area} ${id} ${it.exId}`)));
  }
  const st = fresh(); st.settings.excluded = ['leg_press']; assert.ok(!X.buildExtra('X_LEGS', { place: 'gym', mins: 45 }, st).items.some(i => i.exId === 'leg_press'));
});

test('extra plans leave the A/B/C order, the number, the phase and the core ladder alone', () => {
  const st = fresh(); const next = E.nextTemplate(st); const num = E.buildSession(next, st).number; const core = JSON.stringify(st.core);
  all((id, p, place, mins) => { if (X.buildExtra(id, { place, mins }, st).items.length) train(st, id, { place, mins }); });
  assert.equal(E.nextTemplate(st), next); const s = E.buildSession(next, st); assert.equal(s.number, num); assert.equal(s.phase, 1); assert.equal(E.strengthDone(st).length, 0);
const was = JSON.parse(core); for (const k of ['levels', 'wins', 'pointer']) assert.deepEqual(st.core[k], was[k], k);
  const before = st.core.streak; train(st, 'X_BICEPS', { place: 'gym', mins: 20 }); assert.equal(st.core.streak, before);
  // the week goal: workouts count, a plan with only stretches doesn't
  const a = fresh(); train(a, 'X_YOGA', { mins: 20 }); assert.equal(E.weekGoal(a).done, 0); train(a, 'X_CHEST', { mins: 20 }); assert.equal(E.weekGoal(a).done, 1);
});

test('extra plans: the exercises change from one time to the next, the big one leads', () => {
  const st = fresh(); const a = train(st, 'X_CHEST', { place: 'gym', mins: 30 }).s; const b = X.buildExtra('X_CHEST', { place: 'gym', mins: 30 }, st);
  const ids = (s) => s.items.filter(i => i.block === 'main').map(i => i.exId); assert.notDeepEqual(ids(a), ids(b)); assert.ok(PLANS.X_CHEST.gym.first.includes(ids(b)[0]));
});

test('exercises without weight: reps climb, the app never asks for kg', () => {
  const st = fresh(); const first = strengthTarget('push_up', REPS.push_up, 'main', st); assert.equal(first.r, 5); assert.equal(first.w, '');
  let now;
  for (let k = 0; k < 30; k++) { const at = Date.now() - (60 - k) * 2 * 86400000; now = strengthTarget('push_up', REPS.push_up, 'main', st, at); assert.equal(now.w, '');
    st.sessions.push({ ...E.newSession('X_CHEST', k + 1, st), status: 'done', date: new Date(at).toISOString(), items: [{ uid: 'u' + k, exId: 'push_up', block: 'main', unit: 'reps', sets: [1, 2, 3].map(() => ({ w: '', r: now.r, done: true })) }] }); }
  assert.equal(now.r, 25);
  for (const id of EACH_SIDE) assert.equal(E.strengthItem(id, { id: 'x', sets: 3, reps: [8, 12] }, 'main', st).side, true);
  for (const id of BODY_ONLY) assert.ok(EX[id]);
});

test('guided flow: both sides, rounds in turn, skipping, and it ends', () => {
  const st = fresh();
  for (const [id, mins] of [['X_YOGA', 20], ['X_HIIT', 20], ['X_LOW', 30], ['X_INTERVAL', 30]]) {
    const s = X.buildExtra(id, { mins }, st); let it = X.flowNext(s), n = 0; const order = [];
    while (it) { order.push(it.exId); it.sets.find(x => !x.done).done = true; const nx = X.flowNext(s); if (nx) assert.ok(X.flowGap(it, nx) >= 8 && X.flowGap(it, nx) <= 60); it = nx; assert.ok(++n < 500); }
    assert.equal(n, s.items.reduce((a, i) => a + i.sets.length, 0));
    if (id === 'X_HIIT') { const c = order.slice(2); assert.notEqual(c[0], c[1]); assert.equal(c[0], c[5]); }
  }
  const s = X.buildExtra('X_YOGA', { mins: 10 }, st); assert.equal(X.flowNext(s, [s.items[0].uid]), s.items[1]); assert.equal(X.flowNext(s, s.items.map(i => i.uid)), null);
});

test('swap at home offers only what you have there', () => {
  const st = fresh(); const s = X.buildExtra('X_CHEST', { place: 'home', mins: 20 }, st);
  for (const it of s.items) for (const id of E.swapChoices(it, s, st)) assert.ok(fitsPlace(EX[id], 'home'), id);
  const h = X.buildExtra('X_HIIT', { place: 'home', mins: 20 }, st); const c = h.items.find(i => i.block === 'cardio'); const to = E.swapChoices(c, h, st); assert.ok(to.length); assert.equal(E.swapItem(c, to[0], st).sets.length, c.sets.length);
});

test('calories and the Finish screen work for every extra plan', () => {
  const h = { exName: x => x, tplName: x => x, fmtTime: () => '', esc: x => x };
  for (const id of Object.keys(PLANS)) {
    const st = fresh(); const { s, ev } = train(st, id, { place: 'gym', mins: 20 }, (it) => (it.block === 'main' ? { w: EX[it.exId].inc ? 20 : '' } : {}));
    assert.ok(E.sessionCalories(s, st.settings.profile) > 0, id); const x = finishStats(s, st); const pages = finishPages(s, ev, st, h);
    assert.ok(x.timed ? x.moves > 0 : x.sets > 0, id); for (const p of pages) assert.doesNotMatch(p.html, /NaN|undefined|Infinity/, `${id} ${p.id}`);
  }
});

test('home, yoga and cardio moves have notes, and every text of the plans is in Turkish too', () => {
  for (const id of Object.keys(GUIDE_HOME)) assert.equal(GUIDE[id], GUIDE_HOME[id]);
  for (const p of Object.values(PLANS)) for (const [id] of p.poses || (p.moves || []).map(x => [x])) assert.ok(STRETCHES[id] || EX[id].group === 'Cardio' || EX[id], id);
  setLang('tr'); const same = new Set(['Biceps', 'Triceps', 'Core']);
  for (const c of [...Object.values(CATS), ...Object.values(PLANS)]) for (const x of [c.name, c.sub, c.home?.note]) if (x && !same.has(x)) assert.notEqual(t(x), x, x);
  setLang('en');
});
