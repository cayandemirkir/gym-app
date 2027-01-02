// Program engine: picks today's workout, rotates exercises, calculates targets, runs the core ladder.
import { EX, EXERCISES, BODYWEIGHT, EACH_SIDE } from './data/exercises.js';
import { PLANS, fitsPlace } from './data/extras.js';
import { AREAS, loadOf } from './data/joints.js';
import { TEMPLATES, ROTATION, DAY_PLANS, STRENGTH, FINISHER, WARMUP_MACHINES, CORE_SKILLS, CORE_ORDER, CORE_EXTRAS, CORE_TEMPLATE, FOCUS_AREAS, FOCUS_SET, FOCUS_TEMPLATE, STRETCHES, STRETCH_PLAN, STRETCH_WARM, STRETCH_WARM_HOLD } from './data/program.js';
import { strengthTarget, corePart } from './target.js';
import { bodyPlan, addSets, WARM_MIN, CARDIO_MIN } from './bodyplan.js';
export { strengthTarget };

export const todayISO = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10);
export const MAIN_BLOCK = 4;
// Dates are stored as UTC ISO strings (unchanged, so old data keeps working) and shown in local time.
const pad = (n) => String(n).padStart(2, '0');
export const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Checks a backup file before anything on the phone is touched. Returns it with safe defaults, or throws. */
export function validateBackup(data) {
  if (!data || data.app !== 'gymapp') throw new Error('Not a gym backup file');
  if (!Array.isArray(data.sessions)) throw new Error('Backup has no sessions list');
  for (const s of data.sessions) {
    if (!s || typeof s.id !== 'string' || typeof s.date !== 'string' || !Array.isArray(s.items)) throw new Error('Backup has a broken session');
  }
  if (data.settings != null && typeof data.settings !== 'object') throw new Error('Backup settings are broken');
  if (data.core != null && typeof data.core !== 'object') throw new Error('Backup core data is broken');
  if (data.activities != null && !Array.isArray(data.activities)) throw new Error('Backup activities are broken');
  return { ...data, settings: data.settings || {}, core: data.core || {}, notes: data.notes || {} };
}

// Settings added in later versions get their defaults here, so older saved settings keep working unchanged.
export const DEFAULT_REST = () => ({ main: 120, acc: 90, core: 60, between: 120 });
export const DEFAULT_SETTINGS = () => ({
  startDate: todayISO(), excluded: [], pinned: {}, nextOverride: null, lastBackup: null, theme: 'sand', font: 'sf', profile: DEFAULT_PROFILE(),
  lang: 'en', rest: DEFAULT_REST(), pattern: ROTATION.slice(), patternPos: null, keepAwake: true, endSound: 'beeps', restSound: true, focus: 'core', duration: 45,
});

// ───────── workout pattern ─────────
// The order of workouts, e.g. A-B-C or A-C-A-C-B (fewer leg days). patternPos = the place of the NEXT workout.
// When patternPos isn't saved yet (older versions), it is worked out from your last workout, exactly like before.
export const PATTERN_PRESETS = [['A', 'B', 'C'], ['A', 'C', 'B'], ['A', 'C', 'A', 'C', 'B'], ['A', 'B', 'A', 'C'], ['A', 'C', 'A', 'C', 'B', 'A', 'C', 'A', 'C', 'B']];
/**
 * This week's workouts against your goal (days a week), and the streak: weeks in a row that reached the goal.
 * The week runs Monday to Sunday (local time). This week counts once it reaches the goal; until then the streak
 * is the weeks before, so it never drops in the middle of a week. A plan with only stretches or yoga is not a workout here.
 */
export function weekGoal(state, now = new Date()) {
  const goal = daysOf(state);
  const monday = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };
  const per = new Map();
  for (const s of done(state)) { if (PLANS[s.template]?.cat === 'stretch') continue; const k = monday(new Date(s.date)); per.set(k, (per.get(k) || 0) + 1); }
  const thisWeek = monday(now); const doneNow = per.get(thisWeek) || 0;
  let streak = doneNow >= goal ? 1 : 0;
  for (let w = new Date(thisWeek); ; ) { w.setDate(w.getDate() - 7); const k = monday(w); if ((per.get(k) || 0) >= goal) streak++; else break; }
  return { done: doneNow, goal, streak };
}
/** New number of training days: the new plan goes on after your last workout (if it is in it, else from its start). History stays. */
export function setDays(state, n) {
  if (!DAY_PLANS[+n]) return;
  state.settings.days = +n; state.settings.patternPos = null; state.settings.nextOverride = null;
}
/** Training days a week (Settings). Not chosen → 3, the classic A/B/C. */
export const daysOf = (state) => (DAY_PLANS[+state.settings.days] ? +state.settings.days : 3);
export function patternOf(state) {
  if (daysOf(state) !== 3) return DAY_PLANS[daysOf(state)]; // your own pattern is for the 3-day A/B/C plan
  const p = state.settings.pattern;
  return Array.isArray(p) && p.length && p.every(k => ROTATION.includes(k)) ? p : ROTATION;
}
export function patternPos(state) {
  const p = patternOf(state);
  const pos = state.settings.patternPos;
  if (Number.isInteger(pos) && pos >= 0) return pos % p.length;
  const d = strengthDone(state);
  if (!d.length) return 0;
  const i = p.indexOf(d[d.length - 1].template);
  return i < 0 ? 0 : (i + 1) % p.length;
}
/** After a finished A/B/C workout: step to the place after it (the next match from where you were, so picking another workout keeps the order). */
export function advancePattern(tplKey, state) {
  const p = patternOf(state); const pos = patternPos(state);
  for (let k = 0; k < p.length; k++) {
    const i = (pos + k) % p.length;
    if (p[i] === tplKey) { state.settings.patternPos = (i + 1) % p.length; return; }
  }
  state.settings.patternPos = pos;
}
/** New pattern: the workout that was coming up next stays next if it's in the new pattern. */
export function setPattern(pattern, state) {
  const nextT = nextTemplate({ ...state, settings: { ...state.settings, nextOverride: null } });
  state.settings.pattern = pattern.slice();
  const i = pattern.indexOf(nextT);
  state.settings.patternPos = i < 0 ? 0 : i;
}

