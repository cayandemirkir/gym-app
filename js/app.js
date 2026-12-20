import { db } from './db.js';
import { EX, EXERCISES, GROUPS, imgUrls, gifUrl, gifBackupUrl } from './data/exercises.js';
import { TEMPLATES, ROTATION, CORE_SKILLS, CORE_ORDER, CORE_EXTRAS, SHOULDER_PREP, WARMUP_MACHINES } from './data/program.js';
import * as E from './engine.js';
import { muscleMap, muscleLegend } from './musclemap.js';
import { hydrate } from './gifplayer.js';
import { THEMES, FONTS, applyLook } from './theme.js';
import { lineChart } from './chart.js';

// ───────── state ─────────
const state = { sessions: [], settings: E.DEFAULT_SETTINGS(), core: E.DEFAULT_CORE(), notes: {} };
const view = { tab: 'today', detail: null, openUid: null, sheet: null, summary: null, libGroup: 'All', histMode: 'sessions', slide: {} };
const rest = { endAt: 0, label: '' };
const $app = document.getElementById('app');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(iso).toLocaleDateString('en-GB', opts);
const exName = (id) => (EX[id] ? EX[id].name : id);
const tplLabel = (key) => (E.isCoreOnly({ template: key }) ? TEMPLATES[key].name : `${key} · ${TEMPLATES[key]?.name || ''}`);
const clock = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = t % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : String(m).padStart(2, '0')) + ':' + String(sec).padStart(2, '0'); };

async function load() {
  state.sessions = await db.allSessions();
  state.settings = { ...E.DEFAULT_SETTINGS(), ...(await db.get('settings', {})) };
  state.core = E.mergeCore(await db.get('core', {}));
  state.notes = await db.get('notes', {});
  applyLook(state.settings);
  if (!(await db.get('settings'))) await saveMeta();
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (_) {} }
}
async function saveMeta() {
  await db.set('settings', state.settings);
  await db.set('core', state.core);
  await db.set('notes', state.notes);
}
let saveTimer;
function saveActiveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { const a = E.active(state); if (a) db.putSession(a); }, 250);
}

// ───────── shared bits ─────────
// Large animations are decoded and played smoothly on a canvas (gifplayer.js); the <img> is the fallback.
// If the GIF can't load, try the backup host, then the 2-photo animation.
function anim(exId, cls = '') {
  const gif = gifUrl(EX[exId]);
  if (!gif) return photoAnim(exId, cls);
  const smooth = cls.includes('large') ? ` data-gif="${gif}"` : '';
  return `<div class="anim gif ${cls}"${smooth}><img src="${gif}" alt="" loading="lazy" crossorigin="anonymous" onerror="window.__animErr(this,'${exId}','${cls}')"></div>`;
}
window.__animErr = (img, exId, cls) => {
  const backup = gifBackupUrl(EX[exId]);
  if (backup && !img.dataset.backup) { img.dataset.backup = '1'; img.removeAttribute('crossorigin'); img.src = backup; return; }
  img.parentNode.outerHTML = photoAnim(exId, cls);
};
function photoAnim(exId, cls = '') {
  const urls = imgUrls(EX[exId]);
  if (!urls.length) return `<div class="anim noimg ${cls}">${muscleMap(EX[exId]?.pm, EX[exId]?.sm)}</div>`;
  return `<div class="anim ${cls}"><img src="${urls[0]}" alt="" loading="lazy" onerror="this.parentNode.classList.add('noimg')"><img src="${urls[1]}" alt="" loading="lazy" onerror="this.remove()"></div>`;
}
function safety(ex) {
  const out = [];
  if (ex.wrist === 0) out.push('<span class="tag ok">Wrist-free</span>');
  else if (ex.wrist === 1) out.push('<span class="tag ok">Wrist-friendly</span>');
  else out.push('<span class="tag warn">Wrist: use tip</span>');
  if (ex.shoulder >= 2) out.push('<span class="tag warn">Shoulder: go careful</span>');
  else out.push('<span class="tag ok">Shoulder-friendly</span>');
  return out.join('');
}
function lastLine(exId, excludeId) {
  const h = E.history(exId, state, { excludeId }).slice(0, 3);
  if (!h.length) return '<div class="last muted">No history yet: today is the baseline.</div>';
  const unit = EX[exId].unit;
  return `<div class="last"><div class="last-title">Previous sessions</div>${h.map(x => `<div class="last-row"><span>${fmtDate(x.date, { day: 'numeric', month: 'short' })}</span><span>${x.sets.map(s => (+s.w ? `${+s.w}×` : '') + s.r + (unit === 'sec' ? 's' : '')).join(' · ')}</span></div>`).join('')}</div>`;
}
const ICONS = {
  today: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  history: '<path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L20 7"/>',
  core: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  library: '<path d="M5 4.5h4v15H5zM10.5 4.5h4v15h-4zM16 5.5l3.4-.9 3.1 14.4-3.4.8z"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
};
const icon = (k) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
const tabbar = () => `<nav class="tabbar">${[['today', 'Today'], ['history', 'History'], ['core', 'Core'], ['library', 'Library'], ['more', 'More']]
  .map(([t, l]) => `<button class="${view.tab === t ? 'on' : ''}" data-action="tab" data-v="${t}">${icon(t)}${l}</button>`).join('')}</nav>`;

