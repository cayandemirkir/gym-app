// Numbers for the Coach tab: how you are doing, what the next workout asks for, what improved or got stuck, and a small weekly challenge.
// Everything is worked out from the sets you logged; nothing here changes saved data. The weights and reps come from js/target.js.
import { EX, EXERCISES, BODYWEIGHT } from './data/exercises.js';
import { done, history, e1rm, isOut, isStretch, isCoreOnly, weekGoal, daysOf, alternatives, STRENGTH_BLOCKS } from './engine.js';
import { isStuck, daysOff, lastBreak, HOLD_DAYS } from './target.js';
import { BODY_GROUPS, muscleSets, weekRange } from './body.js';

const DAY = 86400000;
const lift = (x) => Math.max(...x.sets.map(s => +s.w || 0));
const kgOf = (h) => h.every(x => lift(x) > 0);
const value = (x, kg) => Math.max(...x.sets.map(s => (kg ? e1rm(+s.w, +s.r) : +s.r)));
const best = (x) => x.sets.reduce((a, s) => ((e1rm(+s.w, +s.r) || +s.r / 1000) > (e1rm(+a.w, +a.r) || +a.r / 1000) ? s : a));
const top = (x) => { const w = lift(x); return { w, r: Math.min(...x.sets.filter(s => (+s.w || 0) === w).map(s => +s.r)) }; };

/** Every exercise with weights, trained in the last `days` days: how it changed since before that (or since its first time in it). */
export function progress(state, days = 28, now = Date.now()) {
  const ids = new Set(done(state).filter(s => now - new Date(s.date) < days * DAY).flatMap(s => s.items.filter(i => STRENGTH_BLOCKS.includes(i.block) && i.sets.some(x => x.done)).map(i => i.exId)));
  const out = [];
  for (const id of ids) {
    const h = history(id, state, { blocks: STRENGTH_BLOCKS }); if (h.length < 2) continue;
    const from = h.find(x => now - new Date(x.date) >= days * DAY) || h[h.length - 1]; const kg = kgOf([h[0], from]);
    const vals = h.slice(0, 8).reverse().map(x => value(x, kg));
    out.push({ id, vals, pct: Math.round((value(h[0], kg) / value(from, kg) - 1) * 100), from: best(from), to: best(h[0]), h });
  }
  return out;
}

/**
 * The review: { better: [...best first], stuck: [{ id, times, next }], overall: % or null, back: { days, home, of } or null, off, need }.
 * overall = the middle one of all changes (one odd exercise can't pull it), from 3 exercises on.
 * back = coming back after a break: how many of your exercises are at their old weight again.
 */
export function review(state, now = Date.now()) {
  const all = progress(state, 28, now); const off = daysOff(state, now);
  const better = all.filter(x => x.pct > 0).sort((a, b) => b.pct - a.pct);
  const stuck = all.filter(x => isStuck(x.h, repsOf(x.id, state)[1])).map(x => ({ id: x.id, at: top(x.h[0]), swap: x.h.slice(3, 9).some(y => y.plan === 'light') ? swapFor(x.id, state) : null }));
  const mid = all.map(x => x.pct).sort((a, b) => a - b); const overall = mid.length >= 3 ? mid[mid.length >> 1] : null;
  let back = null;
  if (off != null && off < HOLD_DAYS) {
    let of = 0, home = 0, days = 0;
    for (const x of all) { const br = lastBreak(x.id, state, now); if (!br || now - br.end > 70 * DAY) continue;
      const old = x.h.filter(y => new Date(y.date) < br.end); if (!old.length || !lift(old[0])) continue;
      of++; days = Math.max(days, br.days); if (lift(x.h[0]) >= Math.max(...old.slice(0, 3).map(lift))) home++; }
    if (of && home < of) back = { days, home, of };
  }
  return { better, stuck, overall, back, off, need: Math.max(0, 3 - done(state).filter(s => !isCoreOnly(s)).length) };
}
/** The rep range you last used for this exercise. */
function repsOf(id, state) {
  for (const s of done(state).reverse()) { const it = s.items.find(i => i.exId === id && Array.isArray(i.reps) && i.block !== 'finisher'); if (it) return it.reps; }
  return [8, 12];
}
/** Another exercise for the same muscles, for one that stays stuck. */
function swapFor(id, state) {
  for (const s of done(state).reverse()) { const it = s.items.find(i => i.exId === id && STRENGTH_BLOCKS.includes(i.block)); if (it) return alternatives(it, state).find(x => !isOut(x, state)) || null; }
  return null;
}

/** One word for how it goes: start · away (2 weeks or more off) · back · up · stuck · steady. */
export function mood(r) {
  if (r.need) return 'start';
  if (r.off >= HOLD_DAYS) return 'away';
  if (r.back) return 'back';
  if (r.stuck.length > r.better.length) return 'stuck';
  return r.better.length ? 'up' : 'steady';
}
/** Workouts per week, oldest first; the last one is this week. */
export const rhythm = (state, weeks = 8, now = new Date()) => { const d = done(state);
  return Array.from({ length: weeks }, (_, i) => { const { from, to } = weekRange(i - weeks + 1, now); return d.filter(s => { const x = new Date(s.date); return x >= from && x < to; }).length; }); };