/** Rest after a set: your settings for main lifts / other exercises / core; finisher stays short.
 *  After the LAST set of an exercise (moving to a different exercise) the "between exercises" rest is used. */
export function restFor(item, settings, between = false) {
  const r = { ...DEFAULT_REST(), ...(settings?.rest || {}) };
  if (item.block === 'cardio') return item.rest || 20;
  if (isStretch(item)) return between ? 15 : 10; // just time to change position
  if (between && item.block !== 'finisher') return +r.between || 120;
  if (item.block === 'core') return +r.core || 60;
  if (item.block === 'finisher') return item.rest || 40;
  return slotFor(item)?.role === 'main' ? +r.main || 120 : +r.acc || 90;
}
export const DEFAULT_CORE = () => ({
  levels: Object.fromEntries(CORE_ORDER.map(k => [k, 1])),
  wins: Object.fromEntries(CORE_ORDER.map(k => [k, 0])),
  pointer: 0, coreSessions: 0, streak: 0, best: 0, badges: [],
});

/** Saved core progress merged over the defaults, so skills added in a later version start at level 1. Nothing is dropped. */
export function mergeCore(saved = {}) {
  const def = DEFAULT_CORE();
  return { ...def, ...saved, levels: { ...def.levels, ...(saved.levels || {}) }, wins: { ...def.wins, ...(saved.wins || {}) }, badges: saved.badges || def.badges };
}

export const done = (state) => state.sessions.filter(s => s.status === 'done').sort((a, b) => a.date.localeCompare(b.date));
/** Finished A/B/C workouts only (core-only workouts don't move the rotation, phase or session number). */
export const strengthDone = (state) => done(state).filter(s => STRENGTH.includes(s.template));
/** Blocks that count for the weights of an exercise (the light finisher has its own). */
export const STRENGTH_BLOCKS = ['main', 'extra'];
/** Sessions logged from the Core / focus tab on their own (not an A/B/C workout). */
export const isCoreOnly = (sess) => sess.template === CORE_TEMPLATE || sess.template === FOCUS_TEMPLATE;
/** An extra plan (js/data/extras.js): never part of the rotation, the training number or the phase. */
export const isExtra = (sess) => !!PLANS[sess.template];
/** No warm-up machine in this one: core-only workouts and extra plans at home. */
export const noWarm = (sess) => isCoreOnly(sess) || !!sess.noWarm;
export const active = (state) => state.sessions.find(s => s.status === 'active');

export function phaseFor(count) { return count < 15 ? 1 : count < 30 ? 2 : 3; }

export function nextTemplate(state) {
  if (state.settings.nextOverride) return state.settings.nextOverride;
  return patternOf(state)[patternPos(state)];
}

// ───────── injuries & sensitive areas ─────────
// settings.injuries = [{ area, kind: 'perm' | 'temp', strict, at }]: strict = avoid any load on it, else only high load.
// at = strength workouts done when it was added (a temporary one is asked about again 10 workouts later).
export const injuriesOf = (state) => (Array.isArray(state.settings.injuries) ? state.settings.injuries.filter(x => AREAS.some(a => a.id === x.area)) : []);
/** The injured / sensitive areas this exercise loads too much (empty = fine). */
export function hurts(exId, state) {
  return injuriesOf(state).filter(x => loadOf(exId, x.area) >= (x.strict ? 1 : 2)).map(x => x.area);
}
/** Areas it loads a little that you marked (shown as "careful"). */
export function careful(exId, state) {
  return injuriesOf(state).filter(x => !x.strict && loadOf(exId, x.area) === 1).map(x => x.area);
}
/** Not suggested: marked "not in my gym" or too hard on an injured area. */
export const isOut = (id, state) => state.settings.excluded.includes(id) || hurts(id, state).length > 0;
export const INJURY_CHECK = 10;
/** Temporary injuries due for the "is it better?" question. */
export const injuriesToCheck = (state) => injuriesOf(state).filter(x => x.kind === 'temp' && strengthDone(state).length - (+x.at || 0) >= INJURY_CHECK);

// Options you can do: not excluded and safe. All excluded (but safe) → the safe ones anyway; nothing safe → none.
const available = (ids, state) => {
  const ok = ids.filter(id => !isOut(id, state));
  if (ok.length) return ok;
  return ids.filter(id => !hurts(id, state).length);
};

export function pickExercise(slot, state, occurrence) {
  let opts = available(slot.options, state);
  if (!opts.length) opts = available(slot.alts || [], state); // every option is hard on an injured area: try the swap-only ones
  if (!opts.length) return null; // nothing safe: the slot is left out
  const pin = state.settings.pinned[slot.id];
  if (pin && opts.includes(pin)) return pin;
  if (slot.role === 'main') {
    // Main lifts change after this workout has been done MAIN_BLOCK times (≈4 weeks at 3 sessions a week).
    // Counting sessions instead of calendar days means a break doesn't rotate a lift you never trained.
    const block = Math.floor(occurrence / MAIN_BLOCK);
    return opts[block % opts.length];
  }
  return opts[occurrence % opts.length];
}

// ───────── history & targets ─────────
export const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 15) / 30) : 0);

/** Sessions where this exercise was logged, newest first: [{date, sessionId, block, sets:[{w,r}], plan}] (plan: see strengthTarget, optional) */
export function history(exId, state, { blocks = null, excludeId = null } = {}) {
  const out = [];
  for (const s of done(state).slice().reverse()) {
    if (s.id === excludeId) continue;
    for (const it of s.items) {
      if (it.exId !== exId) continue;
      if (blocks && !blocks.includes(it.block)) continue;
      const sets = it.sets.filter(x => x.done && (x.r > 0));
      if (sets.length) out.push({ date: s.date, sessionId: s.id, block: it.block, sets, plan: it.target?.plan });
    }
  }
  return out;
}

export function bestE1rm(exId, state, excludeId) {
  let best = 0;
  for (const h of history(exId, state, { blocks: ['main', 'finisher'], excludeId })) for (const st of h.sets) best = Math.max(best, e1rm(+st.w, +st.r));
  return best;
}

