// Numbers for the focus tab (core, biceps, back…): today's mix, moves tried, weekly sets and strength gains.
// Everything is worked out from the sets you logged; nothing here changes saved data.
import { EX, EXERCISES } from './data/exercises.js';
import { FOCUS_AREAS, CORE_SKILLS, CORE_ORDER, CORE_EXTRAS } from './data/program.js';
import { focusOf, isOut, history, done, e1rm, coreLevelDef, addedCoreItem, focusItem, localDay } from './engine.js';
import { muscleSets, weekRange } from './body.js';

/** Muscles of each focus area (ids as in js/musclemap.js). */
export const FOCUS_MUSCLES = {
  core: ['abs', 'obliques'], biceps: ['biceps'], triceps: ['triceps'], shoulders: ['side_delt', 'front_delt', 'rear_delt'], chest: ['chest'],
  back: ['lats', 'upper_back', 'traps', 'lower_back'], legs: ['quads', 'hamstrings', 'calves', 'adductors', 'abductors'], glutes: ['glutes'],
};
export const WEEK_GOAL = 10; // sets a week for one muscle group, the same line as "a lot" on the Body tab
const DAY = 86400000;

/** Every move of the area you can do: the app's picks first, then the rest of the library that trains it as a main muscle. */
export function focusMoves(key, state) {
  const ids = key === 'core'
    ? [...CORE_ORDER.flatMap(k => CORE_SKILLS[k].levels.map(l => l.ex)), ...CORE_EXTRAS.map(x => x.ex), ...EXERCISES.filter(e => e.group === 'Core').map(e => e.id)]
    : [...FOCUS_AREAS[key].ex, ...EXERCISES.filter(e => !['Core', 'Stretch', 'Cardio'].includes(e.group) && e.pm.some(m => FOCUS_MUSCLES[key].includes(m))).map(e => e.id)];
  return [...new Set(ids)].filter(id => EX[id] && !isOut(id, state));
}
/** Finished sessions per exercise: Map of id → { n, last }. */
export function doneMap(state) {
  const out = new Map();
  for (const s of done(state)) for (const id of new Set(s.items.filter(i => i.sets.some(x => x.done)).map(i => i.exId))) out.set(id, { n: (out.get(id)?.n || 0) + 1, last: s.date });
  return out;
}
/** A core move that is the current step of a ladder opens as that ladder, so it counts for the level. */
export const coreKey = (exId, state) => CORE_ORDER.find(k => coreLevelDef(k, state.core.levels[k] || 1).ex === exId) || exId;
/** The workout item behind a key: a ladder skill or an exercise id. */
export const itemFor = (key, area, state) => (area === 'core' ? addedCoreItem(key, state) : focusItem(key, area, state));

/** How far a core skill is, 0…1: the level plus half a step for each win on the way to the next one. */
export function skillPart(skill, state) {
  const max = CORE_SKILLS[skill].levels.length; const lvl = Math.min(state.core.levels[skill] || 1, max);
  return lvl >= max ? 1 : (lvl - 1 + Math.min(state.core.wins[skill] || 0, 1) / 2) / (max - 1);
}

/**
 * Three moves for today: one to get better at, one you haven't done for a while and one you never tried.
 * n = how often you shuffled. Returns [{ key, ex, role: 'up' | 'back' | 'again' | 'new' }].
 */
export function makeMix(state, n = 0, now = new Date()) {
  const area = focusOf(state); const moves = focusMoves(area, state); const map = doneMap(state);
  const turn = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / DAY) + n;
  const out = [];
  const add = (ex, role, key = area === 'core' ? coreKey(ex, state) : ex) => { if (ex && !out.some(x => x.ex === ex)) out.push({ key, ex, role }); };
  const rotate = (a, by) => (a.length ? [...a.slice(by % a.length), ...a.slice(0, by % a.length)] : a);
  // of equal choices, one for a muscle that is not in the mix yet (front and back thigh, not two for the front)
  const pick = (list) => { const l = list.filter(id => !out.some(x => x.ex === id)); return l.find(id => !out.some(x => EX[x.ex].pm[0] === EX[id].pm[0])) || l[0]; };
  if (area === 'core') { // the lowest skill first
    const skills = CORE_ORDER.map(k => ({ k, ex: coreLevelDef(k, state.core.levels[k] || 1).ex })).filter(x => moves.includes(x.ex)).sort((a, b) => skillPart(a.k, state) - skillPart(b.k, state));
    const s = rotate(skills, n)[0]; if (s) add(s.ex, 'up', s.k);
  } else { // one of the three you do most
    const most = moves.filter(id => map.has(id)).sort((a, b) => map.get(b).n - map.get(a).n).slice(0, 3);
    add(rotate(most, turn)[0] || moves[0], map.size && most.length ? 'up' : 'new');
  }
  const old = moves.filter(id => map.has(id)).sort((a, b) => map.get(a).last.localeCompare(map.get(b).last));
  const fresh = rotate(moves.filter(id => !map.has(id)), turn);
  const back = pick(rotate(old.slice(0, Math.max(3, old.length >> 1)), n));
  if (back) add(back, now - new Date(map.get(back).last) >= 10 * DAY ? 'back' : 'again');
  while (out.length < 3) {
    const id = pick(fresh); const again = id ? null : pick(old); if (!id && !again) break;
    add(id || again, id ? 'new' : 'again');
  }
  return out;
}
/** Is a saved mix still right for today, this area and this gym? */
export const mixValid = (m, state, now = new Date()) => !!m && m.day === localDay(now) && m.area === focusOf(state) && Array.isArray(m.items) && m.items.length > 0
  && m.items.every(x => EX[x.ex] && !isOut(x.ex, state) && (EX[x.key] || CORE_SKILLS[x.key]));

/** Rough minutes for a list of items: the work, the rests, and a minute to set up each move. */
export function mixMinutes(items) {
  const sec = items.reduce((n, it) => n + 60 + it.sets.length * ((it.unit === 'sec' ? it.target.r : 35) * (it.side ? 2 : 1)) + (it.sets.length - 1) * (it.rest || 60), 0);
  return Math.max(5, Math.round(sec / 60));
}

/** Sets for the area in the last weeks, oldest first; the last number is this week. */
export const weekSets = (state, key, weeks = 4, now = new Date()) => Array.from({ length: weeks }, (_, i) => {
  const { from, to } = weekRange(i - weeks + 1, now);
  return muscleSets(done(state).filter(s => { const d = new Date(s.date); return d >= from && d < to; }), FOCUS_MUSCLES[key]);
});

/** Strength since the first time, for each move done in 2 or more workouts: [{ id, pct, vals }], best first. */
export function gains(state, key) {
  const out = [];
  for (const id of focusMoves(key, state)) {
    const h = history(id, state, { blocks: ['main', 'extra'] }).reverse(); if (h.length < 2) continue;
    const kg = h.every(x => x.sets.some(s => +s.w > 0)); // no weight written down: compare the reps
    const vals = h.map(x => Math.max(...x.sets.map(s => (kg ? e1rm(+s.w, +s.r) : +s.r))));
    out.push({ id, vals, pct: Math.round((vals[vals.length - 1] / vals[0] - 1) * 100) });
  }
  return out.sort((a, b) => b.pct - a.pct);
}
