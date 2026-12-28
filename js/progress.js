// Numbers for the graphs in History: one line per exercise, overall strength, and the last weeks.
// Everything is worked out from the sets you logged; nothing here changes saved data.
import { EX, BODYWEIGHT } from './data/exercises.js';
import { done, history, e1rm, isStretch } from './engine.js';
import { weekSummary } from './body.js';

const DAY = 86400000;
const pctOf = (now, first) => (first > 0 ? Math.round((now / first - 1) * 100) : 0);

/**
 * All workouts with this exercise, oldest first: { unit: 'kg' | 'reps' | 'sec' | 'min', list: [{ date, id, top, value, weight, volume }] }.
 * value = what the line shows: estimated 1-rep max, or the most reps / longest time when there is no weight. top = the set behind it.
 * A finisher is light on purpose, so it is not mixed with heavy sets: the kind you did most often makes the line.
 */
export function series(exId, state) {
  const ex = EX[exId]; if (!ex) return { unit: 'reps', list: [] };
  let h = history(exId, state).filter(x => !isStretch(x)).reverse();
  const light = h.filter(x => x.block === 'finisher');
  if (light.length && light.length < h.length) h = light.length > h.length / 2 ? light : h.filter(x => x.block !== 'finisher');
  const time = ex.unit === 'sec' || ex.unit === 'min';
  const kg = !time && !BODYWEIGHT.has(exId) && h.some(x => x.sets.some(s => +s.w > 0));
  const score = (s) => (kg ? e1rm(+s.w, +s.r) : +s.r);
  const by = new Map();
  for (const x of h) { // the same exercise twice in one workout is one point
    const sets = kg ? x.sets.filter(s => +s.w > 0) : x.sets; if (!sets.length) continue; // a forgotten weight would look like a drop to zero
    const p = by.get(x.sessionId); if (p) p.sets.push(...sets); else by.set(x.sessionId, { date: x.date, id: x.sessionId, sets: [...sets] });
  }
  const list = [...by.values()].map(({ date, id, sets }) => {
    const top = sets.reduce((a, b) => (score(b) > score(a) ? b : a));
    return { date, id, top, value: score(top), weight: Math.max(...sets.map(s => +s.w || 0)), volume: sets.reduce((n, s) => n + (+s.w || 0) * (+s.r || 0), 0) };
  });
  return { unit: time ? ex.unit : kg ? 'kg' : 'reps', list };
}

/** First, best and newest point of a line, and the change since the first one in percent. key: value | weight | volume. */
export function change(list, key = 'value') {
  if (!list.length) return null;
  const first = list[0], now = list[list.length - 1]; const best = list.reduce((a, b) => (b[key] > a[key] ? b : a));
  return { first, now, best, pct: pctOf(now[key], first[key]), bestPct: pctOf(best[key], first[key]) };
}

/** Every exercise you did (no stretches), last done first: [{ id, unit, list }]. */
export function allSeries(state) {
  const ids = new Set(done(state).reverse().flatMap(s => s.items.filter(i => !isStretch(i)).map(i => i.exId)));
  return [...ids].filter(id => EX[id]).map(id => ({ id, ...series(id, state) })).filter(x => x.list.length);
}

/**
 * Overall strength: for every exercise with a weight, done in 2 or more workouts, how much it changed since its first time; the average of all of them.
 * An exercise that has not started yet counts as 0 %, so a new exercise never makes the line jump.
 * Returns { n: exercises, points: [{ date, value: percent }] }, or null when there is nothing to compare yet.
 */
export function strength(all) {
  const use = all.filter(x => x.unit === 'kg' && x.list.length > 1); if (!use.length) return null;
  const ratio = new Map(use.map(x => [x.id, 1])); const at = new Map();
  for (const x of use) for (const p of x.list) { if (!at.has(p.date)) at.set(p.date, []); at.get(p.date).push([x.id, p.value / x.list[0].value]); }
  const points = [...at].sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => {
    for (const [id, r] of list) ratio.set(id, r);
    return { date, value: ([...ratio.values()].reduce((a, b) => a + b, 0) / ratio.size - 1) * 100 };
  });
  return { n: use.length, points };
}

/** The last weeks, oldest first; the last one is this week: [{ from, workouts, minutes, volume, records }]. */
export const weeks = (state, n = 12, now = new Date()) => Array.from({ length: n }, (_, i) => weekSummary(state, i - n + 1, now));

/** Only the points of the last days, counted back from today. 0 = all of them. */
export const lastDays = (list, days, now = Date.now()) => (days ? list.filter(p => now - new Date(p.date) <= days * DAY) : list);