/** Is this finished set better (estimated 1-rep max) than every set before it, in earlier workouts and today? Same rule as the Wins at the end. */
export function isRecord(sess, item, i, state) {
  const st = item.sets[i];
  if (!st?.done || item.block === 'core' || item.unit !== 'reps') return false;
  const best = bestE1rm(item.exId, state, sess.id); const now = e1rm(+st.w, +st.r);
  return best > 0 && now > best && !item.sets.some((x, k) => k < i && x.done && e1rm(+x.w, +x.r) >= now);
}

// Today's weight and reps (progress, breaks, getting stuck): see js/target.js.
/** Smallest sensible load jump: machines (5 kg steps in the library) go up 2.5 kg until 100 kg. */
export function loadStep(ex, w) {
  const inc = ex?.inc || 2.5;
  return inc >= 5 && w < 100 ? 2.5 : inc;
}

const lastWeight = (exId, state) => {
  const h = history(exId, state)[0];
  return h ? Math.max(...h.sets.map(s => +s.w || 0)) || '' : '';
};

// ───────── core ladder ─────────
export function coreLevelDef(skill, level) {
  const lv = CORE_SKILLS[skill].levels;
  return lv[Math.min(Math.max(level, 1), lv.length) - 1];
}

export function coreItem(skill, state, easy = false) {
  const lvl = state.core.levels[skill] || 1;
  const useLvl = easy ? Math.max(1, lvl - 1) : lvl;
  const def = coreLevelDef(skill, useLvl);
  const w = EX[def.ex].inc ? lastWeight(def.ex, state) : '';
  return {
    uid: uid(), block: 'core', slotId: 'core_' + skill, exId: def.ex, coreSkill: skill, coreLevel: useLvl, easy,
    unit: def.unit, side: !!def.side, rest: 60,
    target: { r: def.target, note: `${CORE_SKILLS[skill].name} · Level ${useLvl}${easy ? ' (easy day)' : ''}` },
    sets: Array.from({ length: def.sets }, () => ({ w, r: def.target, done: false })),
  };
}

// ───────── build a session ─────────
export const focusOf = (state) => (FOCUS_AREAS[state.settings.focus] ? state.settings.focus : 'core');
export const durationOf = (state) => ([30, 45, 60].includes(+state.settings.duration) ? +state.settings.duration : 45);
/** Exercises of a focus area that are available in your gym. */
export const focusList = (key, state) => available(FOCUS_AREAS[key]?.ex || [], state);

/** One exercise of a non-core focus area (biceps, triceps…), with normal weight/rep targets. */
export function focusItem(exId, key, state) {
  const it = strengthItem(exId, { id: `focus_${key}_${exId}`, ...FOCUS_SET }, 'extra', state);
  return { ...it, focus: key };
}

export function buildSession(tplKey, state) {
  const tpl = TEMPLATES[tplKey];
  const d = strengthDone(state);
  const occurrence = d.filter(s => s.template === tplKey).length;
  const phase = phaseFor(d.length);
  const focus = focusOf(state);
  const mins = durationOf(state);
  const fl = focus === 'core' ? [] : focusList(focus, state);
  let coreIdx = 0; let focusIdx = 0;
  // the extra part: a core ladder skill, or an exercise of your focus area
  const extra = () => {
    if (focus === 'core' || !fl.length) {
      // the next ladder skill whose exercise is fine for your injured areas; none → a safe extra core move
      for (let k = 0; k < CORE_ORDER.length; k++) {
        const it = afterBreak(coreItem(CORE_ORDER[(state.core.pointer + coreIdx++) % CORE_ORDER.length], state));
        if (!hurts(it.exId, state).length) return it;
      }
      const x = CORE_EXTRAS.find(e => !isOut(e.ex, state));
      return x ? { ...addedCoreItem(x.ex, state), added: false } : coreItem(CORE_ORDER[0], state);
    }
    const exId = fl[(occurrence * 2 + focusIdx++) % fl.length];
    return focusItem(exId, focus, state);
  };
  // back after 3 weeks or more: the same core level, but shorter. It doesn't count as a missed step on the ladder.
  const part = corePart(state);
  const afterBreak = (it) => { if (part === 1) return it; const r = Math.max(5, Math.round(it.target.r * part)); return { ...it, easy: true, target: { ...it.target, r, note: it.target.note + ' (easy day)' }, sets: it.sets.map(x => ({ ...x, r, w: +x.w ? Math.round(x.w * part * 4) / 4 : x.w })) }; };
  const rows = []; // { item, role }
  for (const slot of tpl.slots) {
    if (slot.phase > phase) continue;
    if (slot.role === 'core') { rows.push({ item: extra(), role: 'core' }); continue; }
    const ex = pickExercise(slot, state, occurrence); if (!ex) continue;
    rows.push({ item: strengthItem(ex, slot, 'main', state), role: slot.role });
  }
  if (mins === 30) {
    // 2 fewer: drop the last two exercises that aren't a main lift
    for (let k = 0; k < 2; k++) {
      let i = rows.length - 1; while (i >= 0 && rows[i].role === 'main') i--;
      if (i >= 0) rows.splice(i, 1);
    }
  } else if (mins === 60) {
    // 2 more: slots from a later phase first, then extra focus / core exercises
    let add = 2;
    for (const slot of tpl.slots) {
      if (!add) break;
      if (slot.phase <= phase || slot.role === 'core') continue;
      const ex = pickExercise(slot, state, occurrence); if (!ex) continue;
      rows.push({ item: strengthItem(ex, slot, 'main', state), role: slot.role }); add--;
    }
    while (add-- > 0) rows.push({ item: extra(), role: 'core' });
  }
  const items = rows.map(r => r.item);
  addSets(items, mins, state); // your measurements may ask for one more set here and there
  let circuit = tpl.finishers[occurrence % tpl.finishers.length];
  if (mins === 30) circuit = circuit.slice(0, 1);
  else if (mins === 60) { const other = tpl.finishers[(occurrence + 1) % tpl.finishers.length].find(x => !circuit.includes(x)); if (other) circuit = [...circuit, other]; }
  for (const exId of circuit) {
    if (isOut(exId, state)) continue;
    items.push(strengthItem(exId, { id: 'fin_' + exId, sets: FINISHER.rounds, reps: FINISHER.reps, rest: FINISHER.rest }, 'finisher', state));
  }
  if (state.settings.stretch !== false) { items.unshift(...warmStretches(items, mins, state)); items.push(...endStretches(items, mins, state)); }
  const cardio = bodyPlan(state).cardio; // … or for a longer warm-up
  const safe = available(WARMUP_MACHINES, state); const machines = safe.length ? safe : WARMUP_MACHINES;
  return {
    ...newSession(tplKey, d.length + 1, state),
    warmup: { exId: machines[0], minutes: cardio ? CARDIO_MIN : WARM_MIN, done: false, ...(cardio ? { mode: 'timed', plan: CARDIO_MIN } : {}) },
    items, plannedMin: mins,
  };
}

