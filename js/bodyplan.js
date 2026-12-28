// How your weight and measurements change the plan. You choose a goal (settings.goal), the app looks at the trend of the
// values you saved (settings.body) and may do two things: a longer easy warm-up (cardio), or one more set for muscles that get little work.
// Only settings.goal and settings.goalAt are saved. Everything else is worked out again each time, so a wrong value you correct corrects the plan too.
//
// Where the numbers come from (checked Dec 2026):
// - Losing weight: 0.5–1 % of body weight a week keeps the most muscle (Helms et al. 2014).
// - Gaining: 0.25–0.5 % a week (Iraki et al. 2019).
// - Cardio: waist and body fat fall with more minutes a week; from 150 min a week the change is clearly useful (Jayedi et al. 2024).
//   Cardio next to lifting does not cost whole-muscle growth or maximum strength; explosive strength may suffer a little (Lundberg et al. 2022 and the review it builds on). So it stays short and easy.
// - Eating a lot less (about 500 kcal a day) stops muscle gain, not strength (Murphy & Koehler 2022). So losing too fast is not answered with more work.
// - Sets: more weekly sets, more growth, with less return above about 10 (Pelland et al. 2024). While losing weight the evidence for more sets is weak (Roth et al. 2022).
// - Waist under half of your height (NICE NG246).
// - Noise: weight moves about 0.35 % within a week (Turicchi et al. 2020). For a multi-frequency body scan we took the day-to-day and
//   test-retest spread of a 2024 study (Front. Nutr. 1491931) × 2.77, the usual rule for the smallest real change. The tape limits are our choice.
//   One measurement never changes the plan: it takes two, 2 weeks or more apart.
// The exact steps (+7 minutes, +1 set) are a careful choice, not from a study.
import { EX } from './data/exercises.js';
import { done, daysOf } from './engine.js';
import { daysOff, HOLD_DAYS } from './target.js';
import { cleanBody, muscleSets, todayKey } from './body.js';

export const GOALS = [['fat', 'Lose fat'], ['muscle', 'Build muscle'], ['both', 'Both, slowly'], ['fit', 'Stay fit, change nothing']];
export const goalOf = (state) => (GOALS.some(([k]) => k === state.settings.goal) ? state.settings.goal : null);
export const WARM_MIN = 8; export const CARDIO_MIN = 15; // minutes on the warm-up machine: normal, and with more cardio
export const FRESH = 42; // days a measurement keeps counting

/** Smallest change that is more than chance. weight: % of your weight; the rest in their own unit. */
export const NOISE = { weight: 1, fat: 1.9, fatKg: 1.5, muscle: 0.9, lean: 1.8, waist: 2, arm: 1, chest: 2, thigh: 2 };
const PARTS = { arm: ['biceps', 'triceps'], chest: ['chest'], thigh: ['quads', 'hamstrings'] };

const dayNo = (d) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000);
const mean = (a, f) => a.reduce((n, x) => n + f(x), 0) / a.length;
const r1 = (n) => Math.round(n * 10) / 10;

/**
 * The change of one value: the average of its newest week against the week around an older measurement (2–10 weeks before, best about `gap` days).
 * { k, from, to, diff, days, pct (a week), dir: -1 | 0 | 1 } or null when there is nothing to compare. dir 0 = too small to be sure.
 */
export function trend(list, k, today, gap = 28) {
  const p = list.filter(x => x[k] && x.n <= today); const last = p[p.length - 1];
  if (!last || today - last.n > FRESH) return null;
  const old = p.filter(x => last.n - x.n >= 14 && last.n - x.n <= 70); if (!old.length) return null;
  const at = old.reduce((a, x) => (Math.abs(last.n - x.n - gap) <= Math.abs(last.n - a.n - gap) ? x : a));
  const now = p.filter(x => last.n - x.n < 7); const then = p.filter(x => Math.abs(x.n - at.n) <= 3);
  const to = mean(now, x => x[k]), from = mean(then, x => x[k]); const days = mean(now, x => x.n) - mean(then, x => x.n);
  const diff = to - from; const limit = k === 'weight' ? from * NOISE.weight / 100 : NOISE[k];
  return { k, from: r1(from), to: r1(to), diff: r1(diff), days: Math.round(days), pct: diff / from * 100 / days * 7, dir: Math.abs(diff) + 1e-9 < limit ? 0 : Math.sign(diff) };
}

