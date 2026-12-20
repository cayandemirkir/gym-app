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
const view = { tab: 'today', detail: null, openUid: null, sheet: null, summary: null, libGroup: 'All', histMode: 'sessions', slide: {}, histOpen: {}, cal: null, calDay: null, coreDraft: null, toast: null };
const rest = { endAt: 0, label: '' };
const hold = { endAt: 0, secs: 0, uid: null, startAt: 0 }; // countdown timer for timed holds (plank etc.)
const $app = document.getElementById('app');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(iso).toLocaleDateString('en-GB', opts);
const fmtTime = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, sec) % 60).padStart(2, '0')}`;
/** "52 min · ~310 kcal" for a finished session (old sessions without times show what they have). */
function timeKcal(s) {
  const m = E.sessionMinutes(s); const k = E.sessionCalories(s, state.settings.profile);
  return [m != null ? `${m} min` : '', k ? `~${k} kcal` : ''].filter(Boolean).join(' · ');
}
const exName = (id) => (EX[id] ? EX[id].name : id);
const tplLabel = (key) => (E.isCoreOnly({ template: key }) ? TEMPLATES[key].name : `${key} · ${TEMPLATES[key]?.name || ''}`);

async function load() {
  state.sessions = await db.allSessions();
  state.settings = { ...E.DEFAULT_SETTINGS(), ...(await db.get('settings', {})) };
  state.core = E.mergeCore(await db.get('core', {}));
  state.notes = await db.get('notes', {});
  if (!FONTS.some(f => f.id === state.settings.font)) state.settings.font = 'sf'; // a font that was removed → iPhone font
  if (!THEMES.some(t => t.id === state.settings.theme)) state.settings.theme = 'ember'; // a theme that was removed → Ember
  state.settings.profile = { ...E.DEFAULT_PROFILE(), ...(state.settings.profile || {}) };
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
    <div class="pick">Or choose: ${ROTATION.map(k => `<button class="pill ${k === next ? 'on' : ''}" data-action="start" data-v="${k}">${k} · ${TEMPLATES[k].name}</button>`).join('')}</div>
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
      ${state.notes[it.exId] ? `<div class="setup">📝 My note: ${esc(state.notes[it.exId])}</div>` : ''}
      ${lastLine(it.exId, s.id)}
      ${setsTable(it, hasW)}
      <div class="actions"><button class="btn ghost sm" data-action="add-set" data-uid="${it.uid}">+ Set</button>
        ${it.sets.length > 1 ? `<button class="btn ghost sm" data-action="rm-set" data-uid="${it.uid}">− Set</button>` : ''}</div>
      ${it.block === 'core' ? '<p class="muted small">Every finished set counts. Stopping a hold early is fine: write the seconds you did.</p>' : ''}
    </div>` : ''}
  </div>`;
}

function setsTable(it, hasW) {
  const unitLbl = it.unit === 'sec' ? 'sec' : 'reps';
  return `${it.unit === 'sec' ? holdBox(it) : ''}
    <table class="sets"><thead><tr><th>Set</th>${hasW ? '<th>kg</th>' : ''}<th>${unitLbl}</th><th></th></tr></thead><tbody>
    ${it.sets.map((st, i) => `<tr class="${st.done ? 'done' : ''}"><td>${i + 1}</td>
      ${hasW ? `<td><input type="number" inputmode="decimal" step="0.25" class="num" data-field="w" data-uid="${it.uid}" data-i="${i}" value="${st.w}" placeholder="kg"></td>` : ''}
      <td><input type="number" inputmode="numeric" class="num" data-field="r" data-uid="${it.uid}" data-i="${i}" value="${st.r}"></td>
      <td><button class="setbtn ${st.done ? 'on' : ''}" data-action="set-done" data-uid="${it.uid}" data-i="${i}">✓</button></td></tr>`).join('')}
    </tbody></table>`;
}
/** Countdown for timed holds: pick 30 s, 45 s or 1 min; when it reaches 0 the next set is ticked with that time. */
function holdBox(it) {
  const running = hold.endAt > Date.now() && hold.uid === it.uid;
  if (running) return `<div class="hold run"><div><div class="muted small">Hold · set ${it.sets.findIndex(x => !x.done) + 1}</div><b id="hold-t">${mmss(Math.ceil((hold.endAt - Date.now()) / 1000))}</b></div>
    <button class="btn ghost sm" data-action="hold-stop">Stop &amp; log</button><button class="btn ghost sm" data-action="hold-cancel">✕</button></div>`;
  const next = it.sets.findIndex(x => !x.done);
  if (next < 0) return '';
  return `<div class="hold"><span class="muted small">Timer for set ${next + 1}</span><div class="hold-btns">${[30, 45, 60].map(n => `<button class="btn sm" data-action="hold" data-uid="${it.uid}" data-v="${n}">${n === 60 ? '1 min' : n + ' s'}</button>`).join('')}</div></div>`;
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
  <section class="card stats"><div><b>${E.sessionMinutes(sess) ?? '–'}</b><span>min</span></div><div><b>~${E.sessionCalories(sess, state.settings.profile) ?? '–'}</b><span>kcal burned</span></div><div><b>${st.sets}</b><span>sets</span></div></section>
  ${sess.endedAt ? `<p class="muted small center">${fmtTime(sess.startedAt)} → ${fmtTime(sess.endedAt)} · calories are an estimate for ${state.settings.profile.weightKg} kg</p>` : ''}
  ${events.length ? `<section class="card"><h3>Wins</h3><ul class="wins">${events.map(e => `<li>${e.type === 'pr' ? '🏆' : e.type === 'level' ? '⬆️' : '🏅'} ${esc(e.text)}</li>`).join('')}</ul></section>` : ''}
  <section class="card"><p>Next up: <b>${E.nextTemplate(state)} · ${TEMPLATES[E.nextTemplate(state)].name}</b>. Rest well, drink your protein shake. 💪</p></section>
  <button class="btn big" data-action="close-summary">Done</button>`;
}