/** An empty workout that starts now. */
export const newSession = (template, number, state) => ({ id: uid() + Date.now().toString(36), date: todayISO(), status: 'active', template, number, phase: phaseFor(strengthDone(state).length), startedAt: Date.now(), notes: '', items: [] });

// ───────── stretches ─────────
// Blocks: 'mobility' (right after the warm-up machine) and 'stretch' (the end, or added by you at any moment).
// They run by time and stay out of records, set and weight totals, weekly muscle sets and weight targets.
// 'cardio' (moves on the spot and intervals in the extra plans) runs by time in the same way.
export const isStretch = (it) => it.block === 'mobility' || it.block === 'stretch' || it.block === 'cardio';
/** One stretch. With a left and a right side each side is its own set. */
export function stretchItem(exId, block = 'stretch', sec = null) {
  const d = STRETCHES[exId] || { sec: 30 }; const r = sec || d.sec; const one = (side) => ({ w: '', r, done: false, ...(side ? { side } : {}) });
  return {
    uid: uid(), block, slotId: 'stretch_' + exId, exId, unit: 'sec', side: !!d.side, rest: 10,
    target: { r, note: d.kind === 'move' ? 'Slow and smooth, no force' : 'Gentle pull, never pain. Keep breathing' },
    sets: d.side ? [one('L'), one('R')] : [one()],
  };
}
/** How much each muscle is trained in these exercises (sets; a helping muscle counts half, a finisher a quarter). */
function muscleLoad(items) {
  const m = {};
  for (const it of items) { if (isStretch(it)) continue; const n = it.sets.length * (it.block === 'finisher' ? 0.25 : 1); for (const x of EX[it.exId]?.pm || []) m[x] = (m[x] || 0) + n; for (const x of EX[it.exId]?.sm || []) m[x] = (m[x] || 0) + n / 2; }
  return m;
}
const avg = (ids, load) => (ids.length ? ids.reduce((n, x) => n + (load[x] || 0), 0) / ids.length : 0);
const fits = (exId, load) => avg(EX[exId].pm, load) + avg(EX[exId].sm, load) / 2;
const autoOk = (id, state) => STRETCHES[id].auto !== false && !isOut(id, state);
/**
 * Where you are in the round of these stretches. Every one comes once before any comes again, over all your workouts.
 * turn[id]: 0 = not yet in this round, 1 = planned but skipped (comes again after the others), 2 or more = had its turn.
 * The warm-up ('mobility') and the end ('stretch') each have their own round.
 * last: the stretches of your latest workout that had any, so two workouts in a row never plan the same one.
 */
export function stretchRound(pool, block, state) {
  let turn = {}, last = [];
  for (const s of done(state)) {
    const its = s.items.filter(i => isStretch(i) && STRETCHES[i.exId]); if (its.length) last = its.map(i => i.exId);
    for (const it of its) {
      if (it.block !== block || !pool.includes(it.exId)) continue;
      turn[it.exId] = (turn[it.exId] || 0) + (it.sets.some(x => x.done) ? 2 : 1);
      if (pool.every(id => turn[id] >= 2)) turn = {}; // the round is complete: a new one starts
    }
  }
  return { turn, last };
}
/** Sorts by the first number that differs, smallest first. */
const byKeys = (keys) => (a, b) => { const x = keys(a), y = keys(b); const i = x.findIndex((v, k) => v !== y[k]); return i < 0 ? 0 : x[i] - y[i]; };
/** Moves after the warm-up machine: the first fits the day, the others are the next ones in the round. */
function warmStretches(items, mins, state) {
  const g = (name) => items.filter(i => i.block === 'main' && (EX[i.exId].group === 'Legs') === (name === 'legs')).length;
  const legs = g('legs'), upper = g('upper'); const day = STRETCH_WARM[upper > legs * 2 ? 'upper' : legs > upper * 2 ? 'legs' : 'both'];
  const left = [...new Set([...day, ...Object.values(STRETCH_WARM).flat()])].filter(id => autoOk(id, state));
  const { turn, last } = stretchRound([...left], 'mobility', state); const out = [];
  while (left.length && out.length < STRETCH_PLAN[mins].warm) {
    const fit = (id) => +!day.includes(id);
    left.sort(byKeys(id => [out.length ? 0 : fit(id), +last.includes(id), Math.min(2, turn[id] || 0), fit(id)])); out.push(left.shift());
  }
  return out.map(id => stretchItem(id, 'mobility', STRETCHES[id].kind === 'hold' ? STRETCH_WARM_HOLD : null));
}
/** Held stretches at the end: the next ones in the round. Other muscles than last time first, then the ones you trained most today. */
export function endStretches(items, mins, state) {
  const load = muscleLoad(items); const pool = Object.keys(STRETCHES).filter(id => STRETCHES[id].kind === 'hold' && autoOk(id, state));
  const { turn, last } = stretchRound(pool, 'stretch', state); const out = [];
  const left = pool.filter(id => !items.some(i => i.exId === id)); const before = last.filter(id => pool.includes(id));
  const same = (id, list) => +list.some(x => EX[x].pm.some(m => EX[id].pm.includes(m)));
  while (left.length && out.length < STRETCH_PLAN[mins].end) {
    left.sort(byKeys(id => [+last.includes(id), Math.min(2, turn[id] || 0), same(id, out), same(id, before), -fits(id, load)])); out.push(left.shift());
  }
  return out.map(id => stretchItem(id));
}
/** Stretches you can choose from: best match for one exercise first (when given), without the ones that are hard on an injury. */
export function stretchList(state, exId = null) {
  const ids = Object.keys(STRETCHES).filter(id => !isOut(id, state)); const m = [...(EX[exId]?.pm || []), ...(EX[exId]?.sm || [])];
  const near = exId && !STRETCHES[exId] ? ids.filter(id => STRETCHES[id].kind === 'hold' && EX[id].pm.some(x => EX[exId].pm.includes(x))) : [];
  const more = near.length || !m.length ? near : ids.filter(id => STRETCHES[id].kind === 'hold' && EX[id].pm.some(x => m.includes(x)));
  return { near: more.slice(0, 3), hold: ids.filter(id => STRETCHES[id].kind === 'hold'), move: ids.filter(id => STRETCHES[id].kind === 'move') };
}
/** Puts a stretch in the workout right now: before the exercise you are on when it still has open sets (you carry on with it afterwards), else behind it. */
export function addStretch(sess, exId, curUid) {
  const it = { ...stretchItem(exId), added: true }; const at = sess.items.findIndex(i => i.uid === curUid); const cur = sess.items[at];
  let i = at < 0 ? 0 : cur.sets.some(x => !x.done) ? at : at + 1;
  if (cur?.ss) { const two = sess.items.map((x, k) => (x.ss === cur.ss ? k : -1)).filter(k => k >= 0); i = two.some(k => sess.items[k].sets.some(x => !x.done)) ? two[0] : two[two.length - 1] + 1; } // never between a superset
  sess.items.splice(i, 0, it); return it;
}