/** What the values say on one day, and what follows from it: { id, cardio?, sets?, parts? }. Left out = stay with what the plan has. */
function judge(list, goal, today, heightCm) {
  const gap = goal === 'fat' ? 28 : 42; const get = (k) => trend(list, k, today, gap);
  const T = Object.fromEntries(Object.keys(NOISE).map(k => [k, get(k)]).filter(([, v]) => v));
  const w = T.weight, fat = T.fat || T.fatKg, m = T.muscle || T.lean, waist = T.waist;
  const seen = list.filter(x => x.n <= today); const out = (id, x = {}) => ({ id, trends: T, ...x }); const off = { cardio: false, sets: false };
  const kg = seen.filter(x => x.weight).pop()?.weight; const cm = seen.filter(x => x.waist && today - x.n <= FRESH).pop()?.waist;
  const ratio = cm && heightCm > 100 ? cm / heightCm : null;
  if (goal === 'fit') return out('fit', { ...off, ratio });
  if (!seen.length) return out('none', off);
  if (today - seen[seen.length - 1].n > FRESH) return out('stale', off);
  if (goal !== 'muscle' && kg && heightCm > 100 && kg / (heightCm / 100) ** 2 < 18.5) return out('low', off);
  if (!w && !fat && !m && !waist) return out('need', { ...off, ratio });
  const f = Math.sign((fat?.dir || 0) + (waist?.dir || 0)); const fKnown = !!(fat || waist); const wd = w?.dir || 0; const md = m?.dir || 0;
  const flat = Math.max(...[w, fat, m, waist].filter(Boolean).map(x => x.days)) >= (goal === 'fat' ? 21 : 28); // long enough to say "nothing moves"
  const say = (id, x) => out(id, { ...x, ratio });
  if (goal === 'muscle') {
    if (wd < 0) return say('less', off); // no energy to grow: more sets would not help
    if (md < 0) return say('muscle', { cardio: false, sets: true });
    if (f > 0) return say('gainfat', { cardio: true });
    if (wd > 0 && w.pct > 0.5) return say('gainfast', {});
    const parts = Object.keys(PARTS).filter(k => T[k]?.dir < 0);
    if (parts.length) return say('part', { sets: true, parts });
    if (wd > 0 || md > 0) return say('good', {});
    return flat ? say('flat', { sets: true }) : say('wait', {});
  }
  if (wd < 0 && w.pct < -1) return say('fast', off);
  if (md < 0) return say('muscle', { cardio: false, sets: true });
  if (goal === 'fat') {
    if (f < 0 || (wd < 0 && f <= 0)) return say('good', {});
    if (f > 0 || wd > 0) return say('up', { cardio: true });
    return flat ? say('flat', { cardio: true }) : say('wait', {});
  }
  if (f < 0 || (md > 0 && f <= 0)) return say('good', {});
  if (f > 0) return say('up', { cardio: true });
  if (!fKnown && !m) return say('blind', {}); // weight alone can't tell fat from muscle
  return flat ? say('flat', ratio >= 0.5 ? { cardio: true } : { sets: true }) : say('wait', {});
}

const memo = new WeakMap(); // the list is replaced whenever a value changes, so it can be the key
/**
 * What your measurements ask of the plan today: { goal, id, trends, cardio, sets, parts, ratio, last, next }.
 * It goes through your measuring days since you chose the goal, one after the other. While things go well, what was added stays.
 * next = the day from which a second measurement says something.
 */
export function bodyPlan(state, now = todayKey()) {
  const goal = goalOf(state); const none = { goal, id: null, trends: {}, cardio: false, sets: false, parts: [], ratio: null, last: null, next: null };
  if (!goal) return none;
  const src = Array.isArray(state.settings.body) ? state.settings.body : []; const height = +state.settings.profile?.heightCm || 0;
  const key = [goal, state.settings.goalAt, height, now].join('|'); const hit = memo.get(src); if (hit?.key === key) return hit.plan;
  const list = cleanBody(src).map(x => ({ ...x, n: dayNo(x.d) })); const today = dayNo(now); const start = /^\d{4}-\d\d-\d\d$/.test(state.settings.goalAt) ? dayNo(state.settings.goalAt) : today;
  const days = [...new Set([start, ...list.map(x => x.n).filter(n => n > start), today])].filter(n => n <= today).sort((a, b) => a - b);
  let cardio = false, sets = false, parts = [], j = null;
  for (const n of days) { j = judge(list, goal, n, height); cardio = j.cardio ?? cardio; if (j.sets != null) { sets = j.sets; parts = j.parts || []; } }
  const seen = list.filter(x => x.n <= today); const last = seen[seen.length - 1]?.d || null;
  const next = j?.id === 'need' ? new Date((Math.max(seen.find(x => today - x.n <= FRESH).n + 14, today)) * 86400000).toISOString().slice(0, 10) : null;
  const plan = { goal, id: j.id, trends: j.trends, cardio, sets, parts, ratio: j.ratio ?? null, last, next };
  memo.set(src, { key, plan }); return plan;
}

/** Workouts in the last 4 weeks against your number of days: { have, of, ok }. Extra sets only make sense once you come regularly. */
export function regular(state, now = Date.now()) {
  const have = done(state).filter(s => now - new Date(s.date) < 28 * 86400000).length; const of = daysOf(state) * 4;
  return { have, of, ok: have >= of * 0.7 };
}
const MORE_SETS = { 30: 1, 45: 2, 60: 3 }; // how many exercises get one more set
/**
 * Adds one set (item.plus = 1, optional) to the main exercises whose muscles had the fewest sets lately, under 10 a week.
 * Never while you come back from a break, on an easier day or on a new exercise.
 */
export function addSets(items, mins, state, now = Date.now()) {
  const p = bodyPlan(state); if (!p.sets || !regular(state, now).ok || daysOff(state, now) >= HOLD_DAYS) return;
  const recent = done(state).filter(s => now - new Date(s.date) < 28 * 86400000); const first = p.parts.flatMap(k => PARTS[k]);
  const rows = items.filter(i => i.block === 'main' && ['rep', 'confirm', 'up'].includes(i.target.plan))
    .map(i => ({ i, n: muscleSets(recent, EX[i.exId].pm) / 4, part: +!EX[i.exId].pm.some(m => first.includes(m)) })).filter(x => x.n < 10)
    .sort((a, b) => a.part - b.part || a.n - b.n);
  for (const { i } of rows.slice(0, MORE_SETS[mins] || 2)) { i.sets.push({ ...i.sets[i.sets.length - 1] }); i.plus = 1; }
}