// ───────── HISTORY ─────────
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayKey = (d) => E.localDay(d);
function sessRow(s) {
  const st = E.sessionStats(s);
  return `<div class="card row link" data-action="sess" data-v="${s.id}">
    <div class="badge-l ${E.isCoreOnly(s) ? 'core' : ''}">${E.isCoreOnly(s) ? '◎' : s.template}</div><div class="ex-title"><div class="ex-name">${TEMPLATES[s.template]?.name || s.template}</div>
    <div class="ex-sub">${fmtDate(s.date)} · ${[timeKcal(s), `${st.sets} sets`].filter(Boolean).join(' · ')}</div></div><span class="chev">›</span></div>`;
}
function calendar(d) {
  const now = new Date();
  const cal = view.cal || (view.cal = { y: now.getFullYear(), m: now.getMonth() });
  const byDay = {};
  for (const s of d) (byDay[dayKey(new Date(s.date))] ||= []).push(s);
  const first = new Date(cal.y, cal.m, 1); const lead = (first.getDay() + 6) % 7; const days = new Date(cal.y, cal.m + 1, 0).getDate();
  const today = dayKey(now);
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let n = 1; n <= days; n++) {
    const k = dayKey(new Date(cal.y, cal.m, n)); const list = byDay[k] || [];
    cells += `<button class="day ${list.length ? 'has' : ''} ${k === today ? 'today' : ''} ${k === view.calDay ? 'sel' : ''}" ${list.length ? `data-action="cal-day" data-v="${k}"` : 'disabled'}>
      <span>${n}</span>${list.length ? `<i class="${list.every(E.isCoreOnly) ? 'core' : ''}"></i>` : ''}</button>`;
  }
  const count = Object.keys(byDay).filter(k => k.startsWith(`${cal.y}-${String(cal.m + 1).padStart(2, '0')}`)).length;
  const picked = view.calDay && byDay[view.calDay];
  return `<section class="card cal">
    <div class="cal-head"><button class="btn ghost sm" data-action="cal-move" data-v="-1" aria-label="Previous month">‹</button>
      <div><b>${MONTHS[cal.m]} ${cal.y}</b><div class="muted small">${count} training day${count === 1 ? '' : 's'}</div></div>
      <button class="btn ghost sm" data-action="cal-move" data-v="1" aria-label="Next month">›</button></div>
    <div class="cal-grid">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<em>${x}</em>`).join('')}${cells}</div>
  </section>
  ${picked ? `<h2 class="block-h">${fmtDate(view.calDay + 'T12:00:00', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${picked.map(sessRow).join('')}` : ''}`;
}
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
  // Group by year → month. This month (and year) start open, older ones start closed.
  const now = new Date(); const curY = now.getFullYear(); const curM = now.getMonth();
  const years = new Map();
  for (const s of d) { const t = new Date(s.date); const y = t.getFullYear(), m = t.getMonth();
    if (!years.has(y)) years.set(y, new Map()); const ms = years.get(y); if (!ms.has(m)) ms.set(m, []); ms.get(m).push(s); }
  const isOpen = (key, def) => (key in view.histOpen ? view.histOpen[key] : def);
  const groups = [...years].map(([y, ms]) => {
    const n = [...ms.values()].reduce((a, l) => a + l.length, 0);
    const months = [...ms].map(([m, list]) => { const key = `${y}-${m}`;
      return `<details class="grp month" data-grp="${key}" ${isOpen(key, y === curY && m === curM) ? 'open' : ''}>
        <summary><span>${MONTHS[m]}</span><span class="muted small">${list.length} workout${list.length === 1 ? '' : 's'}</span></summary>${list.map(sessRow).join('')}</details>`; }).join('');
    return `<details class="grp year" data-grp="${y}" ${isOpen(String(y), y === curY) ? 'open' : ''}><summary><span>${y}</span><span class="muted small">${n} workout${n === 1 ? '' : 's'}</span></summary>${months}</details>`;
  }).join('');
  return `<header class="top"><h1>History</h1></header>${toggle}${calendar(d)}
    <details class="grp all" data-grp="all" ${isOpen('all', true) ? 'open' : ''}><summary><span>All workouts</span><span class="muted small">${d.length} total</span></summary>${groups}</details>`;
}
function renderSessionDetail(id) {
  const s = state.sessions.find(x => x.id === id);
  if (!s) { view.detail = null; return renderHistory(); }
  return `<header class="top row"><button class="btn ghost sm" data-action="back">‹ Back</button><div class="sub">${fmtDate(s.date)}</div></header>
  <h1 class="pad">${tplLabel(s.template)}</h1>
  ${timeKcal(s) ? `<div class="pad muted">${s.endedAt ? `${fmtTime(s.startedAt)} → ${fmtTime(s.endedAt)} · ` : ''}${timeKcal(s)}</div>` : ''}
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
  <section class="card"><h3>My notes</h3><p class="muted small">Anything you want to remember for this exercise next time, like the seat height or pin number on the machine. It shows up inside your workout.</p>
    <textarea data-field="note" data-v="${id}" placeholder="e.g. seat 4, back pad 2, use the left machine">${esc(state.notes[id] || '')}</textarea></section>
  <section class="card"><h3>Progress <span class="muted small">${isTime ? '(best set)' : '(estimated 1-rep max)'}</span></h3>${lineChart(points, { unit: ex.unit === 'sec' ? 's' : isTime ? 'min' : 'kg' })}</section>
  ${h.length ? `<section class="card"><h3>All sessions</h3>${h.slice().reverse().map(x => `<div class="last-row"><span>${fmtDate(x.date, { day: 'numeric', month: 'short', year: '2-digit' })}</span><span>${x.sets.map(s => (+s.w ? `${+s.w}×` : '') + s.r).join(' · ')}</span></div>`).join('')}</section>` : ''}
  <button class="btn ${excluded ? '' : 'ghost'}" data-action="exclude" data-v="${id}">${excluded ? '✓ Marked as not in my gym (tap to restore)' : 'Not available in my gym'}</button>`;
}

// ───────── CORE ─────────
function renderCore() {
  if (view.detail?.type === 'core') return renderCoreLog();
  const c = state.core;
  const a = E.active(state);
  const badges = [1, 5, 10, 25, 50, 100];
  const today = E.localDay();
  const doneToday = new Set(E.done(state).filter(s => E.localDay(new Date(s.date)) === today).flatMap(s => s.items.filter(i => i.block === 'core' && i.sets.some(x => x.done)).map(i => i.exId)));
  const tick = (ex) => (doneToday.has(ex) ? '<span class="tag ok">✓ today</span>' : '');
  return `<header class="top"><h1>Core</h1><div class="sub">Tap any exercise to do it and log it.</div></header>
  <section class="card core-how"><ol class="steps">
    <li><b>Pick an exercise</b> below and open it.</li>
    <li>Do your sets and enter the reps${''} (or use the <b>timer</b> for holds like the plank).</li>
    <li>Tap <b>Log</b>. It's saved in ${a ? "the workout you're doing now" : "today's workout, or as a new core session in History if you haven't trained today"}.</li></ol></section>
  <section class="card stats"><div><b>${c.streak}</b><span>streak</span></div><div><b>${c.best}</b><span>best streak</span></div><div><b>${c.coreSessions}</b><span>core sessions</span></div></section>
  <h2 class="block-h">Skill ladders</h2>
  ${CORE_ORDER.map(k => { const sk = CORE_SKILLS[k]; const lvl = c.levels[k] || 1; const def = E.coreLevelDef(k, lvl);
    return `<section class="card core-skill link" data-action="core-open" data-v="${k}"><div class="row"><div><h3>${sk.name} ${tick(def.ex)}</h3><div class="muted small">${sk.why}</div></div><div class="lvl">L${lvl}</div></div>
    <div class="dots">${sk.levels.map((_, i) => `<span class="${i < lvl ? 'on' : ''}"></span>`).join('')}</div>
    <div class="row">${anim(def.ex, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(def.ex)}</div>
      <div class="ex-sub">${def.sets} × ${def.target}${def.unit === 'sec' ? 's' : ''}${def.side ? ' each side' : ''} · ${lvl >= sk.levels.length ? 'Top level 🏆' : `${c.wins[k] || 0}/2 wins to next level`}</div></div><span class="chev">›</span></div></section>`; }).join('')}
  <h2 class="block-h">More core moves</h2>
  <section class="card"><p class="muted small">Free choice: no levels, just log what you do.</p>
  ${CORE_EXTRAS.map(x => `<div class="row extra link" data-action="core-open" data-v="${x.ex}">${anim(x.ex, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(x.ex)} ${tick(x.ex)}</div>
    <div class="ex-sub">${x.sets} × ${x.target}${x.unit === 'sec' ? 's' : ''}${x.side ? ' each side' : ''}</div></div><span class="chev">›</span></div>`).join('')}
  </section>
  <section class="card"><h3>How the ladder works</h3><ul class="tips">
    <li>Each skill starts at an easy level 1.</li>
    <li>Hit the target in <b>2 sessions in a row</b> and the next level unlocks.</li>
    <li>You never get moved down. A shorter hold is never a failure: log what you did.</li></ul></section>
  <section class="card"><h3>Badges</h3><div class="badges">${badges.map(n => `<div class="bdg ${c.badges.includes('core' + n) ? 'on' : ''}"><b>${n}</b><span>core sessions</span></div>`).join('')}</div></section>`;
}

/** One core exercise: enter today's sets (weight only where it applies, timer for holds), then Log. */
function renderCoreLog() {
  const dr = view.coreDraft; const it = dr.item; const ex = EX[it.exId];
  const skill = CORE_SKILLS[dr.key];
  const hasW = ex.inc > 0;
  const a = E.active(state);
  const doneN = it.sets.filter(x => x.done).length;
  return `<header class="top row"><button class="btn ghost sm" data-action="core-close">‹ Core</button><div class="sub">${skill ? `${skill.name} · Level ${it.coreLevel}` : 'Extra core move'}</div></header>
  <h1 class="pad">${ex.name}</h1>
  <div class="pad muted">${it.sets.length} × ${it.target.r}${it.unit === 'sec' ? ' s' : ''}${it.side ? ' each side' : ''}${hasW ? ' · add weight if you use one' : ''}</div>
  <section class="card core-media">${swipeMedia(it.exId, 'core-' + it.exId)}
    <ul class="tips compact">${ex.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
  <h2 class="block-h">Your sets today</h2>
  <section class="card">
    ${state.notes[it.exId] ? `<div class="setup">📝 My note: ${esc(state.notes[it.exId])}</div>` : ''}
    ${lastLine(it.exId)}
    ${setsTable(it, hasW)}
    <div class="actions"><button class="btn ghost sm" data-action="add-set" data-uid="${it.uid}">+ Set</button>
      ${it.sets.length > 1 ? `<button class="btn ghost sm" data-action="rm-set" data-uid="${it.uid}">− Set</button>` : ''}</div>
    <p class="muted small">Tick ✓ for each set you did. Change the number first if you did more or less.</p>
  </section>
  <button class="btn big" data-action="core-log" ${doneN ? '' : 'disabled'}>${doneN ? `Log ${doneN} set${doneN === 1 ? '' : 's'}` : 'Tick a set to log it'}</button>
  <p class="muted small center">${a ? "Goes into the workout you're doing now." : "Saved to today's workout in History (a new core session if you haven't trained today)."}</p>`;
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
      <span><span class="fname">${f.name}</span>${f.note ? `<span class="fnote">${f.note}</span>` : ''}<br><span class="fsample">Chest Press · 3 × 10 · 42.5 kg</span></span><span class="fbig">Aa 12</span></button>`).join('')}
  </section>
  <section class="card"><h3>Me</h3><p class="muted small">Used only to estimate calories. Stays on this phone.</p>
    <div class="prof">
      <label>Age<input type="number" inputmode="numeric" class="num" data-field="prof" data-k="age" value="${s.profile.age}"></label>
      <label>Height (cm)<input type="number" inputmode="numeric" class="num" data-field="prof" data-k="heightCm" value="${s.profile.heightCm}"></label>
      <label>Weight (kg)<input type="number" inputmode="decimal" step="0.1" class="num" data-field="prof" data-k="weightKg" value="${s.profile.weightKg}"></label>
      <label>Sex<select data-field="prof" data-k="sex">${[['', 'Not set'], ['m', 'Male'], ['f', 'Female']].map(([v, l]) => `<option value="${v}" ${s.profile.sex === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
    <p class="muted small">Calories = activity MET (2024 Compendium: weight training 3.5, core 2.8, cardio warm-up 4–9) × your resting burn × minutes. With sex set, resting burn uses the Harris-Benedict formula with your age and height.</p>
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
  else if (view.detail?.type === 'core') main = renderCore();
  else if (view.tab === 'today') main = renderToday();
  else if (view.tab === 'history') main = renderHistory();
  else if (view.tab === 'core') main = renderCore();
  else if (view.tab === 'library') main = renderLibrary();
  else main = renderMore();
  $app.innerHTML = `<main>${main}</main>${restBar()}${tabbar()}${renderSheet()}<div id="toast" class="toast ${view.toast ? 'show' : ''}">${esc(view.toast || '')}</div>`;
  document.body.classList.toggle('noscroll', !!view.sheet);
  if (view.tab === 'more' && !view.detail) showPersist();
  $app.querySelectorAll('[data-swipe]').forEach(el => { if (view.slide[el.dataset.swipe]) el.scrollLeft = el.scrollWidth; });
  hydrate($app);
  tickRest();
}
function toast(msg) { view.toast = msg; clearTimeout(toast._t); toast._t = setTimeout(() => { view.toast = null; document.getElementById('toast')?.classList.remove('show'); }, 3500); }
// History groups remember whether you opened or closed them
document.addEventListener('toggle', (e) => { const g = e.target.dataset?.grp; if (g) view.histOpen[g] = e.target.open; }, true);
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
function tickHold() {
  if (!hold.endAt) return;
  const left = Math.ceil((hold.endAt - Date.now()) / 1000);
  const el = document.getElementById('hold-t'); if (el) el.textContent = mmss(left);
  if (left <= 0) { logHold(hold.secs); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); render(); }
}
/** Ticks the next open set of the timed exercise with the seconds held. */
function logHold(secs) {
  const it = findItem(hold.uid); hold.endAt = 0; hold.uid = null;
  if (!it) return;
  const st = it.sets.find(x => !x.done); if (!st) return;
  st.r = secs; st.done = true;
  if (it.sets.some(x => !x.done)) startRest(it.rest || 60, 'next hold');
  saveActiveSoon();
}
setInterval(() => { tickRest(); tickHold(); }, 250);

// ───────── actions ─────────
function confirmSheet(title, text, yes, fn, danger = false, alt = null) { view.sheet = { type: 'confirm', title, text, yes, fn, danger, alt }; render(); }
const findItem = (uid) => (view.coreDraft?.item.uid === uid ? view.coreDraft.item : E.active(state)?.items.find(i => i.uid === uid));

const actions = {
  tab: (v) => { view.tab = v; view.detail = null; view.sheet = null; view.coreDraft = null; window.scrollTo(0, 0); },
  back: () => { view.detail = view.prevDetail || null; view.prevDetail = null; },
  start: async (v) => {
    const sess = E.buildSession(v, state);
    state.sessions.push(sess); view.openUid = null; await db.putSession(sess);
    if (state.settings.nextOverride) { state.settings.nextOverride = null; await saveMeta(); }
    window.scrollTo(0, 0);
  },
  'core-open': (v) => {
    view.coreDraft = { key: v, item: E.addedCoreItem(v, state), startedAt: Date.now() };
    view.detail = { type: 'core' }; window.scrollTo(0, 0);
  },
  'core-close': () => { view.coreDraft = null; view.detail = null; hold.endAt = 0; },
  'core-log': async () => {
    const dr = view.coreDraft; if (!dr) return;
    if (hold.uid === dr.item.uid) hold.endAt = 0;
    const res = E.logCoreItem(dr.item, state, dr.startedAt);
    if (res.where === 'active') saveActiveSoon(); else await db.putSession(res.session);
    await saveMeta();
    view.coreDraft = null; view.detail = null;
    const lvl = res.events.find(e => e.type === 'level');
    toast(`${exName(dr.item.exId)} logged ${res.where === 'active' ? 'in your workout' : res.where === 'today' ? "in today's workout" : 'as a new core session'} ✓${lvl ? ' · ' + lvl.text : ''}`);
  },
  hold: (v, el) => { hold.secs = +v; hold.uid = el.dataset.uid; hold.startAt = Date.now(); hold.endAt = Date.now() + hold.secs * 1000; rest.endAt = 0; },
  'hold-stop': () => { const secs = Math.round((Date.now() - hold.startAt) / 1000); if (secs >= 3) logHold(Math.min(secs, hold.secs)); else { hold.endAt = 0; hold.uid = null; } },
  'hold-cancel': () => { hold.endAt = 0; hold.uid = null; },
  'cal-move': (v) => { const c = view.cal; const d = new Date(c.y, c.m + +v, 1); view.cal = { y: d.getFullYear(), m: d.getMonth() }; view.calDay = null; },
  'cal-day': (v) => {
    const list = E.done(state).filter(s => E.localDay(new Date(s.date)) === v);
    if (list.length === 1) { view.detail = { type: 'session', id: list[0].id }; window.scrollTo(0, 0); } else view.calDay = view.calDay === v ? null : v;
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
      if (!more && !view.coreDraft) { const a = E.active(state); const nx = a?.items.find(i => i.sets.some(x => !x.done)); if (nx) view.openUid = nx.uid; }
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
    confirmSheet('Finish workout?', `${left ? `${left} set(s) are not ticked. They'll be saved as skipped, and that's fine.` : 'Great work. Save this session?'}`, 'Save workout', async () => {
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
  else if (f === 'prof') {
    const k = el.dataset.k; state.settings.profile[k] = k === 'sex' ? el.value : (el.value === '' ? '' : +el.value);
    clearTimeout(el._t); el._t = setTimeout(saveMeta, 400);
  }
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