/** Core-only workout: every ladder skill at your current level. */
export function buildCoreSession(state) {
  const n = done(state).filter(isCoreOnly).length;
  return {
    id: uid() + Date.now().toString(36), date: todayISO(), status: 'active', template: CORE_TEMPLATE, number: n + 1, phase: phaseFor(strengthDone(state).length),
    warmup: { exId: 'treadmill', minutes: 0, done: true },
    items: CORE_ORDER.map(k => coreItem(k, state)), startedAt: Date.now(), notes: '',
  };
}

/** A core exercise you add yourself. A ladder skill keeps its level rules; any other move is just logged. */
export function addedCoreItem(key, state) {
  if (CORE_SKILLS[key]) return { ...coreItem(key, state), added: true };
  const def = CORE_EXTRAS.find(x => x.ex === key) || CORE_ORDER.flatMap(k => CORE_SKILLS[k].levels).find(x => x.ex === key) || { ex: key, sets: 3, target: EX[key]?.unit === 'sec' ? 30 : 10, unit: EX[key]?.unit === 'sec' ? 'sec' : 'reps' };
  const w = EX[def.ex].inc ? lastWeight(def.ex, state) : '';
  return {
    uid: uid(), block: 'core', slotId: 'core_extra_' + def.ex, exId: def.ex, added: true,
    unit: def.unit, side: !!def.side, rest: 60,
    target: { r: def.target, note: 'Extra core move: log what you do' },
    sets: Array.from({ length: def.sets }, () => ({ w, r: def.target, done: false })),
  };
}

// ───────── main exercises you add yourself ─────────
export const ADDED_MAIN = { sets: 3, reps: [8, 12], rest: 120 };
const LIFT_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms'];
/** Exercises that fit the workout you're doing: the options of its strength slots. */
export function mainSuggestions(sess, state) {
  const tpl = TEMPLATES[sess.template];
  if (!tpl || !STRENGTH.includes(sess.template)) return [];
  const ids = tpl.slots.filter(s => s.options).flatMap(s => s.options);
  return [...new Set(ids)].filter(id => EX[id] && !isOut(id, state));
}
/** Library exercises of one muscle group (Chest, Back, Legs, Shoulders, Arms). */
export function mainByGroup(group, state) {
  if (!LIFT_GROUPS.includes(group)) return [];
  const place = active(state)?.place; // an extra plan at home: only what you have there
  return EXERCISES.filter(e => e.group === group && e.unit !== 'sec' && fitsPlace(e, place) && !isOut(e.id, state)).map(e => e.id);
}
/** A main exercise you add during a workout. Weight and reps come from your history, like any main lift. */
export function addedMainItem(exId, state) {
  return { ...strengthItem(exId, { id: 'main_extra_' + exId, ...ADDED_MAIN }, 'main', state), added: true };
}

export function strengthItem(exId, slot, block, state) {
  const t = strengthTarget(exId, slot.reps, block, state);
  return {
    uid: uid(), block, slotId: slot.id, exId, unit: 'reps', rest: slot.rest || 90, reps: slot.reps, ...(EACH_SIDE.has(exId) ? { side: true } : {}),
    target: t, sets: Array.from({ length: Math.max(Math.min(2, slot.sets), slot.sets - (t.cut || 0)) }, () => ({ w: t.w, r: t.r, done: false })),
  };
}

// ───────── swap options ─────────
export function slotFor(item) {
  for (const k of STRENGTH) for (const s of TEMPLATES[k].slots) if (s.id === item.slotId) return s;
  return null;
}

