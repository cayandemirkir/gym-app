// "Body" screen numbers. Everything is worked out from the sets you logged; nothing here changes saved data.
import { EX } from './data/exercises.js';
import { e1rm, done, isStretch, sessionMinutes, sessionStats, localDay } from './engine.js';

/** The rows of the muscle list. ids match js/musclemap.js. legs: big lower-body muscles, which need longer. */
export const BODY_GROUPS = [
  { key: 'chest', name: 'Chest', ids: ['chest'] },
  { key: 'back', name: 'Back', ids: ['lats', 'upper_back', 'traps'] },
  { key: 'shoulders', name: 'Shoulders', ids: ['front_delt', 'side_delt', 'rear_delt'] },
  { key: 'biceps', name: 'Biceps', ids: ['biceps'] },
  { key: 'triceps', name: 'Triceps', ids: ['triceps'] },
  { key: 'core', name: 'Belly (core)', ids: ['abs', 'obliques'] },
  { key: 'lower_back', name: 'Lower back', ids: ['lower_back'] },
  { key: 'glutes', name: 'Glutes', ids: ['glutes'] },
  { key: 'quads', name: 'Front thigh', ids: ['quads'] },
  { key: 'hamstrings', name: 'Back thigh', ids: ['hamstrings'] },
  { key: 'calves', name: 'Calves', ids: ['calves'] },
];
const LEGS = ['glutes', 'quads', 'hamstrings', 'adductors', 'abductors'];

/** Monday 00:00 to next Monday, local time. offset 0 = this week, -1 = last week. */
export function weekRange(offset = 0, now = new Date()) {
  const monday = now.getDate() - ((now.getDay() + 6) % 7) + offset * 7;
  return { from: new Date(now.getFullYear(), now.getMonth(), monday), to: new Date(now.getFullYear(), now.getMonth(), monday + 7) };
}
const inRange = (state, { from, to }) => done(state).filter(s => { const d = new Date(s.date); return d >= from && d < to; });

/**
 * Finished sets that trained any of these muscles. A main muscle counts 1, a helping muscle ½
 * ("fractional sets", the count that fits the research best: Pelland et al. 2024).
 */
export function muscleSets(sessions, ids) {
  let n = 0;
  for (const s of sessions) for (const it of s.items) {
    if (isStretch(it)) continue;
    const ex = EX[it.exId]; if (!ex) continue;
    const by = ex.pm.some(m => ids.includes(m)) ? 1 : ex.sm.some(m => ids.includes(m)) ? 0.5 : 0;
    if (by) n += by * it.sets.filter(x => x.done).length;
  }
  return n;
}
/** 0 none · 1 a little (under 4 sets) · 2 good (4–9) · 3 a lot (10+). About 4 weekly sets is where muscle growth becomes measurable. */
export const setLevel = (n) => (n <= 0 ? 0 : n < 4 ? 1 : n < 10 ? 2 : 3);

/** Every record so far, same rule as the Wins at the end of a workout: Map of session id → { item index: index of the record set }. */
export function recordMap(state) {
  const best = {}; const out = new Map();
  for (const s of done(state)) {
    const top = {}; const rec = {};
    s.items.forEach((it, k) => {
      if (it.block === 'core' || isStretch(it)) return;
      const v = it.sets.map(x => (x.done ? e1rm(+x.w, +x.r) : 0)); const now = Math.max(0, ...v);
      if (best[it.exId] > 0 && now > best[it.exId]) rec[k] = v.indexOf(now);
      if (it.block === 'main' || it.block === 'finisher') top[it.exId] = Math.max(top[it.exId] || 0, now);
    });
    for (const k in top) best[k] = Math.max(best[k] || 0, top[k]);
    out.set(s.id, rec);
  }
  return out;
}

export function weekSummary(state, offset = 0, now = new Date()) {
  const range = weekRange(offset, now); const list = inRange(state, range);
  const rec = recordMap(state); const records = list.reduce((n, s) => n + Object.keys(rec.get(s.id)).length, 0);
  const st = list.map(sessionStats);
  return { ...range, sessions: list, workouts: list.length, minutes: list.reduce((n, s) => n + (sessionMinutes(s) || 0), 0),
    sets: st.reduce((n, x) => n + x.sets, 0), volume: st.reduce((n, x) => n + x.volume, 0), records };
}