/** The change from last time to today's target, for a workout item: { kind, kg?, reps?, last }. */
export function change(item, state) {
  const p = item.target.plan; const h = history(item.exId, state, { blocks: item.block === 'finisher' ? ['finisher'] : STRENGTH_BLOCKS })[0];
  if (!h) return { kind: 'new', last: null };
  const last = top(h); const kg = Math.round(((+item.target.w || 0) - last.w) * 100) / 100; const reps = item.target.r - last.r;
  const kind = kg > 0 ? 'up' : kg < 0 || p === 'back' || p === 'light' ? 'down' : reps > 0 ? 'rep' : 'same';
  return { kind, kg, reps, last, date: h.date };
}

// ───────── challenge of the week ─────────
/**
 * One small challenge, the same until Monday; n = how often you asked for another. It is only a suggestion (kept in localStorage by the app).
 * { type: 'reps', id, w, r } one rep more than ever at your working weight · { type: 'try', id } a move you never did
 * { type: 'muscle', key, goal } sets for the muscle that got the least · { type: 'week', goal } reach your number of workouts
 */
export function makeChallenge(state, n = 0, now = new Date()) {
  const from = weekRange(0, now).from; const t = now.getTime(); const list = []; const r = review(state, t); const m = mood(r);
  const wk = weekGoal(state, now); const week = { type: 'week', goal: daysOf(state) };
  const early = wk.goal - wk.done <= 7 - ((now.getDay() + 6) % 7); // still possible this week
  if (m === 'start' || m === 'away' || m === 'back') { if (early && wk.done < wk.goal) list.push(week); } // first the rhythm, no records
  else for (const x of progress(state, 28, t).filter(x => !r.stuck.some(s => s.id === x.id)).sort((a, b) => b.h.length - a.h.length).slice(0, 3)) {
    const w = lift(x.h[0]); if (!w && !BODYWEIGHT.has(x.id)) continue;
    const most = Math.max(...x.h.flatMap(y => y.sets.filter(s => (+s.w || 0) === w).map(s => +s.r)));
    if (most < 15) list.push({ type: 'reps', id: x.id, w, r: most + 1 });
  }
  // the muscle with the fewest sets in the last 4 weeks (not one you can't train now)
  const recent = done(state).filter(s => t - new Date(s.date) < 28 * DAY);
  const groups = BODY_GROUPS.filter(g => EXERCISES.some(e => e.pm.some(p => g.ids.includes(p)) && e.group !== 'Stretch' && !isOut(e.id, state)));
  if (recent.length >= 3) { const low = groups.map(g => ({ g, s: muscleSets(recent, g.ids) / 4 })).sort((a, b) => a.s - b.s)[0]; if (low && low.s < 10 && m !== 'back') list.splice(1, 0, { type: 'muscle', key: low.g.key, goal: Math.max(4, Math.min(10, Math.ceil(low.s) + 2)) }); }
  const did = new Set(done(state).flatMap(s => s.items.filter(i => i.sets.some(x => x.done)).map(i => i.exId)));
  const fresh = EXERCISES.filter(e => !did.has(e.id) && !['Stretch', 'Cardio'].includes(e.group) && !isOut(e.id, state));
  const turn = Math.floor(from.getTime() / (7 * DAY));
  if (fresh.length) list.push({ type: 'try', id: fresh[(turn * 7 + n) % fresh.length].id });
  if (!list.length) list.push(week);
  return { week: from.toDateString(), n, ...list[(turn + n) % list.length] };
}
export const challengeValid = (c, state, now = new Date()) => !!c && c.week === weekRange(0, now).from.toDateString()
  && (c.type === 'week' ? c.goal === daysOf(state) : c.type === 'muscle' ? BODY_GROUPS.some(g => g.key === c.key) && c.goal > 0 : ['reps', 'try'].includes(c.type) && !!EX[c.id] && !isOut(c.id, state));
/** How far the challenge is this week: { have, goal, done }. */
export function challengeState(c, state, now = new Date()) {
  const { from, to } = weekRange(0, now); const list = done(state).filter(s => { const d = new Date(s.date); return d >= from && d < to; });
  const sets = list.flatMap(s => s.items.filter(i => i.exId === c.id && !isStretch(i)).flatMap(i => i.sets.filter(x => x.done)));
  const out = (have, goal) => ({ have, goal, done: have >= goal });
  if (c.type === 'week') return out(list.length, c.goal);
  if (c.type === 'muscle') return out(muscleSets(list, BODY_GROUPS.find(g => g.key === c.key).ids), c.goal);
  if (c.type === 'try') return out(sets.length ? 1 : 0, 1);
  return out(sets.some(x => (+x.w || 0) >= c.w && +x.r >= c.r) ? 1 : 0, 1);
}