export function alternatives(item, state) {
  let ids = [];
  if (item.block === 'cardio') {
    ids = EX[item.exId].unit === 'min' ? WARMUP_MACHINES.slice() : EXERCISES.filter(e => e.group === 'Cardio' && e.unit === 'sec').map(e => e.id);
  } else if (isStretch(item)) {
    const same = Object.keys(STRETCHES).filter(id => STRETCHES[id].kind === STRETCHES[item.exId]?.kind); const near = (id) => +EX[id].pm.some(m => EX[item.exId].pm.includes(m));
    ids = [...same.sort((a, b) => near(b) - near(a)), ...Object.keys(STRETCHES)];
  } else if (item.block === 'core') {
    if (CORE_SKILLS[item.coreSkill]) {
      const lvl = state.core.levels[item.coreSkill] || 1;
      CORE_SKILLS[item.coreSkill].levels.slice(0, lvl).forEach(l => ids.push(l.ex));
    }
    CORE_ORDER.forEach(k => ids.push(CORE_SKILLS[k].levels[0].ex));
    CORE_EXTRAS.forEach(x => ids.push(x.ex));
  } else if (item.block === 'extra' && FOCUS_AREAS[item.focus]) {
    ids = FOCUS_AREAS[item.focus].ex.slice();
  } else {
    const slot = slotFor(item);
    if (slot) ids = [...slot.options, ...(slot.alts || [])]; // alts: extra swap choices that are never picked automatically
    else for (const k of STRENGTH) for (const s of TEMPLATES[k].slots) if (s.options && s.options.includes(item.exId)) ids.push(...s.options);
    if (!ids.length && EX[item.exId]) ids = mainByGroup(EX[item.exId].group, state); // an added lift outside every slot
  }
  return [...new Set(ids)].filter(id => id !== item.exId && !hurts(id, state).length);
}

/**
 * The short list behind Swap: at most `max` moves that are not in this workout yet and are in your gym.
 * First the choices of the slot, then library moves for the same main muscle.
 */
export function swapChoices(item, sess, state, max = 4) {
  const have = new Set(sess.items.map(i => i.exId)); const pm = EX[item.exId].pm;
  const same = (id) => +EX[id].pm.some(m => pm.includes(m)); const away = sess.place && sess.place !== 'gym'; // at home: only what you have there
  let ids = alternatives(item, state);
  if (item.block === 'core') ids = ids.sort((a, b) => same(b) - same(a));
  else if (!isStretch(item)) ids = [...ids, ...mainByGroup(EX[item.exId].group, state).filter(same)];
  return [...new Set(ids)].filter(id => id !== item.exId && !have.has(id) && (away ? fitsPlace(EX[id], sess.place) && !hurts(id, state).length : !isOut(id, state))).slice(0, max);
}

export function swapItem(item, newExId, state) {
  if (item.block === 'cardio') return { ...item, exId: newExId, sets: item.sets.map(x => ({ ...x, done: false })) };
  if (isStretch(item)) return { ...stretchItem(newExId, item.block, item.block === 'mobility' && STRETCHES[newExId]?.kind === 'hold' ? STRETCH_WARM_HOLD : null), uid: item.uid, ...(item.added ? { added: true } : {}) };
  if (item.block === 'core') {
    const ex = EX[newExId];
    const unit = ex.unit === 'sec' ? 'sec' : 'reps';
    const target = unit === item.unit ? item.target.r : unit === 'sec' ? 20 : 10;
    return { ...item, exId: newExId, unit, target: { ...item.target, r: target }, sets: item.sets.map(s => ({ ...s, r: target, done: false })) };
  }
  const reps = item.reps || [8, 12];
  const fresh = strengthItem(newExId, { id: item.slotId, sets: item.sets.length + (item.target?.cut || 0), reps, rest: item.rest }, item.block, state);
  return { ...fresh, uid: item.uid, ...(item.focus ? { focus: item.focus } : {}), ...(item.added ? { added: true } : {}), ...(item.ss ? { ss: item.ss } : {}) };
}

// ───────── light warm-up sets & supersets ─────────
/** Two light sets before the first main lift: 6 reps at 40 % and at 80 % of today's weight (Ribeiro et al. 2020).
 *  They live in item.warm, apart from the real sets, so records, targets and totals don't see them. */
export function warmSets(item) {
  const w = +item.target?.w || 0; if (item.unit !== 'reps' || w < 10) return [];
  const step = EX[item.exId]?.inc || 2.5; const out = [];
  for (const p of [0.4, 0.8]) {
    const x = Math.round(w * p / step) * step;
    if (x > 0 && x < w && !out.some(o => o.w === x)) out.push({ w: x, r: 6, done: false });
  }
  return out;
}
const OPPOSITE = [['chest', 'lats'], ['chest', 'upper_back'], ['front_delt', 'lats'], ['side_delt', 'lats'], ['front_delt', 'rear_delt'], ['biceps', 'triceps'], ['quads', 'hamstrings'], ['abs', 'lower_back']];
/** How well two exercises go together: 2 = opposite muscles (best), 1 = different muscles, 0 = share a main muscle. */
export function pairScore(a, b) {
  const x = EX[a].pm, y = EX[b].pm;
  if (x.some(m => y.includes(m))) return 0;
  return OPPOSITE.some(([p, q]) => (x.includes(p) && y.includes(q)) || (x.includes(q) && y.includes(p))) ? 2 : 1;
}
export const mateOf = (sess, item) => (item.ss ? sess.items.find(i => i.ss === item.ss && i !== item) : null) || null;
/** Links two exercises; the second moves right behind the first. */
export function pairItems(sess, a, b) {
  a.ss = b.ss = a.uid;
  sess.items.splice(sess.items.indexOf(b), 1); sess.items.splice(sess.items.indexOf(a) + 1, 0, b);
}
/** After a finished set in a superset: { go, rest }. The partner comes straight away; rest comes after both did the round. null = no open pair. */
export function supersetNext(sess, item) {
  const mate = mateOf(sess, item); const open = (i) => i.sets.some(x => !x.done); const n = (i) => i.sets.filter(x => x.done).length;
  if (!mate || (!open(mate) && !open(item))) return null;
  if (open(mate) && n(mate) < n(item)) return { go: mate, rest: false };
  const two = [item, mate].sort((a, b) => n(a) - n(b) || sess.items.indexOf(a) - sess.items.indexOf(b));
  return { go: two.find(open), rest: true };
}

