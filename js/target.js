// Today's weight and reps for one exercise. Everything is worked out from the sets you logged; nothing extra is saved,
// except target.plan (optional, on the workout item): which rule gave the target.
//
// Where the numbers come from (checked Dec 2026):
// - Weight up: 2–10 % once you do 1–2 reps over the target (ACSM position stand 2009). We take the low end and ask for it twice in a row.
// - More reps work about as well as more weight (Plotkin et al. 2022), so reps go up first.
// - Time off: strength holds for about 3 weeks, then falls faster, ~14 % after 7–8 weeks (McMaster et al. 2013).
//   Under a month off: about 20 % lighter in the first week; coming back takes about half the time you were away (Stronger By Science, review of the studies).
//   After 10 weeks off, the old level was back within about 5 weeks of training (Halonen et al. 2024).
//   After 2 weeks or more without training the first two weeks need less volume (CSCCa and NSCA guidelines 2019).
// - Stuck: one lighter day (less weight or fewer sets) and then on again. A deload is common practice (Bell et al. 2023); the exact 10 % is our choice.
import { EX, BODYWEIGHT, BODY_ONLY } from './data/exercises.js';
import { done, history, isStretch, isCoreOnly, loadStep, STRENGTH_BLOCKS } from './engine.js';

const DAY = 86400000;
const round = (x) => Math.round(x * 4) / 4;
const at = (s) => new Date(s.date).getTime();
export const HOLD_DAYS = 14; // from here: no increase
export const BREAK_DAYS = 21; // from here: lighter, then step by step back
/** Part of the old weight for the first workout after a break of so many days. */
export const backPart = (days) => (days < BREAK_DAYS ? 1 : days < 28 ? 0.9 : days < 56 ? 0.8 : days < 112 ? 0.7 : days < 182 ? 0.6 : 0.5);
/** How much of the old weight comes back per good workout: slower after a very long break. */
const backStep = (days) => (days < 112 ? 0.1 : 0.05);

const topW = (x) => Math.max(...x.sets.map(s => +s.w || 0));
const atTop = (x) => { const w = topW(x); return x.sets.filter(s => (+s.w || 0) === w); };
const minReps = (x) => Math.min(...atTop(x).map(s => +s.r));
const avgReps = (x) => { const a = atTop(x); return a.reduce((n, s) => n + +s.r, 0) / a.length; };
const trained = (it, pm) => !isStretch(it) && it.sets.some(s => s.done && +s.r > 0) && (!pm || (it.block !== 'finisher' && (EX[it.exId]?.pm || []).some(m => pm.includes(m))));

/** Times (ms, oldest first) of the workouts that count: all lifting workouts, or only those that trained one of these muscles. */
const times = (state, pm = null) => done(state).filter(s => (pm || !isCoreOnly(s) || s.template === 'FOCUS') && s.items.some(it => trained(it, pm))).map(at);
/** Whole days since your last workout with weights (null = never). */
export function daysOff(state, now = Date.now()) {
  const l = times(state); return l.length ? Math.max(0, Math.floor((now - l[l.length - 1]) / DAY)) : null;
}

/**
 * The last long break before this exercise's muscles were trained again: { days, start, end } or null.
 * A break of everything counts from 3 weeks. If you kept training other muscles, only a gap that is much longer than usual
 * for this muscle counts (small muscles that come up once a month are not "a break").
 */
export function lastBreak(exId, state, now = Date.now()) {
  const all = [...times(state), now]; const own = [...times(state, EX[exId]?.pm || []), now];
  const gaps = own.slice(1).map((x, i) => (x - own[i]) / DAY);
  for (let i = gaps.length - 1; i >= Math.max(0, gaps.length - 12); i--) {
    const days = gaps[i]; if (days < BREAK_DAYS) continue;
    const [from, to] = [own[i], own[i + 1]];
    const whole = all.some((x, k) => k && all[k - 1] >= from && x <= to && x - all[k - 1] >= BREAK_DAYS * DAY);
    const before = gaps.slice(0, i).sort((a, b) => a - b); const usual = before.length ? before[before.length >> 1] : 7;
    if (whole || (days >= 28 && days >= 2.5 * Math.max(7, usual))) return { days: Math.floor(days), start: from, end: to };
  }
  return null;
}

