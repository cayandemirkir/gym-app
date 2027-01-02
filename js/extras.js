// Builds the extra plans of js/data/extras.js: one workout for a place (gym, home with dumbbells, home without) and a number of minutes.
// The result is a normal session with a few optional fields: place, flow (timed moves follow each other by themselves),
// circuit (one set of each move, then the next round), noWarm (no machine warm-up). Nothing here touches the A/B/C rotation.
import { EX } from './data/exercises.js';
import { WARMUP_MACHINES, STRETCHES } from './data/program.js';
import { PLANS, CATS, REPS, CORE_FILL, fitsPlace } from './data/extras.js';
import * as E from './engine.js';

export const GAP = 10, CHANGE_SIDE = 8, GET_OFF = 25; // seconds between two poses, to turn around, and to get from the machine to the mat
const MIN_SET = 1.85; // minutes for one set with its rest
/** Can it be done today? At home "not in my gym" doesn't matter, a sore joint always does. */
const ok = (id, place, state) => fitsPlace(EX[id], place) && (place === 'gym' ? !E.isOut(id, state) : !E.hurts(id, state).length);
export const placeOf = (state) => (['gym', 'db', 'home'].includes(state.settings.place) ? state.settings.place : 'gym');
/** The plans of a category for a place: { id, plan, ready }. ready = false: needs at least dumbbells there, or everything is out because of an injury. */
export function plansFor(cat, place, state) {
  return Object.entries(PLANS).filter(([, p]) => p.cat === cat && (!p.places || p.places.includes(place))).map(([id, plan]) => ({ id, plan, ready: buildExtra(id, { place, mins: CATS[cat].mins[1] }, state).items.length > 0 || !!plan.steady }));
}
const rotate = (a, n) => (a.length ? [...a.slice(n % a.length), ...a.slice(0, n % a.length)] : a);

/** Poses for the minutes: the important ones first, then the others, then longer holds (up to a minute), all in the order of the flow. */
function poses(plan, mins, place, state) {
  const list = plan.poses.filter(([id]) => ok(id, place, state)).map(([id, p], i) => ({ id, p, i, sec: STRETCHES[id].sec, sides: STRETCHES[id].side ? 2 : 1, hold: STRETCHES[id].kind === 'hold' }));
  const cost = (x) => x.sides * x.sec + (x.sides - 1) * CHANGE_SIDE + GAP; const sum = (l) => l.reduce((n, x) => n + cost(x), 0);
  const want = mins * 60; let out = [];
  for (const x of [...list].sort((a, b) => a.p - b.p || a.i - b.i)) if (x.p === 1 ? sum(out) + cost(x) <= want * 1.1 : sum(out) + cost(x) <= want) out.push(x);
  const max = (x) => (x.id === 'legs_up_wall' || x.id === 'savasana' ? 300 : x.id === 'neck_side' ? 30 : x.hold ? 60 : 45);
  for (let go = true; go;) { go = false; for (const x of out) if (x.sec + 5 <= max(x) && sum(out) + 5 * x.sides <= want) { x.sec += 5; go = true; } }
  return out.sort((a, b) => a.i - b.i).map(x => E.stretchItem(x.id, 'stretch', x.sec));
}
function lift(exId, sets, big, state) {
  const reps = REPS[exId] || (big ? [8, 12] : [10, 15]);
  return E.strengthItem(exId, { id: 'x_' + exId, sets, reps, rest: big && !REPS[exId] ? 90 : 60 }, 'main', state);
}
const coreMove = (id, sets, state) => { const it = E.addedCoreItem(id, state); return { ...it, sets: Array.from({ length: sets }, () => ({ ...it.sets[0] })) }; };

/** Full body or one muscle: as many moves as the time allows, 2–4 sets each. */
function lifts(plan, mins, place, n, state) {
  const time = mins - (place === 'gym' ? 7 : 4); const total = Math.max(plan.slots ? 8 : 5, Math.round(time / MIN_SET)); // the warm-up and one stretch need the rest
  const good = (ids) => (ids || []).filter(id => ok(id, place, state)); const core = rotate(good(CORE_FILL[place]), n);
  let moves = []; const want = Math.max(plan.slots ? 4 : 2, Math.min(plan.slots ? 7 : 6, Math.round(total / (plan.slots ? 2.2 : 2.8))));
  const add = (id, big, isCore) => { if (id && !moves.some(m => m.id === id) && moves.length < want) moves.push({ id, big, isCore }); };
  if (plan.slots) {
    for (const s of plan.slots) { if (s.core) add(core[0], false, true); else add(rotate(good(s[place]), n)[0], moves.length < 3); }
  } else if (plan.core) core.slice(0, want).forEach(id => add(id, false, true));
  else {
    const p = plan[place]; if (!p) return [];
    const first = rotate(good(p.first), n), more = rotate(good(p.more), n); add(first[0] || more[0], true); [...more, ...first].forEach(id => add(id, false));
    if (!moves.length) return [];
    if (moves.length * 4 < total) core.slice(0, 3).forEach(id => { if (moves.length * 4 < total) add(id, false, true); }); // few moves for this muscle: a little core at the end
  }
  if (!moves.length) return [];
  const sets = moves.map(() => 0); let left = total;
  for (let round = 0; round < 4 && left > 0; round++) for (let i = 0; i < moves.length && left > 0; i++) { sets[i]++; left--; }
  return moves.map((m, i) => (m.isCore ? coreMove(m.id, sets[i], state) : lift(m.id, sets[i], m.big, state)));
}
const timed = (exId, sec, rounds, rest) => ({ ...E.stretchItem(exId, 'cardio', sec), side: false, rest, target: { r: sec, note: 'Find a pace you can keep until the last round' }, sets: Array.from({ length: rounds }, () => ({ w: '', r: sec, done: false })) });
/** Short moves to get warm at home. */
const homeWarm = (place, state, not = []) => ['step_jack', 'arm_circles', 'squat_bw', 'leg_swings', 'lunge_twist'].filter(id => ok(id, place, state) && !not.includes(id)).slice(0, 2).map(id => E.stretchItem(id, 'mobility', 40));