// ───────── finishing ─────────
export function finishSession(sess, state) {
  const events = sessionEvents(sess, state);
  if (STRENGTH.includes(sess.template)) advancePattern(sess.template, state);
  sess.status = 'done';
  sess.endedAt = Date.now();
  sess.durationMin = Math.round((sess.endedAt - sess.startedAt) / 60000);
  return events;
}
/** Records, core levels and badges of this workout. Moves the core ladder on, so run it once per workout (or put state.core back first, see redoEvents). */
function sessionEvents(sess, state) {
  const events = [];
  // PRs
  for (const it of sess.items) {
    if (it.block === 'core' || isStretch(it)) continue;
    const best = bestE1rm(it.exId, state, sess.id);
    const now = Math.max(0, ...it.sets.filter(s => s.done).map(s => e1rm(+s.w, +s.r)));
    if (best > 0 && now > best) events.push({ type: 'pr', text: `New record on ${EX[it.exId].name}` });
  }
  // Core ladder
  const coreItems = sess.items.filter(i => i.block === 'core');
  if (coreItems.length) {
    events.push(...ladderUpdate(coreItems, state));
    // Only the core slots of a B/C workout move the pointer; core-only workouts and added moves don't.
    if (STRENGTH.includes(sess.template)) state.core.pointer = (state.core.pointer + coreItems.filter(i => !i.added).length) % CORE_ORDER.length;
    events.push(...countCoreSession(coreItems.some(it => it.sets.some(x => x.done)), state));
  }
  return events;
}
/** After a correction on the Finish screen: core = the core progress from before this workout was finished. */
export function redoEvents(sess, state, core) {
  state.core = structuredClone(core);
  return sessionEvents(sess, state);
}
/**
 * A finished workout with corrected sets, as a new object (the old one stays as it is until it is saved).
 * draft: one list of sets per exercise, in the same order. Only weight, reps and done come from it; every other field stays.
 * A set without reps can't be done. A set you added but did not tick is left out.
 */
export function withSets(sess, draft) {
  const out = structuredClone(sess); const pos = (v) => (v === '' || v == null || !(+v >= 0) ? '' : +v);
  out.items.forEach((it, k) => {
    if (!draft[k]) return;
    it.sets = draft[k].map((d, i) => ({ ...(it.sets[i] || {}), w: pos(d.w), r: pos(d.r), done: !!d.done && +d.r > 0 })).filter((x, i) => x.done || i < it.sets.length);
  });
  return out;
}

/** Ladder rules for finished core items: 2 full hits in a row → next level. Never moves down. */
function ladderUpdate(items, state) {
  const events = []; const core = state.core;
  for (const it of items) {
    if (!CORE_SKILLS[it.coreSkill]) continue; // extra move: logged, no level change
    if (it.easy || it.exId !== coreLevelDef(it.coreSkill, it.coreLevel).ex) continue; // easy day / swapped: no level change
    const doneSets = it.sets.filter(s => s.done);
    const hit = doneSets.length === it.sets.length && doneSets.every(s => +s.r >= it.target.r);
    if (hit) {
      core.wins[it.coreSkill] = (core.wins[it.coreSkill] || 0) + 1;
      const max = CORE_SKILLS[it.coreSkill].levels.length;
      if (core.wins[it.coreSkill] >= 2 && (core.levels[it.coreSkill] || 1) < max) {
        core.levels[it.coreSkill] = (core.levels[it.coreSkill] || 1) + 1;
        core.wins[it.coreSkill] = 0;
        events.push({ type: 'level', text: `${CORE_SKILLS[it.coreSkill].name} → Level ${core.levels[it.coreSkill]} unlocked` });
      }
    } else {
      core.wins[it.coreSkill] = 0;
    }
  }
  return events;
}

function countCoreSession(anyDone, state) {
  const events = []; const core = state.core;
  if (anyDone) {
    core.coreSessions++;
    core.streak++;
    core.best = Math.max(core.best, core.streak);
    for (const n of [1, 5, 10, 25, 50, 100]) {
      const id = 'core' + n;
      if (core.coreSessions >= n && !core.badges.includes(id)) { core.badges.push(id); events.push({ type: 'badge', text: `Badge: ${n} core session${n > 1 ? 's' : ''} done` }); }
    }
  } else core.streak = 0;
  return events;
}

/**
 * Logs one core exercise done from the Core tab.
 * - A workout in progress: the exercise is added to it (and counted when you finish that workout).
 * - Otherwise: added to today's finished workout, or saved as a new "Core" session for today.
 * Returns { session, where: 'active' | 'today' | 'new', events }.
 */
export function logCoreItem(item, state, startedAt = Date.now()) {
  const it = { ...item, added: true };
  const a = active(state);
  if (a) { a.items.push(it); return { session: a, where: 'active', events: [] }; }
  const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
  const today = localDay();
  const todays = done(state).filter(s => localDay(new Date(s.date)) === today);
  let sess = todays[todays.length - 1];
  const isCore = it.block === 'core'; // focus-area exercises (biceps…) don't count for the core streak
  const events = isCore ? ladderUpdate([it], state) : [];
  const anyDone = it.sets.some(x => x.done);
  if (sess) {
    const hadCore = sess.items.some(i => i.block === 'core' && i.sets.some(x => x.done));
    sess.items.push(it);
    sess.coreMin = (sess.coreMin || 0) + mins; // extra time, counted for calories; the workout's own duration stays as it was
    if (isCore && !hadCore && anyDone) events.push(...countCoreSession(true, state));
    return { session: sess, where: 'today', events };
  }
  const tpl = isCore ? CORE_TEMPLATE : FOCUS_TEMPLATE;
  sess = {
    id: uid() + Date.now().toString(36), date: new Date(startedAt).toISOString(), status: 'done', template: tpl,
    number: done(state).filter(s => s.template === tpl).length + 1, phase: phaseFor(strengthDone(state).length),
    warmup: { exId: 'treadmill', minutes: 0, done: true }, items: [it], startedAt, endedAt: Date.now(), durationMin: mins, notes: '',
  };
  state.sessions.push(sess);
  if (isCore && anyDone) events.push(...countCoreSession(true, state));
  return { session: sess, where: 'new', events };
}