/** Same weight in the last 3 workouts of this exercise and not one rep more: you are stuck. hs = history, newest first. */
export function isStuck(hs, hi) {
  if (hs.length < 3 || hs.slice(0, 3).some(x => ['light', 'back', 'ramp'].includes(x.plan))) return false;
  const [a, b, c] = hs; if (topW(a) !== topW(b) || topW(b) !== topW(c)) return false;
  return Math.max(avgReps(a), avgReps(b)) <= avgReps(c) && !(minReps(a) >= hi && atTop(a).length >= 2);
}

/** Lighter weight on the machine's own steps: at least one step down, never under one step. */
function lighter(ex, w, part) {
  const step = loadStep(ex, w); if (w <= step) return w;
  return round(Math.max(step, Math.min(w - step, Math.round(w * part / step) * step)));
}

/**
 * The target for today: { w, r, note, plan, cut? }. cut = sets fewer than planned.
 *  1. first   First time: find your weight.
 *  2. back    3 weeks or more off: lighter (90 → 50 %), the low end of the reps, one set less.
 *  3. ramp    The workouts after that: up to 10 % of the old weight back each time the reps were fine, until the old weight.
 *  4. hold    2–3 weeks off, or long ago on this exercise: same as last time, no increase.
 *  5. light   Stuck for 3 workouts: one lighter day.  again: then back to the old weight.
 *  6. up      Top of the range twice in a row, or 2+ reps over it once: a small step up.  confirm: top once, repeat it.
 *  7. rep     Same weight, one rep more.  lower: 3+ reps under the range, a small step down.
 */