// ───────── TODAY ─────────
function renderToday() {
  const a = E.active(state);
  if (view.summary) return renderSummary();
  if (a) return renderSession(a);
  const d = E.done(state);
  const next = E.nextTemplate(state);
  const preview = E.buildSession(next, state);
  const isIOS = /iPhone|iPad/.test(navigator.userAgent);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const backupDue = d.length >= 3 && (!state.settings.lastBackup || Date.now() - new Date(state.settings.lastBackup) > 7 * 86400000);
  const coreCount = preview.items.filter(i => i.block === 'core').length;
  const mainCount = preview.items.filter(i => i.block !== 'finisher').length;
  return `
  <header class="top"><h1>Today</h1><div class="sub">${fmtDate(new Date().toISOString(), { weekday: 'long', day: 'numeric', month: 'long' })}</div></header>
  ${isIOS && !standalone ? `<div class="banner">📲 <b>Install the app:</b> tap <b>Share</b> → <b>Add to Home Screen</b>, then always open it from that icon (it keeps your data separate from Safari).</div>` : ''}
  ${backupDue ? `<div class="banner warn" data-action="tab" data-v="more">💾 It's been a while since your last backup. Tap to export your data.</div>` : ''}
  <section class="hero">
    <div class="hero-tag">Workout ${next} · Session ${preview.number} · Phase ${preview.phase}</div>
    <div class="hero-title">${TEMPLATES[next].name}</div>
    <div class="hero-meta">Warm-up · ${mainCount} exercises${coreCount ? ` (incl. ${coreCount} core)` : ''} · finisher · ~60 min</div>
    <button class="btn big" data-action="start" data-v="${next}">Start workout</button>
    <div class="pick">Or choose: ${ROTATION.map(k => `<button class="pill ${k === next ? 'on' : ''}" data-action="start" data-v="${k}">${k} · ${TEMPLATES[k].name}</button>`).join('')}
      <button class="pill" data-action="start-core">Core only · ~10 min</button></div>
  </section>
  <section class="card">
    <h3>Today's plan</h3>
    <ol class="plan">
      <li><b>Warm-up</b> · ${exName(preview.warmup.exId)}, 5–10 min${TEMPLATES[next].shoulderPrep ? ' + 2 min shoulder prep' : ''}</li>
      ${preview.items.map(it => `<li class="${it.block}"><span class="blk">${it.block === 'finisher' ? 'Finisher' : it.block === 'core' ? 'Core' : ''}</span>${exName(it.exId)}<span class="muted"> · ${it.sets.length}×${it.unit === 'sec' ? it.target.r + 's' : it.block === 'core' ? it.target.r : (it.reps || []).join('–')}${it.target.w ? ` @ ${it.target.w} kg` : ''}</span></li>`).join('')}
    </ol>
  </section>
  <section class="card stats">
    <div><b>${d.length}</b><span>sessions</span></div>
    <div><b>${weekCount(d)}</b><span>this week</span></div>
    <div><b>${state.core.streak}</b><span>core streak</span></div>
  </section>`;
}
function weekCount(d) {
  const now = new Date(); const day = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  return d.filter(s => new Date(s.date) >= monday).length;
}

// ───────── ACTIVE SESSION ─────────
function renderSession(s) {
  const tpl = TEMPLATES[s.template];
  if (!view.openUid) { const firstOpen = s.items.find(i => i.sets.some(x => !x.done)); view.openUid = s.warmup.done ? firstOpen?.uid : 'warmup'; }
  let lastBlock = null;
  const blockTitle = { main: 'Main block', core: 'Core', finisher: `Finisher · ${2} rounds, light & quick` };
  // a core move added after the finisher gets its own "Core" heading again
  const cards = s.items.map(it => {
    let head = '';
    if (it.block !== lastBlock) { head = `<h2 class="block-h">${blockTitle[it.block]}</h2>`; lastBlock = it.block; }
    return head + itemCard(it, s);
  }).join('');
  const total = s.items.reduce((n, i) => n + i.sets.length, 0);
  const doneN = s.items.reduce((n, i) => n + i.sets.filter(x => x.done).length, 0);
  const wOpen = view.openUid === 'warmup';
  const coreOnly = E.isCoreOnly(s);
  return `
  <header class="top row session-top"><div><h1>${tplLabel(s.template)}</h1><div class="sub">${coreOnly ? 'Core' : 'Session'} ${s.number} · ${doneN}/${total} sets</div></div>
    <div class="clock" aria-label="Workout time"><span class="clock-dot"></span><span id="clock">${clock(Date.now() - s.startedAt)}</span></div>
    <button class="btn ghost sm" data-action="discard" aria-label="Discard workout">✕</button></header>
  <div class="progress"><div style="width:${total ? (doneN / total) * 100 : 0}%"></div></div>
  ${coreOnly ? '' : `<h2 class="block-h">Warm-up</h2>`}
  ${coreOnly ? '' : `<div class="card ex ${s.warmup.done ? 'complete' : ''}">
    <div class="ex-head" data-action="toggle" data-uid="warmup">${anim(s.warmup.exId, 'thumb')}
      <div class="ex-title"><div class="ex-name">${exName(s.warmup.exId)}</div><div class="ex-sub">${s.warmup.minutes} min${tpl.shoulderPrep ? ' + shoulder prep' : ''}</div></div>
      <span class="check ${s.warmup.done ? 'on' : ''}">✓</span></div>
    ${wOpen ? `<div class="ex-body">
      <div class="chips">${WARMUP_MACHINES.map(m => `<button class="pill ${m === s.warmup.exId ? 'on' : ''}" data-action="warm-machine" data-v="${m}">${exName(m).split(' (')[0]}</button>`).join('')}</div>
      <label class="inline">Minutes <input type="number" inputmode="numeric" class="num" data-field="warm-min" value="${s.warmup.minutes}"></label>
      ${tpl.shoulderPrep ? `<div class="prep"><b>Shoulder prep (right shoulder care)</b><ul>${SHOULDER_PREP.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
      <button class="btn" data-action="warm-done">${s.warmup.done ? 'Undo' : 'Warm-up done ✓'}</button>
    </div>` : ''}
  </div>`}
  ${cards}
  <button class="btn ghost add-core" data-action="add-core">+ Add core exercise</button>
  <div class="finish-wrap"><button class="btn big" data-action="finish">Finish workout</button></div>`;
}

function itemCard(it, s) {
  const ex = EX[it.exId];
  const open = view.openUid === it.uid;
  const doneN = it.sets.filter(x => x.done).length;
  const complete = doneN === it.sets.length && doneN > 0;
  const hasW = it.block !== 'core' || ex.inc > 0;
  const unitLbl = it.unit === 'sec' ? 'sec' : 'reps';
  const tgt = it.block === 'core'
    ? `${it.sets.length} × ${it.target.r}${it.unit === 'sec' ? 's' : ''}${it.side ? ' each side' : ''}`
    : `${it.sets.length} × ${(it.reps || []).join('–')}${it.target.w ? ` · ${it.target.w} kg` : ''}`;
  return `<div class="card ex ${complete ? 'complete' : ''} ${it.block}">
    <div class="ex-head" data-action="toggle" data-uid="${it.uid}">${anim(it.exId, 'thumb')}
      <div class="ex-title"><div class="ex-name">${ex.name}</div><div class="ex-sub">${tgt} · ${doneN}/${it.sets.length}</div></div>
      <span class="check ${complete ? 'on' : ''}">✓</span></div>
    ${open ? `<div class="ex-body">
      ${swipeMedia(it.exId, it.uid)}
      <div class="target-note">🎯 ${esc(it.target.note)}</div>
      <div class="actions">
        <button class="btn ghost sm" data-action="info" data-v="${it.exId}">ⓘ How-to</button>
        <button class="btn ghost sm" data-action="swap" data-uid="${it.uid}">⇄ Swap</button>
        ${it.block === 'core' && !it.easy && it.coreLevel > 1 ? `<button class="btn ghost sm" data-action="easy" data-uid="${it.uid}">🌿 Easy day</button>` : ''}
      </div>
      ${state.notes[it.exId] ? `<div class="setup">⚙️ My setup: ${esc(state.notes[it.exId])}</div>` : ''}
      ${lastLine(it.exId, s.id)}
      <table class="sets"><thead><tr><th>Set</th>${hasW ? '<th>kg</th>' : ''}<th>${unitLbl}</th><th></th></tr></thead><tbody>
      ${it.sets.map((st, i) => `<tr class="${st.done ? 'done' : ''}"><td>${i + 1}</td>
        ${hasW ? `<td><input type="number" inputmode="decimal" step="0.25" class="num" data-field="w" data-uid="${it.uid}" data-i="${i}" value="${st.w}" placeholder="kg"></td>` : ''}
        <td><input type="number" inputmode="numeric" class="num" data-field="r" data-uid="${it.uid}" data-i="${i}" value="${st.r}"></td>
        <td><button class="setbtn ${st.done ? 'on' : ''}" data-action="set-done" data-uid="${it.uid}" data-i="${i}">✓</button></td></tr>`).join('')}
      </tbody></table>
      <div class="actions"><button class="btn ghost sm" data-action="add-set" data-uid="${it.uid}">+ Set</button>
        ${it.sets.length > 1 ? `<button class="btn ghost sm" data-action="rm-set" data-uid="${it.uid}">− Set</button>` : ''}</div>
      ${it.block === 'core' ? '<p class="muted small">Every finished set counts. Stopping a hold early is fine: write the seconds you did.</p>' : ''}
    </div>` : ''}
  </div>`;
}

/** Animation and muscle map side by side: swipe left to see the muscles. */
function swipeMedia(exId, key) {
  const ex = EX[exId]; const on = view.slide[key] || 0;
  return `<div class="swipe" data-swipe="${key}">
    <div class="slide">${anim(exId, 'large')}</div>
    <div class="slide muscles">${muscleMap(ex.pm, ex.sm)}${muscleLegend(ex.pm, ex.sm)}</div>
  </div>
  <div class="swipe-dots" data-dots="${key}"><span class="${on ? '' : 'on'}"></span><span class="${on ? 'on' : ''}"></span><em>${on ? 'Muscles' : 'Swipe for muscles ›'}</em></div>`;
}

function renderSummary() {
  const { sess, events } = view.summary;
  const st = E.sessionStats(sess);
  return `<header class="top"><h1>Workout done 🎉</h1><div class="sub">${tplLabel(sess.template)}</div></header>
  <section class="card stats"><div><b>${sess.durationMin}</b><span>min</span></div><div><b>${st.sets}</b><span>sets</span></div><div><b>${st.volume.toLocaleString('en')}</b><span>kg volume</span></div></section>
  ${events.length ? `<section class="card"><h3>Wins</h3><ul class="wins">${events.map(e => `<li>${e.type === 'pr' ? '🏆' : e.type === 'level' ? '⬆️' : '🏅'} ${esc(e.text)}</li>`).join('')}</ul></section>` : ''}
  <section class="card"><p>Next up: <b>${E.nextTemplate(state)} · ${TEMPLATES[E.nextTemplate(state)].name}</b>. Rest well, drink your protein shake. 💪</p></section>
  <button class="btn big" data-action="close-summary">Done</button>`;
}

// ───────── HISTORY ─────────
function renderHistory() {
  if (view.detail?.type === 'session') return renderSessionDetail(view.detail.id);
  const d = E.done(state).slice().reverse();
  const toggle = `<div class="seg"><button class="${view.histMode === 'sessions' ? 'on' : ''}" data-action="hist-mode" data-v="sessions">Sessions</button><button class="${view.histMode === 'exercises' ? 'on' : ''}" data-action="hist-mode" data-v="exercises">Exercises</button></div>`;
  if (!d.length) return `<header class="top"><h1>History</h1></header>${toggle}<div class="card empty">Your finished workouts will appear here.</div>`;
  if (view.histMode === 'exercises') {
    const ids = [...new Set(d.flatMap(s => s.items.map(i => i.exId)))];
    return `<header class="top"><h1>History</h1></header>${toggle}
      ${ids.map(id => { const h = E.history(id, state); if (!h.length) return ''; const best = E.bestE1rm(id, state);
        return `<div class="card row link" data-action="ex" data-v="${id}">${anim(id, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(id)}</div><div class="ex-sub">${h.length} sessions${best ? ` · best est. 1RM ${Math.round(best)} kg` : ''}</div></div><span class="chev">›</span></div>`; }).join('')}`;
  }
  return `<header class="top"><h1>History</h1></header>${toggle}
    ${d.map(s => { const st = E.sessionStats(s); return `<div class="card row link" data-action="sess" data-v="${s.id}">
      <div class="badge-l ${E.isCoreOnly(s) ? 'core' : ''}">${E.isCoreOnly(s) ? '◎' : s.template}</div><div class="ex-title"><div class="ex-name">${TEMPLATES[s.template]?.name || s.template}</div>
      <div class="ex-sub">${fmtDate(s.date)} · ${st.sets} sets · ${st.volume.toLocaleString('en')} kg${s.durationMin ? ` · ${s.durationMin} min` : ''}</div></div><span class="chev">›</span></div>`; }).join('')}`;
}
function renderSessionDetail(id) {
  const s = state.sessions.find(x => x.id === id);
  if (!s) { view.detail = null; return renderHistory(); }
  return `<header class="top row"><button class="btn ghost sm" data-action="back">‹ Back</button><div class="sub">${fmtDate(s.date)}</div></header>
  <h1 class="pad">${tplLabel(s.template)}</h1>
  ${E.isCoreOnly(s) ? '' : `<div class="card"><div class="ex-sub">Warm-up: ${exName(s.warmup.exId)} · ${s.warmup.minutes} min ${s.warmup.done ? '✓' : ''}</div></div>`}
  ${s.items.map(it => `<div class="card link" data-action="ex" data-v="${it.exId}"><div class="ex-name">${exName(it.exId)} <span class="muted small">${it.block !== 'main' ? it.block : ''}</span></div>
    <div class="ex-sub">${it.sets.filter(x => x.done).map(x => (+x.w ? `${+x.w}×` : '') + x.r + (it.unit === 'sec' ? 's' : '')).join(' · ') || 'skipped'}</div></div>`).join('')}
  <button class="btn danger" data-action="del-sess" data-v="${s.id}">Delete this session</button>`;
}

// ───────── EXERCISE DETAIL ─────────
function renderExercise(id) {
  const ex = EX[id];
  const h = E.history(id, state).slice().reverse();
  const isTime = ex.unit === 'sec' || ex.unit === 'min';
  const points = h.map(x => ({ date: x.date, value: isTime || !(+x.sets[0].w) ? Math.max(...x.sets.map(s => +s.r)) : Math.max(...x.sets.map(s => E.e1rm(+s.w, +s.r))) }));
  const excluded = state.settings.excluded.includes(id);
  return `<header class="top row"><button class="btn ghost sm" data-action="back">‹ Back</button></header>
  <h1 class="pad">${ex.name}</h1>
  <div class="pad muted">${ex.equip} · ${ex.group}</div>
  ${anim(id, 'large')}
  <section class="card"><h3>Muscles worked</h3>${muscleMap(ex.pm, ex.sm)}${muscleLegend(ex.pm, ex.sm)}</section>
  <section class="card"><h3>How to</h3><div class="tags">${safety(ex)}</div><ul class="tips">${ex.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
  <section class="card"><h3>My machine setup</h3><textarea data-field="note" data-v="${id}" placeholder="e.g. seat 4, back pad 2, handles neutral">${esc(state.notes[id] || '')}</textarea></section>
  <section class="card"><h3>Progress <span class="muted small">${isTime ? '(best set)' : '(estimated 1-rep max)'}</span></h3>${lineChart(points, { unit: ex.unit === 'sec' ? 's' : isTime ? 'min' : 'kg' })}</section>
  ${h.length ? `<section class="card"><h3>All sessions</h3>${h.slice().reverse().map(x => `<div class="last-row"><span>${fmtDate(x.date, { day: 'numeric', month: 'short', year: '2-digit' })}</span><span>${x.sets.map(s => (+s.w ? `${+s.w}×` : '') + s.r).join(' · ')}</span></div>`).join('')}</section>` : ''}
  <button class="btn ${excluded ? '' : 'ghost'}" data-action="exclude" data-v="${id}">${excluded ? '✓ Marked as not in my gym (tap to restore)' : 'Not available in my gym'}</button>`;
}

// ───────── CORE ─────────
function renderCore() {
  const c = state.core;
  const a = E.active(state);
  const badges = [1, 5, 10, 25, 50, 100];
  const addBtn = (key) => a ? `<button class="btn ghost sm" data-action="do-add-core" data-v="${key}">+ Add to workout</button>` : '';
  return `<header class="top"><h1>Core</h1><div class="sub">Small wins, every time.</div></header>
  <section class="card core-how"><h3>How to use it</h3><ol class="steps">
    <li><b>Inside workouts B and C</b> core exercises are added for you. Open each one, do the set and tap <b>✓</b>.</li>
    <li><b>Core on its own:</b> tap <b>Start core workout</b> below. You get one exercise from every skill at your level (about 10 minutes).</li>
    <li><b>Your own pick:</b> during any workout, add any move from this page with <b>+ Add to workout</b>.</li></ol>
    ${a ? `<button class="btn big" data-action="tab" data-v="today">Back to your workout (${clock(Date.now() - a.startedAt)})</button>`
        : `<button class="btn big" data-action="start-core">Start core workout</button>`}
  </section>
  <section class="card stats"><div><b>${c.streak}</b><span>streak</span></div><div><b>${c.best}</b><span>best streak</span></div><div><b>${c.coreSessions}</b><span>core sessions</span></div></section>
  <h2 class="block-h">Skill ladders</h2>
  ${CORE_ORDER.map(k => { const sk = CORE_SKILLS[k]; const lvl = c.levels[k] || 1; const def = E.coreLevelDef(k, lvl);
    return `<section class="card core-skill"><div class="row"><div><h3>${sk.name}</h3><div class="muted small">${sk.why}</div></div><div class="lvl">L${lvl}</div></div>
    <div class="dots">${sk.levels.map((_, i) => `<span class="${i < lvl ? 'on' : ''}"></span>`).join('')}</div>
    <div class="row link" data-action="ex" data-v="${def.ex}">${anim(def.ex, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(def.ex)}</div>
      <div class="ex-sub">${def.sets} × ${def.target}${def.unit === 'sec' ? 's' : ''}${def.side ? ' each side' : ''} · ${lvl >= sk.levels.length ? 'Top level 🏆' : `${c.wins[k] || 0}/2 wins to next level`}</div></div><span class="chev">›</span></div>
    ${a ? `<div class="actions">${addBtn(k)}</div>` : ''}</section>`; }).join('')}
  <h2 class="block-h">More core moves</h2>
  <section class="card"><p class="muted small">Free choice: no levels, just log what you do. ${a ? '' : 'Start a workout first to add them.'}</p>
  ${CORE_EXTRAS.map(x => `<div class="row extra"><div class="row link grow" data-action="ex" data-v="${x.ex}">${anim(x.ex, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(x.ex)}</div>
    <div class="ex-sub">${x.sets} × ${x.target}${x.unit === 'sec' ? 's' : ''}${x.side ? ' each side' : ''}</div></div></div>${a ? `<button class="btn ghost sm" data-action="do-add-core" data-v="${x.ex}">+ Add</button>` : ''}</div>`).join('')}
  </section>
  <section class="card"><h3>How the ladder works</h3><ul class="tips">
    <li>Each skill starts at an easy level 1.</li>
    <li>Hit the target in <b>2 sessions in a row</b> and the next level unlocks.</li>
    <li>You never get moved down. Tired? Tap <b>🌿 Easy day</b>: it still counts.</li>
    <li>A shorter hold is never a failure. Log what you did; it's still progress.</li></ul></section>
  <section class="card"><h3>Badges</h3><div class="badges">${badges.map(n => `<div class="bdg ${c.badges.includes('core' + n) ? 'on' : ''}"><b>${n}</b><span>core sessions</span></div>`).join('')}</div></section>`;
}

// ───────── LIBRARY ─────────
function renderLibrary() {
  const list = EXERCISES.filter(e => view.libGroup === 'All' || e.group === view.libGroup);
  return `<header class="top"><h1>Library</h1><div class="sub">${EXERCISES.length} exercises · all wrist &amp; shoulder screened</div></header>
  <input class="search" type="search" placeholder="Search exercises…" data-field="search">
  <div class="chips scroll">${['All', ...GROUPS].map(g => `<button class="pill ${g === view.libGroup ? 'on' : ''}" data-action="lib-group" data-v="${g}">${g}</button>`).join('')}</div>
  <div id="liblist">${list.map(e => `<div class="card row link" data-action="ex" data-v="${e.id}" data-name="${esc(e.name.toLowerCase())}">${anim(e.id, 'thumb')}
    <div class="ex-title"><div class="ex-name">${e.name}${state.settings.excluded.includes(e.id) ? ' <span class="tag warn">not in gym</span>' : ''}</div><div class="ex-sub">${e.equip}</div></div><span class="chev">›</span></div>`).join('')}</div>`;
}

// ───────── MORE ─────────
function renderMore() {
  const s = state.settings;
  return `<header class="top"><h1>More</h1></header>
  <section class="card"><h3>Next workout</h3><p class="muted small">Normally the app follows A → B → C. Override it here if you need to.</p>
    <div class="chips">${['auto', ...ROTATION].map(k => `<button class="pill ${(s.nextOverride || 'auto') === k ? 'on' : ''}" data-action="override" data-v="${k}">${k === 'auto' ? 'Auto' : k + ' · ' + TEMPLATES[k].name}</button>`).join('')}</div></section>
  <section class="card"><h3>Appearance</h3><p class="muted small">Pick a colour theme and a font. You can change it any time.</p>
    <div class="themes">${THEMES.map(t => `<button class="theme-opt ${s.theme === t.id ? 'on' : ''}" data-action="look-theme" data-v="${t.id}">
      <div class="theme-prev" style="background:${t.swatch[0]}"><i style="background:${t.swatch[1]};width:80%"></i><i style="background:${t.swatch[1]};width:55%"></i><i style="background:${t.swatch[2]};width:35%"></i></div>
      <b>${t.name}</b><span>${t.note}</span></button>`).join('')}</div>
    <h3 class="block-h">Font</h3>
    ${FONTS.map(f => `<button class="font-opt ${s.font === f.id ? 'on' : ''}" data-action="look-font" data-v="${f.id}" style="font-family:${f.family.replace(/"/g, "'")}">
      <span><span class="fname">${f.name}</span><br><span class="fsample">Chest Press · 3 × 10 · 42.5 kg</span></span><span class="fbig">Aa 12</span></button>`).join('')}
  </section>
  <section class="card"><h3>Backup</h3><p class="muted small">Your data lives only on this iPhone. Export a backup now and then (save it to Files / iCloud Drive).
    ${s.lastBackup ? `Last backup: ${fmtDate(s.lastBackup)}.` : 'No backup yet.'}</p>
    <div class="actions"><button class="btn" data-action="export">Export backup</button>
    <label class="btn ghost">Import backup<input type="file" accept="application/json,.json" data-field="import" hidden></label></div>
    <p class="muted small" id="persist"></p></section>
  <section class="card"><h3>Not in my gym</h3>${s.excluded.length ? s.excluded.map(id => `<div class="row"><span>${exName(id)}</span><button class="btn ghost sm" data-action="exclude" data-v="${id}">Restore</button></div>`).join('') : '<p class="muted small">Nothing excluded. Mark an exercise from its page or from the Swap sheet.</p>'}</section>
  <section class="card"><h3>Program</h3><p class="muted small">Started ${fmtDate(s.startDate)}. Main lifts rotate after you've done that workout ${E.MAIN_BLOCK} times (about 4 weeks); accessories rotate every session.
    Phase 1 (sessions 1–15): 5 exercises · Phase 2 (16–30): 6 · Phase 3 (31+): 7.</p></section>
  <section class="card"><h3>Danger zone</h3><button class="btn danger" data-action="reset">Erase all data</button></section>
  <p class="muted small center">Animations: ExerciseDB media © Gym visual (gymvisual.com) · Photos: free-exercise-db (public domain) · Anatomy map: react-body-highlighter (MIT, © 2020 GV79) · Font: Manrope (OFL).</p>`;
}

// ───────── sheet (bottom modal) ─────────
function renderSheet() {
  const sh = view.sheet;
  if (!sh) return '';
  let body = '';
  if (sh.type === 'info') {
    const ex = EX[sh.id];
    body = `<h2>${ex.name}</h2>${anim(sh.id, 'large')}${muscleMap(ex.pm, ex.sm)}${muscleLegend(ex.pm, ex.sm)}<div class="tags">${safety(ex)}</div><ul class="tips">${ex.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <button class="btn ghost" data-action="ex" data-v="${sh.id}">Full page, history &amp; setup notes ›</button>`;
  } else if (sh.type === 'swap') {
    const a = E.active(state); const it = a.items.find(i => i.uid === sh.uid);
    const alts = E.alternatives(it, state);
    body = `<h2>Swap ${EX[it.exId].name}</h2><p class="muted small">Same muscles, same safety rules.</p>
      ${alts.map(id => { const ex = EX[id]; const out = state.settings.excluded.includes(id);
        return `<div class="card row link ${out ? 'dim' : ''}" data-action="do-swap" data-v="${id}">${anim(id, 'thumb')}<div class="ex-title"><div class="ex-name">${ex.name}</div><div class="ex-sub">${ex.equip}${out ? ' · marked not in gym' : ''}</div></div></div>`; }).join('')}
      <button class="btn ghost" data-action="exclude-swap" data-v="${it.exId}">“${EX[it.exId].name}” isn't in my gym</button>`;
  } else if (sh.type === 'confirm') {
    body = `<h2>${sh.title}</h2><p>${sh.text}</p><div class="actions stack"><button class="btn ${sh.danger ? 'danger' : ''}" data-action="confirm-yes">${sh.yes}</button>
      ${sh.alt ? `<button class="btn danger-ghost" data-action="confirm-alt">${sh.alt.label}</button>` : ''}<button class="btn ghost" data-action="close-sheet">Cancel</button></div>`;
  } else if (sh.type === 'add-core') {
    const c = state.core;
    body = `<h2>Add a core exercise</h2><p class="muted small">It's added at the end of today's workout.</p>
      <h3 class="block-h">Your ladders</h3>
      ${CORE_ORDER.map(k => { const def = E.coreLevelDef(k, c.levels[k] || 1);
        return `<div class="card row link" data-action="do-add-core" data-v="${k}">${anim(def.ex, 'thumb')}<div class="ex-title"><div class="ex-name">${CORE_SKILLS[k].name}: ${exName(def.ex)}</div><div class="ex-sub">Level ${c.levels[k] || 1} · ${def.sets} × ${def.target}${def.unit === 'sec' ? 's' : ''}</div></div><span class="chev">+</span></div>`; }).join('')}
      <h3 class="block-h">More moves</h3>
      ${CORE_EXTRAS.map(x => `<div class="card row link" data-action="do-add-core" data-v="${x.ex}">${anim(x.ex, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(x.ex)}</div><div class="ex-sub">${x.sets} × ${x.target}${x.unit === 'sec' ? 's' : ''}${x.side ? ' each side' : ''}</div></div><span class="chev">+</span></div>`).join('')}`;
  }
  return `<div class="overlay" data-action="close-sheet"></div><div class="sheet"><div class="grab"></div>${body}</div>`;
}

const restBar = () => `<div id="rest" class="rest ${rest.endAt > Date.now() ? '' : 'hidden'}"><span id="rest-t"></span><span class="muted small" id="rest-l"></span>
  <button class="btn ghost sm" data-action="rest-add">+15s</button><button class="btn ghost sm" data-action="rest-skip">Skip</button></div>`;

// ───────── render ─────────
function render() {
  let main;
  if (view.detail?.type === 'ex') main = renderExercise(view.detail.id);
  else if (view.tab === 'today') main = renderToday();
  else if (view.tab === 'history') main = renderHistory();
  else if (view.tab === 'core') main = renderCore();
  else if (view.tab === 'library') main = renderLibrary();
  else main = renderMore();
  $app.innerHTML = `<main>${main}</main>${restBar()}${tabbar()}${renderSheet()}`;
  document.body.classList.toggle('noscroll', !!view.sheet);
  if (view.tab === 'more' && !view.detail) showPersist();
  $app.querySelectorAll('[data-swipe]').forEach(el => { if (view.slide[el.dataset.swipe]) el.scrollLeft = el.scrollWidth; });
  hydrate($app);
  tickRest();
}
// swipe carousel: remember which slide is showing and update the dots
document.addEventListener('scroll', (e) => {
  const el = e.target; if (!el.dataset || !el.dataset.swipe) return;
  const on = el.scrollLeft > el.clientWidth / 2 ? 1 : 0; const key = el.dataset.swipe;
  if ((view.slide[key] || 0) === on) return;
  view.slide[key] = on;
  const dots = document.querySelector(`[data-dots="${key}"]`);
  if (dots) { dots.children[0].className = on ? '' : 'on'; dots.children[1].className = on ? 'on' : ''; dots.querySelector('em').textContent = on ? 'Muscles' : 'Swipe for muscles ›'; }
}, true);
async function showPersist() {
  const el = document.getElementById('persist'); if (!el || !navigator.storage?.persisted) return;
  const p = await navigator.storage.persisted();
  el.textContent = p ? '🔒 Storage is persistent: iOS won\'t clear it automatically.' : 'Storage not yet marked persistent: install to Home Screen and keep backups.';
}

// ───────── rest timer ─────────
function startRest(sec, label) { rest.endAt = Date.now() + sec * 1000; rest.label = label; tickRest(); }
function tickRest() {
  const el = document.getElementById('rest'); if (!el) return;
  const left = Math.ceil((rest.endAt - Date.now()) / 1000);
  if (left <= 0) { if (!el.classList.contains('hidden') && rest.endAt) { el.classList.add('hidden'); if (navigator.vibrate) navigator.vibrate(300); } return; }
  el.classList.remove('hidden');
  document.getElementById('rest-t').textContent = `Rest ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  document.getElementById('rest-l').textContent = rest.label;
}
function tickClock() {
  const el = document.getElementById('clock'); const a = E.active(state);
  if (el && a) el.textContent = clock(Date.now() - a.startedAt);
}
setInterval(() => { tickRest(); tickClock(); }, 500);

// ───────── actions ─────────
function confirmSheet(title, text, yes, fn, danger = false, alt = null) { view.sheet = { type: 'confirm', title, text, yes, fn, danger, alt }; render(); }
const findItem = (uid) => E.active(state).items.find(i => i.uid === uid);

const actions = {
  tab: (v) => { view.tab = v; view.detail = null; view.sheet = null; window.scrollTo(0, 0); },
  back: () => { view.detail = view.prevDetail || null; view.prevDetail = null; },
  start: async (v) => {
    const sess = E.buildSession(v, state);
    state.sessions.push(sess); view.openUid = null; await db.putSession(sess);
    if (state.settings.nextOverride) { state.settings.nextOverride = null; await saveMeta(); }
    window.scrollTo(0, 0);
  },
  'start-core': async () => {
    if (E.active(state)) { view.tab = 'today'; return; }
    const sess = E.buildCoreSession(state);
    state.sessions.push(sess); view.openUid = null; await db.putSession(sess);
    view.tab = 'today'; view.detail = null; window.scrollTo(0, 0);
  },
  'add-core': () => { view.sheet = { type: 'add-core' }; },
  'do-add-core': (v) => {
    const a = E.active(state); if (!a) return;
    const it = E.addedCoreItem(v, state); a.items.push(it);
    view.sheet = null; view.openUid = it.uid; view.tab = 'today'; view.detail = null; saveActiveSoon();
    setTimeout(() => document.querySelector(`[data-uid="${it.uid}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  },
  toggle: (_, el) => { const u = el.dataset.uid; view.openUid = view.openUid === u ? '__none' : u; },
  'warm-machine': (v) => { E.active(state).warmup.exId = v; saveActiveSoon(); },
  'warm-done': () => { const w = E.active(state).warmup; w.done = !w.done; if (w.done) view.openUid = E.active(state).items[0]?.uid; saveActiveSoon(); },
  'set-done': (_, el) => {
    const it = findItem(el.dataset.uid); const st = it.sets[+el.dataset.i];
    st.done = !st.done;
    if (st.done) {
      // carry the weight you actually used into the following empty / untouched sets
      for (let j = +el.dataset.i + 1; j < it.sets.length; j++) {
        const nx = it.sets[j];
        if (!nx.done && (nx.w === '' || nx.w === it.target.w)) nx.w = st.w;
      }
      const more = it.sets.some(x => !x.done);
      startRest(it.rest || 90, more ? `next: set ${it.sets.findIndex(x => !x.done) + 1}` : 'next exercise');
      if (!more) { const a = E.active(state); const nx = a.items.find(i => i.sets.some(x => !x.done)); if (nx) view.openUid = nx.uid; }
    }
    saveActiveSoon();
  },
  'add-set': (_, el) => { const it = findItem(el.dataset.uid); const l = it.sets[it.sets.length - 1]; it.sets.push({ w: l.w, r: l.r, done: false }); saveActiveSoon(); },
  'rm-set': (_, el) => { const it = findItem(el.dataset.uid); it.sets.pop(); saveActiveSoon(); },
  info: (v) => { view.sheet = { type: 'info', id: v }; },
  swap: (_, el) => { view.sheet = { type: 'swap', uid: el.dataset.uid }; },
  'do-swap': (v) => {
    const a = E.active(state); const idx = a.items.findIndex(i => i.uid === view.sheet.uid);
    a.items[idx] = E.swapItem(a.items[idx], v, state); view.openUid = a.items[idx].uid; view.sheet = null; saveActiveSoon();
  },
  'exclude-swap': async (v) => {
    if (!state.settings.excluded.includes(v)) state.settings.excluded.push(v);
    await saveMeta();
    const a = E.active(state); const idx = a.items.findIndex(i => i.uid === view.sheet.uid);
    const alt = E.alternatives(a.items[idx], state).find(id => !state.settings.excluded.includes(id));
    if (alt) a.items[idx] = E.swapItem(a.items[idx], alt, state);
    view.sheet = null; saveActiveSoon();
  },
  exclude: async (v) => {
    const ex = state.settings.excluded; const i = ex.indexOf(v);
    if (i >= 0) ex.splice(i, 1); else ex.push(v);
    await saveMeta();
  },
  easy: (_, el) => {
    const a = E.active(state); const idx = a.items.findIndex(i => i.uid === el.dataset.uid);
    const fresh = E.coreItem(a.items[idx].coreSkill, state, true); fresh.uid = a.items[idx].uid;
    a.items[idx] = fresh; saveActiveSoon();
  },
  finish: () => {
    const a = E.active(state); const left = a.items.reduce((n, i) => n + i.sets.filter(x => !x.done).length, 0);
    confirmSheet('Finish workout?', `${clock(Date.now() - a.startedAt)} so far. ${left ? `${left} set(s) are not ticked. They'll be saved as skipped, and that's fine.` : 'Great work. Save this session?'}`, 'Save workout', async () => {
      const events = E.finishSession(a, state);
      await db.putSession(a); await saveMeta();
      view.summary = { sess: a, events }; view.openUid = null; rest.endAt = 0; window.scrollTo(0, 0);
    }, false, { label: 'Discard, don\'t save', fn: () => actions.discard() });
  },
  // Only ever deletes the workout that is in progress right now; finished sessions are never touched here.
  discard: () => confirmSheet('Discard this workout?', 'Nothing from this session will be saved. Your earlier workouts stay as they are.', 'Discard workout', async () => {
    const a = E.active(state); if (!a) return;
    state.sessions = state.sessions.filter(s => s !== a); await db.deleteSession(a.id); view.openUid = null; view.slide = {}; rest.endAt = 0;
  }, true),
  'close-summary': () => { view.summary = null; },
  'hist-mode': (v) => { view.histMode = v; },
  sess: (v) => { view.detail = { type: 'session', id: v }; window.scrollTo(0, 0); },
  ex: (v) => { view.prevDetail = view.detail; view.detail = { type: 'ex', id: v }; view.sheet = null; window.scrollTo(0, 0); },
  'del-sess': (v) => confirmSheet('Delete session?', 'This removes it from your history permanently.', 'Delete', async () => {
    state.sessions = state.sessions.filter(s => s.id !== v); await db.deleteSession(v); view.detail = null;
  }, true),
  'lib-group': (v) => { view.libGroup = v; },
  'look-theme': async (v) => { state.settings.theme = v; applyLook(state.settings); await saveMeta(); },
  'look-font': async (v) => { state.settings.font = v; applyLook(state.settings); await saveMeta(); },
  override: async (v) => { state.settings.nextOverride = v === 'auto' ? null : v; await saveMeta(); },
  export: async () => {
    const data = { app: 'gymapp', version: 1, exportedAt: new Date().toISOString(), sessions: state.sessions, settings: state.settings, core: state.core, notes: state.notes };
    const name = `gym-backup-${E.localDay()}.json`;
    const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Gym backup' });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); }
      state.settings.lastBackup = new Date().toISOString(); await saveMeta();
    } catch (_) { /* user cancelled share */ }
  },
  reset: () => confirmSheet('Erase everything?', 'All sessions, core levels and notes will be deleted from this phone. Export a backup first if unsure.', 'Erase all', async () => {
    await db.clearAll(); location.reload();
  }, true),
  'rest-add': () => { rest.endAt += 15000; },
  'rest-skip': () => { rest.endAt = 0; document.getElementById('rest')?.classList.add('hidden'); },
  'close-sheet': () => { view.sheet = null; },
  'confirm-yes': async () => { const fn = view.sheet.fn; view.sheet = null; await fn(); },
  'confirm-alt': async () => { const fn = view.sheet.alt.fn; view.sheet = null; await fn(); },
};

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT') return;
  const fn = actions[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  await fn(el.dataset.v, el);
  if (!['rest-add', 'rest-skip'].includes(el.dataset.action)) render();
});

document.addEventListener('input', (e) => {
  const el = e.target; const f = el.dataset.field;
  if (!f) return;
  if (f === 'w' || f === 'r') { const it = findItem(el.dataset.uid); it.sets[+el.dataset.i][f] = el.value === '' ? '' : +el.value; saveActiveSoon(); }
  else if (f === 'warm-min') { E.active(state).warmup.minutes = +el.value || 0; saveActiveSoon(); }
  else if (f === 'note') { const v = el.value.trim(); if (v) state.notes[el.dataset.v] = v; else delete state.notes[el.dataset.v]; clearTimeout(el._t); el._t = setTimeout(saveMeta, 400); }
  else if (f === 'search') {
    const q = el.value.toLowerCase().trim();
    document.querySelectorAll('#liblist [data-name]').forEach(c => { c.style.display = !q || c.dataset.name.includes(q) ? '' : 'none'; });
  }
});
document.addEventListener('focusin', (e) => { if (e.target.classList?.contains('num')) setTimeout(() => e.target.select(), 0); });
document.addEventListener('change', async (e) => {
  if (e.target.dataset.field !== 'import') return;
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = E.validateBackup(JSON.parse(await file.text()));
    confirmSheet('Import backup?', `This replaces the data on this phone with the backup from ${fmtDate(data.exportedAt)} (${data.sessions.length} sessions). If you're not sure, export a backup of the current data first.`, 'Import', async () => {
      try { await db.replaceAll(data); }
      catch (err) { alert('Could not import, your data was not changed: ' + err.message); return; }
      await load();
    });
  } catch (err) { alert('Could not import, your data was not changed: ' + err.message); }
  finally { e.target.value = ''; }
});

// ───────── boot ─────────
await load();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