export function buildExtra(id, { place = 'gym', mins = 20 } = {}, state) {
  const plan = PLANS[id]; const n = E.done(state).filter(s => s.template === id).length;
  const sess = { ...E.newSession(id, n + 1, state), place, plannedMin: mins };
  const machines = WARMUP_MACHINES.filter(m => !E.isOut(m, state)); const machine = machines[0] || 'treadmill';
  const noWarm = () => { sess.noWarm = true; sess.warmup = { exId: 'treadmill', minutes: 0, done: true }; };
  const end = (k) => E.endStretches(sess.items, 45, state).slice(0, k);
  if (plan.poses) { noWarm(); sess.flow = true; sess.items = poses(plan, mins, place, state); return sess; }
  if (plan.steady) {
    sess.warmup = { exId: machine, minutes: mins, done: false, mode: 'timed', plan: mins - 2 };
    sess.items = ['calf_wall', 'hip_flexor_kneel'].filter(x => ok(x, place, state)).slice(0, 1).map(x => E.stretchItem(x)); return sess;
  }
  if (plan.work) {
    const r = plan.rounds[mins] || plan.rounds[20]; sess.flow = true; sess.circuit = true;
    if (plan.places) { sess.warmup = { exId: machine, minutes: 5, done: false, mode: 'timed', plan: 5 }; sess.items = machines.length ? [timed(machine, plan.work, r, plan.easy)] : []; }
    else {
      noWarm(); const moves = plan.moves.filter(x => ok(x, place, state)); const total = r * plan.moves.length;
      sess.items = moves.map((x, i) => timed(x, plan.work, Math.floor(total / moves.length) + (i < total % moves.length ? 1 : 0), plan.easy)); if (sess.items.length) sess.items.unshift(...homeWarm(place, state, [...plan.moves, 'step_jack'])); // step_jack stays free as a swap
    }
    if (sess.items.length && mins > 15) sess.items.push(...['calf_wall', 'hip_flexor_kneel', 'hamstring_lying'].filter(x => ok(x, place, state)).slice(0, 1).map(x => E.stretchItem(x)));
    return sess;
  }
  sess.items = lifts(plan, mins, place, n, state); if (!sess.items.length) return sess;
  if (state.settings.stretch !== false) sess.items.push(...end(1));
  if (place === 'gym') sess.warmup = { exId: machine, minutes: 5, done: false, mode: 'timed', plan: 5 };
  else { noWarm(); sess.items.unshift(...homeWarm(place, state)); }
  return sess;
}

/**
 * In a flow: the set that comes after this one, or null at the end. skip = uids you skipped.
 * Circuit: one set of each cardio move, then the next round. Otherwise the next open move in the list.
 */
export function flowNext(sess, skip = []) {
  const open = sess.items.filter(i => !skip.includes(i.uid) && i.sets.some(x => !x.done)); const first = open[0]; if (!first) return null;
  if (!sess.circuit || first.block !== 'cardio') return first;
  const n = (i) => i.sets.filter(x => x.done).length;
  return open.filter(i => i.block === 'cardio').reduce((a, b) => (n(b) < n(a) ? b : a));
}
/** Seconds before the next set starts. */
export function flowGap(from, to) {
  if (from === to && from.sets.some(x => x.side)) return CHANGE_SIDE;
  if (from.block === 'cardio' && to.block === 'cardio') return from.rest;
  return from.block === 'cardio' && WARMUP_MACHINES.includes(from.exId) ? GET_OFF : GAP;
}
/** Minutes and moves of a built plan, for the cards. */
export const movesOf = (sess) => new Set(sess.items.map(i => i.exId)).size;
/** Roughly how long it takes, in minutes: timed moves with their gaps, sets with their rests. */
export function minutesOf(sess) {
  const warm = sess.noWarm ? 0 : (+sess.warmup.plan || 0) + 2;
  return Math.round(warm + sess.items.reduce((n, it) => n + (EX[it.exId].unit !== 'min' && !E.isStretch(it) ? it.sets.length * (0.7 + (it.rest || 60) / 60) : it.sets.reduce((k, x) => k + (+x.r || 30) + (it.block === 'cardio' ? it.rest : x.side === 'L' ? CHANGE_SIDE : GAP), 0) / 60), 0));
}
