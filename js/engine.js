// Program engine: picks today's workout, rotates exercises, calculates targets, runs the core ladder.
import { EX } from './data/exercises.js';
import { TEMPLATES, ROTATION, FINISHER, WARMUP_MACHINES, CORE_SKILLS, CORE_ORDER } from './data/program.js';

export const todayISO = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10);
const daysBetween = (a, b) => Math.floor((new Date(b) - new Date(a)) / 86400000);

export const DEFAULT_SETTINGS = () => ({ startDate: todayISO(), excluded: [], pinned: {}, nextOverride: null, lastBackup: null });
export const DEFAULT_CORE = () => ({
  levels: Object.fromEntries(CORE_ORDER.map(k => [k, 1])),
  wins: Object.fromEntries(CORE_ORDER.map(k => [k, 0])),
  pointer: 0, coreSessions: 0, streak: 0, best: 0, badges: [],
});

export const done = (state) => state.sessions.filter(s => s.status === 'done').sort((a, b) => a.date.localeCompare(b.date));
export const active = (state) => state.sessions.find(s => s.status === 'active');

export function phaseFor(count) { return count < 15 ? 1 : count < 30 ? 2 : 3; }

export function nextTemplate(state) {
  if (state.settings.nextOverride) return state.settings.nextOverride;
  const d = done(state);
  if (!d.length) return 'A';
  const last = d[d.length - 1].template;
  return ROTATION[(ROTATION.indexOf(last) + 1) % ROTATION.length];
}

const available = (ids, state) => {
  const ok = ids.filter(id => !state.settings.excluded.includes(id));
  return ok.length ? ok : ids;
};

export function pickExercise(slot, state, occurrence) {
  const opts = available(slot.options, state);
  const pin = state.settings.pinned[slot.id];
  if (pin && opts.includes(pin)) return pin;
  if (slot.role === 'main') {
    const block = Math.max(0, Math.floor(daysBetween(state.settings.startDate, todayISO()) / 28));
    return opts[block % opts.length];
  }
  return opts[occurrence % opts.length];
}

// ───────── history & targets ─────────
export const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 15) / 30) : 0);

/** Sessions where this exercise was logged, newest first: [{date, sessionId, block, sets:[{w,r}]}] */
export function history(exId, state, { blocks = null, excludeId = null } = {}) {
  const out = [];
  for (const s of done(state).slice().reverse()) {
    if (s.id === excludeId) continue;
    for (const it of s.items) {
      if (it.exId !== exId) continue;
      if (blocks && !blocks.includes(it.block)) continue;
      const sets = it.sets.filter(x => x.done && (x.r > 0));
      if (sets.length) out.push({ date: s.date, sessionId: s.id, block: it.block, sets });
    }
  }
  return out;
}

export function bestE1rm(exId, state, excludeId) {
  let best = 0;
  for (const h of history(exId, state, { blocks: ['main', 'finisher'], excludeId })) for (const st of h.sets) best = Math.max(best, e1rm(+st.w, +st.r));
  return best;
}

/** Double progression. Returns {w, r, note}. */
export function strengthTarget(exId, reps, block, state) {
  const [lo, hi] = reps;
  const ex = EX[exId];
  const h = history(exId, state, { blocks: block === 'finisher' ? ['finisher'] : ['main'] })[0];
  if (!h) return { w: '', r: hi, note: block === 'finisher' ? 'Light weight, smooth reps' : `First time: pick a weight you could lift ~${hi + 3}×, stop at ${hi}` };
  const topW = Math.max(...h.sets.map(s => +s.w || 0));
  const atTop = h.sets.filter(s => (+s.w || 0) === topW);
  const minReps = Math.min(...atTop.map(s => +s.r));
  const inc = ex.inc || 2.5;
  if (atTop.length >= 2 && minReps >= hi) return { w: round(topW + inc), r: lo, note: `↑ You hit ${hi} reps last time. Weight up!` };
  if (minReps < lo - 2 && topW > inc) return { w: round(topW - inc), r: lo, note: 'Slightly lighter, own the reps' };
  return { w: topW || '', r: Math.min(hi, Math.max(lo, minReps + 1)), note: minReps >= lo ? 'Same weight, beat last time by 1 rep' : 'Same weight, aim for the bottom of the range' };
}
const round = (x) => Math.round(x * 4) / 4;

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
  const lvl = state.core.levels[skill];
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
export function buildSession(tplKey, state) {
  const tpl = TEMPLATES[tplKey];
  const d = done(state);
  const occurrence = d.filter(s => s.template === tplKey).length;
  const phase = phaseFor(d.length);
  const items = [];
  let coreIdx = 0;
  for (const slot of tpl.slots) {
    if (slot.phase > phase) continue;
    if (slot.role === 'core') {
      const skill = CORE_ORDER[(state.core.pointer + coreIdx++) % CORE_ORDER.length];
      items.push(coreItem(skill, state));
      continue;
    }
    const exId = pickExercise(slot, state, occurrence);
    items.push(strengthItem(exId, slot, 'main', state));
  }
  const circuit = tpl.finishers[occurrence % tpl.finishers.length];
  for (const exId of circuit) {
    if (state.settings.excluded.includes(exId)) continue;
    items.push(strengthItem(exId, { id: 'fin_' + exId, sets: FINISHER.rounds, reps: FINISHER.reps, rest: FINISHER.rest }, 'finisher', state));
  }
  const machines = available(WARMUP_MACHINES, state);
  return {
    id: uid() + Date.now().toString(36), date: todayISO(), status: 'active', template: tplKey, number: d.length + 1, phase,
    warmup: { exId: machines[d.length % machines.length], minutes: 8, done: false },
    items, startedAt: Date.now(), notes: '',
  };
}