// ───────── time & calories ─────────
// Calories are an estimate: MET × your resting burn × time (2024 Adult Compendium of Physical Activities).
export const MET = {
  strength: 3.5, // 02054 resistance training, multiple exercises, 8–15 reps
  core: 2.8, // 02024 curl-ups, crunches, plank, light effort
  warmup: { treadmill: 4.3, bike: 5.0, recumbent_bike: 4.0, rower: 5.0, cross_trainer: 5.0, stair_climber: 9.3 },
};
export const DEFAULT_PROFILE = () => ({ age: 34, heightCm: 169, weightKg: 68, sex: '' });

/** Calories burned per hour at rest. With sex given: revised Harris-Benedict; otherwise the standard 1 kcal/kg/h. */
export function restKcalPerHour(p = DEFAULT_PROFILE()) {
  const w = +p.weightKg || 70, h = +p.heightCm || 170, a = +p.age || 35;
  if (p.sex === 'm') return (88.362 + 13.397 * w + 4.799 * h - 5.677 * a) / 24;
  if (p.sex === 'f') return (447.593 + 9.247 * w + 3.098 * h - 4.330 * a) / 24;
  return w;
}

/** Minutes trained: end − start when both were saved, else the duration older versions stored. */
export function sessionMinutes(s) {
  if (s.endedAt != null && s.startedAt != null) return Math.max(0, Math.round((s.endedAt - s.startedAt) / 60000));
  return typeof s.durationMin === 'number' ? s.durationMin : null;
}

/**
 * Warm-up numbers. With distance: average speed and pace. Calories on the treadmill use the ACSM metabolic
 * equations (walking: VO2 = 3.5 + 0.1·S + 1.8·S·G, running from 8 km/h: VO2 = 3.5 + 0.2·S + 0.9·S·G,
 * S = m/min, G = incline as a fraction; 1 L O2 ≈ 5 kcal). Other machines: MET × resting burn × time.
 */
/**
 * MET from the speed you entered, for machines other than the treadmill (Compendium of Physical Activities).
 * Bike: by road speed (<16 km/h 4.0, 16–19 6.8, 19–22.5 8.0, 22.5–25.7 10.0, faster 12.0); recumbent bike 80 % of that.
 * Rower: watts from speed (Concept2: W = 2.8 · v³, v in m/s), then 50 W 3.5 · 100 W 7.0 · 150 W 8.5 · 200 W 12.0.
 * Cross trainer: 5.0 at a moderate 7–9 km/h, less when slower, more when faster (rough: the Compendium has no speeds).
 * No speed → null (the machine's normal MET is used).
 */
export function warmMet(exId, kmh) {
  if (!(kmh > 0)) return null;
  if (exId === 'bike' || exId === 'recumbent_bike') {
    const m = kmh < 16 ? 4.0 : kmh < 19.3 ? 6.8 : kmh < 22.5 ? 8.0 : kmh < 25.7 ? 10.0 : 12.0;
    return exId === 'bike' ? m : Math.round(m * 0.8 * 10) / 10;
  }
  if (exId === 'rower') {
    const v = kmh / 3.6; const W = 2.8 * v ** 3;
    const pts = [[50, 3.5], [100, 7.0], [150, 8.5], [200, 12.0]];
    if (W <= 50) return 3.5; if (W >= 200) return 12.0;
    for (let i = 1; i < pts.length; i++) if (W <= pts[i][0]) { const [a, ma] = pts[i - 1]; const [b, mb] = pts[i]; return Math.round((ma + (mb - ma) * (W - a) / (b - a)) * 10) / 10; }
  }
  if (exId === 'cross_trainer') return kmh < 7 ? 4.5 : kmh < 9 ? 5.0 : kmh < 11 ? 6.5 : 8.0;
  return null;
}

export function warmupStats(w, profile = DEFAULT_PROFILE()) {
  const min = w?.sec > 0 ? w.sec / 60 : +w?.minutes || 0; // sec: exact time from the warm-up timer
  if (!min) return { min: 0, kmh: null, pace: null, kcal: 0 };
  const km = +w.km || 0;
  const kmh = km > 0 ? km / (min / 60) : null;
  const pace = km > 0 ? min / km : null; // minutes per km
  let kcal;
  if (w.exId === 'treadmill' && kmh) {
    const S = (km * 1000) / min; const G = Math.max(0, +w.incline || 0) / 100;
    const vo2 = kmh >= 8 ? 3.5 + 0.2 * S + 0.9 * S * G : 3.5 + 0.1 * S + 1.8 * S * G;
    kcal = (vo2 * (+profile.weightKg || 70) / 1000) * 5 * min;
  } else {
    // No distance: MET × time. On the treadmill the incline still counts: the MET is scaled by how much the ACSM
    // walking equation rises with that incline at a brisk 5.5 km/h (0 % = the same as before).
    let met = warmMet(w.exId, kmh) || MET.warmup[w.exId] || 4.3;
    const G = w.exId === 'treadmill' ? Math.max(0, +w.incline || 0) / 100 : 0;
    if (G) { const S = 5500 / 60; met *= (3.5 + 0.1 * S + 1.8 * S * G) / (3.5 + 0.1 * S); }
    kcal = restKcalPerHour(profile) * met * min / 60;
  }
  return { min, kmh, pace, kcal: Math.round(kcal) };
}

export function sessionCalories(s, profile) {
  const mins = sessionMinutes(s);
  if (mins == null) return null;
  const rph = restKcalPerHour(profile);
  const warm = !noWarm(s) && s.warmup?.done ? Math.min(+s.warmup.minutes || 0, mins) : 0;
  const warmKcal = warm ? warmupStats(warm < (+s.warmup.minutes || 0) ? { ...s.warmup, minutes: warm, sec: null } : s.warmup, profile).kcal : 0;
  const kcal = warmKcal + rph * ((PLANS[s.template]?.met || (s.template === CORE_TEMPLATE ? MET.core : MET.strength)) * (mins - warm) + MET.core * (s.coreMin || 0)) / 60;
  return Math.round(kcal);
}

export function sessionStats(sess) {
  let sets = 0, volume = 0;
  for (const it of sess.items) if (!isStretch(it)) for (const s of it.sets) if (s.done) { sets++; if (it.unit === 'reps') volume += (+s.w || 0) * (+s.r || 0); }
  return { sets, volume: Math.round(volume) };
}