/** Hours a muscle rests after a workout: a rough rule (upper body and belly ~2 days, big leg muscles ~3 days, under 3 sets, such as a light finisher, 1 day). */
export const restHours = (sets, ids) => (sets <= 0 ? 0 : sets < 3 ? 24 : ids.some(m => LEGS.includes(m)) ? 72 : 48);
/** Hours until these muscles are rested again (0 = ready). */
export function restLeft(state, ids, now = Date.now()) {
  let left = 0;
  for (const s of done(state)) {
    const end = s.endedAt || new Date(s.date).getTime();
    if (now - end > 72 * 3600000) continue;
    left = Math.max(left, restHours(muscleSets([s], ids), ids) - (now - end) / 3600000);
  }
  return left;
}

// ───────── weight, body composition and measurements ─────────
// Saved in settings.body: [{ d: '2026-12-25', weight: 68.4, waist: 82 }], one entry a day, oldest first. Part of the backup.
// Body composition comes from a scan or a smart scale. Every value is optional.
export const COMPOSITION = [['fat', 'Body fat', '%'], ['fatKg', 'Fat mass', 'kg'], ['muscle', 'Muscle mass', 'kg'], ['lean', 'Lean mass', 'kg'], ['water', 'Body water', 'L'], ['visceral', 'Visceral fat', ''], ['bioAge', 'Body age', '']];
export const TAPE = [['waist', 'Waist', 'cm'], ['chest', 'Chest', 'cm'], ['arm', 'Arm', 'cm'], ['hips', 'Hips', 'cm'], ['thigh', 'Thigh', 'cm']];
export const METRICS = [['weight', 'Weight', 'kg'], ...COMPOSITION, ...TAPE];
const okNum = (v) => { const n = +String(v ?? '').replace(',', '.'); return n > 0 && n < 400 ? Math.round(n * 10) / 10 : null; };
export function cleanBody(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(x => x && /^\d{4}-\d\d-\d\d$/.test(x.d)).sort((a, b) => a.d.localeCompare(b.d));
}
/** Saves one day's values. Empty fields are left out; a day with no values is removed. */
export function setBodyEntry(list, d, values) {
  const e = { d };
  for (const [k] of METRICS) { const n = okNum(values[k]); if (n) e[k] = n; }
  const rest = cleanBody(list).filter(x => x.d !== d);
  return cleanBody(Object.keys(e).length > 1 ? [...rest, e] : rest);
}
export const bodyPoints = (list, k) => cleanBody(list).filter(x => x[k]).map(x => ({ date: x.d, value: x[k] }));
/**
 * Adds imported rows. A value that is already saved for a day always stays, so importing twice changes nothing.
 * Returns { list, added: how many values are new, days: on how many days }.
 */
export function mergeBody(list, rows) {
  let out = cleanBody(list); let added = 0; let days = 0;
  const byDay = new Map(out.map(x => [x.d, x]));
  for (const row of cleanBody(rows)) {
    const old = byDay.get(row.d) || { d: row.d }; const fresh = {};
    for (const [k] of METRICS) { const n = okNum(row[k]); if (n && !old[k]) fresh[k] = n; }
    const n = Object.keys(fresh).length; if (!n) continue;
    byDay.set(row.d, { ...old, ...fresh }); added += n; days++;
  }
  out = cleanBody([...byDay.values()]);
  return { list: out, added, days };
}
/** What the newest scan says the body is made of, in kg: { d, weight, fat, muscle, other } or null. muscle is null when it was not measured. */
export function makeup(list) {
  const e = cleanBody(list).filter(x => x.weight && (x.fat || x.fatKg)).pop(); if (!e) return null;
  const r = (n) => Math.round(n * 10) / 10;
  const fat = e.fatKg || r(e.weight * e.fat / 100); const free = r(e.weight - fat);
  if (free <= 0) return null;
  const muscle = e.muscle && e.muscle <= free ? e.muscle : null;
  return { d: e.d, weight: e.weight, fat, muscle, other: r(free - (muscle || 0)) };
}
export const todayKey = () => localDay();