export function strengthItem(exId, slot, block, state) {
  const t = strengthTarget(exId, slot.reps, block, state);
  return {
    uid: uid(), block, slotId: slot.id, exId, unit: 'reps', rest: slot.rest || 90, reps: slot.reps,
    target: t, sets: Array.from({ length: slot.sets }, () => ({ w: t.w, r: t.r, done: false })),
  };
}

// ───────── swap options ─────────
export function slotFor(item) {
  for (const k of ROTATION) for (const s of TEMPLATES[k].slots) if (s.id === item.slotId) return s;
  return null;
}

export function alternatives(item, state) {
  let ids = [];
  if (item.block === 'core') {
    const lvl = state.core.levels[item.coreSkill];
    CORE_SKILLS[item.coreSkill].levels.slice(0, lvl).forEach(l => ids.push(l.ex));
    CORE_ORDER.forEach(k => ids.push(CORE_SKILLS[k].levels[0].ex));
  } else {
    const slot = slotFor(item);
    if (slot) ids = slot.options.slice();
    else for (const k of ROTATION) for (const s of TEMPLATES[k].slots) if (s.options && s.options.includes(item.exId)) ids.push(...s.options);
  }
  return [...new Set(ids)].filter(id => id !== item.exId);
}

export function swapItem(item, newExId, state) {
  if (item.block === 'core') {
    const ex = EX[newExId];
    const unit = ex.unit === 'sec' ? 'sec' : 'reps';
    const target = unit === item.unit ? item.target.r : unit === 'sec' ? 20 : 10;
    return { ...item, exId: newExId, unit, target: { ...item.target, r: target }, sets: item.sets.map(s => ({ ...s, r: target, done: false })) };
  }
  const reps = item.reps || [8, 12];
  const fresh = strengthItem(newExId, { id: item.slotId, sets: item.sets.length, reps, rest: item.rest }, item.block, state);
  return { ...fresh, uid: item.uid };
}

// ───────── finishing ─────────
export function finishSession(sess, state) {
  const events = [];
  // PRs
  for (const it of sess.items) {
    if (it.block === 'core') continue;
    const best = bestE1rm(it.exId, state, sess.id);
    const now = Math.max(0, ...it.sets.filter(s => s.done).map(s => e1rm(+s.w, +s.r)));
    if (best > 0 && now > best) events.push({ type: 'pr', text: `New record on ${EX[it.exId].name}` });
  }
  // Core ladder
  const coreItems = sess.items.filter(i => i.block === 'core');
  if (coreItems.length) {
    const core = state.core;
    let anyDone = false;
    for (const it of coreItems) {
      const doneSets = it.sets.filter(s => s.done);
      if (doneSets.length) anyDone = true;
      if (it.easy || it.exId !== coreLevelDef(it.coreSkill, it.coreLevel).ex) continue; // easy day / swapped: no level change
      const hit = doneSets.length === it.sets.length && doneSets.every(s => +s.r >= it.target.r);
      if (hit) {
        core.wins[it.coreSkill] = (core.wins[it.coreSkill] || 0) + 1;
        const max = CORE_SKILLS[it.coreSkill].levels.length;
        if (core.wins[it.coreSkill] >= 2 && core.levels[it.coreSkill] < max) {
          core.levels[it.coreSkill]++;
          core.wins[it.coreSkill] = 0;
          events.push({ type: 'level', text: `${CORE_SKILLS[it.coreSkill].name} → Level ${core.levels[it.coreSkill]} unlocked` });
        }
      } else {
        core.wins[it.coreSkill] = 0;
      }
    }
    core.pointer = (core.pointer + coreItems.length) % CORE_ORDER.length;
    if (anyDone) {
      core.coreSessions++;
      core.streak++;
      core.best = Math.max(core.best, core.streak);
      for (const n of [1, 5, 10, 25, 50, 100]) {
        const id = 'core' + n;
        if (core.coreSessions >= n && !core.badges.includes(id)) { core.badges.push(id); events.push({ type: 'badge', text: `Badge: ${n} core session${n > 1 ? 's' : ''} done` }); }
      }
    } else {
      core.streak = 0;
    }
  }
  sess.status = 'done';
  sess.durationMin = Math.round((Date.now() - sess.startedAt) / 60000);
  return events;
}

export function sessionStats(sess) {
  let sets = 0, volume = 0;
  for (const it of sess.items) for (const s of it.sets) if (s.done) { sets++; if (it.unit === 'reps') volume += (+s.w || 0) * (+s.r || 0); }
  return { sets, volume: Math.round(volume) };
}