export function strengthTarget(exId, reps, block, state, now = Date.now()) {
  const only = BODY_ONLY.has(exId); const own = only || BODYWEIGHT.has(exId); // only: no weight at all, so the reps may climb further
  const lo = reps[0], hi = reps[1] + (only ? 10 : 0); const ex = EX[exId];
  const hs = history(exId, state, { blocks: block === 'finisher' ? ['finisher'] : STRENGTH_BLOCKS });
  const h = hs[0];
  if (!h && own) return { w: '', r: only ? lo : Math.min(lo, 5), plan: 'first', note: 'First time: do as many clean reps as you can, stop when the form slips' };
  if (!h) return { w: '', r: hi, plan: 'first', note: block === 'finisher' ? 'Light weight, smooth reps' : `First time: pick a weight you could lift ~${hi + 3}×, stop at ${hi}` };
  const w = topW(h); const last = minReps(h); const step = loadStep(ex, w);
  const same = (r, plan, note) => ({ w: w || '', r, plan, note });
  const inRange = (r) => (own && !w ? Math.max(1, Math.min(hi, r)) : Math.min(hi, Math.max(lo, r))); // body weight: a few reps are fine too

  // ── after a break ──
  const br = lastBreak(exId, state, now);
  if (br) {
    const t = (x) => new Date(x.date).getTime();
    const since = hs.filter(x => t(x) >= br.end); const old = hs.filter(x => t(x) < br.end);
    if (!since.length) {
      const k = times(state, ex.pm).filter(x => x >= br.end).length; // these muscles already worked again on other exercises
      const part = backPart(br.days) + k * backStep(br.days);
      if (part < 0.99) {
        const cut = k ? {} : { cut: 1 };
        if (!w) return { w: '', r: Math.max(1, Math.round(last * part)), plan: 'back', ...cut, note: `Back after ${br.days} days off: fewer reps, keep them easy` };
        const nw = lighter(ex, w, part);
        return { w: nw, r: lo, plan: 'back', ...cut, note: nw < w ? `Back after ${br.days} days off: ${w} → ${nw} kg, easy reps` : `Back after ${br.days} days off: fewer reps, keep them easy` };
      }
      return same(inRange(last), 'hold', 'A while since this exercise: start where you left off');
    }
    if (old.length && since.length <= 12) {
      const goal = Math.max(...old.slice(0, 3).map(topW)); const twice = since.length > 1 && last < lo && minReps(since[1]) < lo;
      if (w && w < goal && !twice) {
        if (last < lo) return same(lo, 'ramp', 'Getting back: this weight once more, then up');
        const nw = round(Math.min(goal, Math.max(w + step, Math.round((w + goal * backStep(br.days)) / step) * step)));
        return { w: nw, r: Math.min(hi, Math.max(lo, Math.round((lo + hi) / 2) - 1)), plan: 'ramp', note: nw < goal ? `Getting back: +${round(nw - w)} kg. Your old weight was ${goal} kg` : `Getting back: ${goal} kg, your old weight` };
      }
    }
  }
  const off = daysOff(state, now);
  if (off >= HOLD_DAYS) return same(inRange(last), 'hold', `${off} days since your last workout: same as last time, no increase`);
  const ago = (now - new Date(h.date)) / DAY; const gap = hs[1] ? (new Date(h.date) - new Date(hs[1].date)) / DAY : 0;
  if (ago >= 42 && gap < 42) return same(inRange(last), 'hold', 'A while since this exercise: start where you left off');

  // ── stuck ──
  if (h.plan === 'light' && hs[1] && w <= topW(hs[1])) {
    const pw = topW(hs[1]); const r = inRange(minReps(hs[1]) + 1);
    return { w: pw || '', r, plan: 'again', note: 'Rested: now one rep more than before' };
  }
  if (isStuck(hs, hi)) {
    const big = !w || step > w * 0.15; // the next lighter weight is too far away: fewer sets and reps instead
    return big ? { w: w || '', r: own && !w ? Math.max(1, last - 2) : Math.max(1, Math.min(lo, last)), plan: 'light', cut: 1, note: 'Stuck 3 times: one easier day, then you go on' }
      : { w: lighter(ex, w, 0.9), r: hi, plan: 'light', note: 'Stuck 3 times: one easier day, then you go on' };
  }

  // ── normal progress ──
  const hitTop = (x, n = hi) => { const a = atTop(x); return a.length >= 2 && a.every(s => +s.r >= n); };
  if (hitTop(h) && only) return same(hi, 'rep', 'That is a lot of reps: now do them more slowly');
  if (hitTop(h)) {
    const up = (note) => ({ w: round(w + step), r: lo, plan: 'up', note });
    if (hs[1] && topW(hs[1]) === w && hitTop(hs[1])) return up(`↑ ${hi} reps two sessions in a row. Small step up: +${step} kg`);
    if (w && hitTop(h, hi + 2)) return up(`↑ Well over ${hi} reps last time. Small step up: +${step} kg`);
    return same(hi, 'confirm', 'Top of the range! Do it once more at this weight, then it goes up');
  }
  if (own && !w) return { w: '', r: Math.min(hi, last + 1), plan: 'rep', note: 'Your own body weight, beat last time by 1 rep' }; // also below the range: pull-ups start with a few reps
  if (last < lo - 2 && w > step) return { w: round(w - step), r: lo, plan: 'lower', note: 'Slightly lighter, own the reps' };
  return same(Math.min(hi, Math.max(lo, last + 1)), 'rep', last >= lo ? 'Same weight, beat last time by 1 rep' : 'Same weight, aim for the bottom of the range');
}

/** Core work after 3 weeks or more off: a share of the seconds / reps (1 = normal). */
export function corePart(state, now = Date.now()) {
  const l = done(state).filter(s => s.items.some(i => i.block === 'core' && i.sets.some(x => x.done))).map(at);
  return l.length ? backPart((now - l[l.length - 1]) / DAY) : 1;
}
