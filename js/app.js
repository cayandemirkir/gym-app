import { db } from './db.js';
import { EX, EXERCISES, GROUPS, BODYWEIGHT, BODY_ONLY } from './data/exercises.js';
import { TEMPLATES, ROTATION, CORE_SKILLS, CORE_ORDER, CORE_EXTRAS, SHOULDER_PREP, WARMUP_MACHINES, STRETCHES, FOCUS_AREAS, DURATIONS } from './data/program.js';
import * as E from './engine.js';
import { AREAS } from './data/joints.js';
import { flowNext, flowGap } from './extras.js';
import { extrasTab, allTimed, movesDone, timedCount, kindName, isSteady, planName, planKind } from './extrasview.js';
import { GUIDE } from './data/guide.js';
import * as BP from './bodyplan.js';
import * as B from './body.js';
import * as F from './focus.js';
import * as C from './coach.js';
import { HOLD_DAYS, BREAK_DAYS } from './target.js';
import * as P from './progress.js';
import { finishPages } from './finish.js';
import { cleanList } from './outdoor.js';
import { activityTab } from './outdoorview.js';
import * as S from './strava.js';
import { muscleMap, muscleLegend, bodyMap, MUSCLE_NAMES } from './musclemap.js';
import { HAS_3D, use3d, preview3d, still3d, savePreviews, hydrate3d } from './player3d.js';
import { THEMES, FONTS, applyLook } from './theme.js';
import { lineChart, miniLine, barChart, readChart } from './chart.js';
import { t, tDyn, setLang, LANGS, locale } from './i18n.js';
import * as sound from './sound.js';

// ───────── state ─────────
const state = { sessions: [], settings: E.DEFAULT_SETTINGS(), core: E.DEFAULT_CORE(), notes: {}, acts: [], strava: null, stravaActs: S.EMPTY() };
const view = { tab: 'today', detail: null, openUid: null, sheet: null, summary: null, libGroup: 'All', histMode: 'progress', weekStat: 'workouts', exStat: 'value', exRange: 0, slide: {}, histOpen: {}, cal: null, coreDraft: null, toast: null, patDraft: null, sel: null, pr: null, bodyWeek: 0, bodyMode: 'worked', metric: 'weight', histAll: false, histGroup: 'All', scrolls: [], edit: null };
const rest = { endAt: 0, label: '', total: 0, said: 0 };
// Timer for timed exercises (plank, carries…): phase 'count' = 3-2-1, phase 'run' = counting down the chosen time.
const hold = { uid: null, phase: null, secs: 0, countEnd: 0, startAt: 0, endAt: 0, shown: 0 };
const $app = document.getElementById('app');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(iso).toLocaleDateString(locale(), opts);
const fmtTime = (ms) => new Date(ms).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
const mmss = (sec) => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const monthName = (y, m) => new Date(y, m, 1).toLocaleDateString(locale(), { month: 'long' });
/** "52 min · ~310 kcal" for a finished session (old sessions without times show what they have). */
function timeKcal(s) {
  const m = E.sessionMinutes(s); const k = E.sessionCalories(s, state.settings.profile);
  return [m != null ? `${m} ${t('min')}` : '', k ? `~${k} kcal` : ''].filter(Boolean).join(' · ');
}
const exName = (id) => (EX[id] ? EX[id].name : id);
// With a focus area other than core, "Legs + Core" reads "Legs + Biceps" (the core slots become that area).
const tplName = (key) => {
  const n = TEMPLATES[key]?.name || planName(key) || key;
  if (ROTATION.includes(key) && / \+ Core$/.test(n) && E.focusOf(state) !== 'core') return `${t(n.replace(/ \+ Core$/, ''))} + ${t(FOCUS_AREAS[E.focusOf(state)].name)}`;
  return t(n);
};
const tplLabel = (key) => (E.isCoreOnly({ template: key }) ? tplName(key) : `${key} · ${tplName(key)}`);
// "Good morning, Çayan" by the time of day. The name is set in Settings → Me (empty = no name).
const userName = () => (typeof state.settings.name === 'string' ? state.settings.name.trim() : 'Çayan');
const greeting = () => {
  const h = new Date().getHours();
  const g = h >= 5 && h < 12 ? t('Good morning') : h >= 12 && h < 18 ? t('Good afternoon') : t('Good evening');
  const n = userName(); return n ? `${g}, ${esc(n)}` : g;
};
const plural = (n, one, many) => t(n === 1 ? one : many, { n });
const infoBtn = (k) => `<button class="info-i" data-action="tip" data-v="${k}" aria-label="${t('More info')}">i</button>`;
const unitS = (it) => (it.unit === 'sec' ? 's' : '');
const sideTxt = (it) => (it.side ? ' ' + t('each side') : '');
const focusKey = () => E.focusOf(state);
const focusName = (k = focusKey()) => t(FOCUS_AREAS[k]?.name || 'Core');

async function load() {
  state.sessions = await db.allSessions();
  const saved = (await db.get('settings', {})) || {};
  state.settings = { ...E.DEFAULT_SETTINGS(), ...saved };
  state.core = E.mergeCore(await db.get('core', {}));
  state.notes = await db.get('notes', {});
  state.acts = cleanList(await db.get('activities', []));
  state.strava = await db.get('strava', null);
  const kept = await db.get('stravaActs', null); state.stravaActs = S.fresh(kept);
  if (kept && state.stravaActs !== kept) await db.set('stravaActs', state.stravaActs); // Strava: nothing older than 7 days stays
  if (!FONTS.some(f => f.id === state.settings.font)) state.settings.font = 'sf'; // a font that was removed → iPhone font
  if (!THEMES.some(x => x.id === state.settings.theme)) state.settings.theme = 'sand'; // a theme that was removed → Sand
  // Dec 2026: Sand became the default look. Switch once; a theme you pick later stays.
  let lookChanged = false;
  if (state.settings.lookV !== 2) { state.settings.theme = 'sand'; state.settings.lookV = 2; lookChanged = true; }
  state.settings.profile = { ...E.DEFAULT_PROFILE(), ...(state.settings.profile || {}) };
  state.settings.rest = { ...E.DEFAULT_REST(), ...(state.settings.rest || {}) };
  if (!LANGS.some(l => l.id === state.settings.lang)) state.settings.lang = 'en';
  setLang(state.settings.lang);
  sound.setEnabled(state.settings.sound !== false);
  applyLook(state.settings);
  if (lookChanged || !(await db.get('settings'))) await saveMeta();
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (_) {} }
}
async function saveMeta() {
  await db.set('settings', state.settings);
  await db.set('core', state.core);
  await db.set('notes', state.notes);
}
/** Runs, rides and walks: saved first, shown only when that worked. */
async function saveActs(list) { await db.set('activities', list); state.acts = list; }
let saveTimer;
function saveActiveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { const a = E.active(state); if (a) db.putSession(a); }, 250);
}

// ───────── keep the screen on during a workout (Screen Wake Lock API) ─────────
let wakeLock = null; let wakePending = false;
const wantAwake = () => state.settings.keepAwake !== false && !!(E.active(state) || hold.uid || view.coreDraft);
async function syncWake() {
  if (!('wakeLock' in navigator)) return;
  if (wantAwake() && document.visibilityState === 'visible') {
    if (wakeLock || wakePending) return;
    wakePending = true;
    try { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } catch (_) { /* not allowed right now */ }
    wakePending = false;
  } else if (wakeLock) { const l = wakeLock; wakeLock = null; l.release().catch(() => {}); }
}
// iOS drops the lock when you leave the app, so ask again when you come back.
document.addEventListener('visibilitychange', syncWake);

// ───────── shared bits ─────────
// Every exercise picture is the 3D figure: the large box holds the live figure (player3d.js), small ones a ready-made picture.
/** cls 'large': the live 3D figure, with a still picture until it is ready (or if 3D can't run). 'thumb' | 'mini': small moving picture. */
function anim(exId, cls = '', mirror = false) {
  const large = cls.includes('large');
  if (!HAS_3D.has(exId)) return noPicture(exId, cls);
  if (!large) return picture(exId, cls, preview3d(exId));
  return `<div class="anim v3d ${cls} ${mirror ? 'flip' : ''}" data-move="${exId}"${mirror ? ' data-mirror="1"' : ''}><img src="${still3d(exId)}" alt="" onerror="this.remove()"></div>`;
}
/** Small picture that stands still. A tap on it should open the large moving one: data-action="info". */
const still = (exId, cls = 'thumb') => (HAS_3D.has(exId) ? picture(exId, cls, still3d(exId)) : noPicture(exId, cls));
const picture = (exId, cls, src) => `<div class="anim p3d ${cls}"><img src="${src}" alt="" loading="lazy" decoding="async" onerror="window.__noPicture(this,'${exId}','${cls}')"></div>`;
const noPicture = (exId, cls) => `<div class="anim noimg ${cls}">${muscleMap(EX[exId]?.pm, EX[exId]?.sm)}</div>`;
window.__noPicture = (img, exId, cls) => { img.parentNode.outerHTML = noPicture(exId, cls); }; // offline and not stored yet: the muscles instead
/** How to: what you must do and must not do (js/data/guide.js). An exercise without an entry there shows its short tips. */
function howTo(ex, compact) {
  const g = GUIDE[ex.id], tr = locale() === 'tr-TR' ? 1 : 0;
  if (!g) return `<ul class="tips ${compact ? 'compact' : ''}">${ex.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const list = (k, title) => `<h4 class="how-h ${k}">${title}</h4><ul class="how ${k}">${g[k].map(x => `<li>${esc(x[tr])}</li>`).join('')}</ul>`;
  const name = (u) => { const h = new URL(u).hostname.replace(/^(www|blog|learn|health|my|orthoinfo)\./, ''); return SOURCE_NAMES[h] || h; };
  return `<div class="how-box ${compact ? 'compact' : ''}">${list('do', t('Always'))}${list('dont', t('Never'))}
    ${compact ? '' : `<p class="how-src">${t('Checked with')}: ${[...new Map(g.src.map(u => [name(u), u]))].map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>`}</div>`;
}
const SOURCE_NAMES = { 'acefitness.org': 'ACE', 'nasm.org': 'NASM', 'nfpt.com': 'NFPT', 'clevelandclinic.org': 'Cleveland Clinic', 'mayoclinic.org': 'Mayo Clinic', 'hss.edu': 'HSS', 'aaos.org': 'AAOS', 'nhs.uk': 'NHS', 'exrx.net': 'ExRx', 'physio-pedia.com': 'Physiopedia', 'issaonline.com': 'ISSA', 'strengthlog.com': 'StrengthLog', 'athleanx.com': 'Athlean-X (PT)', 'harvard.edu': 'Harvard Health', 'yogajournal.com': 'Yoga Journal' };
function safety(ex) {
  const out = [];
  if (ex.wrist === 0) out.push(`<span class="tag ok">${t('Wrist-free')}</span>`);
  else if (ex.wrist === 1) out.push(`<span class="tag ok">${t('Wrist-friendly')}</span>`);
  else out.push(`<span class="tag warn">${t('Wrist: use tip')}</span>`);
  if (ex.shoulder >= 2) out.push(`<span class="tag warn">${t('Shoulder: go careful')}</span>`);
  else out.push(`<span class="tag ok">${t('Shoulder-friendly')}</span>`);
  return out.join('');
}
function lastLine(exId, excludeId) {
  const h = E.history(exId, state, { excludeId }).slice(0, 2); // last two sessions
  if (!h.length) return `<div class="last muted">${t('No history yet: today is the baseline.')}</div>`;
  const unit = EX[exId].unit;
  return `<div class="last"><div class="last-title">${t('Previous sessions')}</div>${h.map(x => `<div class="last-row"><span>${fmtDate(x.date, { day: 'numeric', month: 'short' })}</span><span>${x.sets.map(s => (+s.w ? `${+s.w}×` : '') + s.r + (unit === 'sec' ? 's' : '')).join(' · ')}</span></div>`).join('')}</div>`;
}
const patChips = (p, on = -1) => `<span class="pat">${p.map((k, i) => `<i class="pc ${k} ${i === on ? 'on' : ''}">${k}</i>`).join('')}</span>`;
const ICONS = {
  body: '<circle cx="12" cy="5" r="2.6"/><path d="M5 10.5c4.5 1.4 9.5 1.4 14 0M9.5 11.6V16L8.5 21M14.5 11.6V16l1 5M9.5 16h5"/>',
  today: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  history: '<path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L20 7"/>',
  core: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  out: '<circle cx="6" cy="18.5" r="2.3"/><circle cx="18" cy="5.5" r="2.3"/><path d="M8.3 18.5H15a3.3 3.3 0 0 0 0-6.6H9a3.2 3.2 0 0 1 0-6.4h6.7"/>',
  coach: '<circle cx="9" cy="14.5" r="6"/><circle cx="9" cy="14.5" r="1.7"/><path d="M9 8.5h12v4.2h-6.3M9 3v2M4.6 4.4l1 1.7"/>',
  library: '<path d="M5 4.5h4v15H5zM10.5 4.5h4v15h-4zM16 5.5l3.4-.9 3.1 14.4-3.4.8z"/>',
  more: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8l1.6 2.4 2.8-.7.6 2.8 2.7 1-1 2.7 1.9 2.1-2.2 1.8.5 2.9-2.9.3-1.2 2.6-2.6-1.3L9.6 21l-1.2-2.6-2.9-.3.5-2.9-2.2-1.8 1.9-2.1-1-2.7 2.7-1 .6-2.8 2.8.7z"/>',
};
const icon = (k) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
const tabbar = () => { const locked = !!E.active(state);
  return `<nav class="tabbar ${locked ? 'locked' : ''}">${[['today', t('Today')], ['core', focusName()], ['out', t('tab:Activity')], ['coach', t('nav:Coach')], ['history', t('History')], ['body', t('nav:Body')]]
  .map(([k, l]) => `<button class="${view.tab === k ? 'on' : ''}" data-action="tab" data-v="${k}">${icon(k)}${l}</button>`).join('')}</nav>`; };

// ───────── TODAY ─────────
function renderToday() {
  const a = E.active(state);
  if (view.summary) return renderSummary();
  const d = E.done(state);
  const auto = E.nextTemplate(state);
  const next = E.patternOf(state).includes(view.pick) ? view.pick : auto;
  const preview = E.buildSession(next, state);
  const isIOS = /iPhone|iPad/.test(navigator.userAgent);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const backupDue = d.length >= 3 && (!state.settings.lastBackup || Date.now() - new Date(state.settings.lastBackup) > 7 * 86400000);
  const amount = (it) => E.isStretch(it) ? targetText(it) : `${it.sets.length}×${it.unit === 'sec' ? it.target.r + 's' : it.block === 'core' ? it.target.r : (it.reps || []).join('–')}${it.target.w ? ` @ ${it.target.w} kg` : ''}`;
  const big = preview.items.filter(it => it.block !== 'finisher' && !E.isStretch(it));
  const sets = preview.items.reduce((n, it) => n + (E.isStretch(it) ? 0 : it.sets.length), 0); const nStretch = preview.items.filter(E.isStretch).length;
  const plan = [...new Set(E.patternOf(state))];
  const check = E.injuriesToCheck(state)[0];
  const wk = E.weekGoal(state);
  return `
  <header class="top today-top"><div class="tt-row"><span class="sub">${fmtDate(new Date().toISOString(), { weekday: 'long', day: 'numeric', month: 'long' })}</span>
    <button class="btn ghost gear" data-action="tab" data-v="more">${icon('gear')}<span>${t('Settings')}</span></button></div>
    <h1 class="greet">${greeting()}</h1></header>
  ${isIOS && !standalone ? `<div class="banner">📲 ${t('<b>Install the app:</b> tap <b>Share</b> → <b>Add to Home Screen</b>, then always open it from that icon (it keeps your data separate from Safari).')}</div>` : ''}
  ${backupDue ? `<div class="banner warn" data-action="tab" data-v="more">💾 ${t("It's been a while since your last backup. Tap to export your data.")}</div>` : ''}
  ${check ? `<div class="banner inj-ask"><div>🩹 ${t('Is your {x} better? You marked it as a temporary injury {n} workouts ago.', { x: `<b>${areaName(check.area).toLowerCase()}</b>`, n: E.strengthDone(state).length - (+check.at || 0) })}</div>
    <div class="actions"><button class="btn sm" data-action="inj-healed" data-v="${check.area}">${t('Yes, it is fine now')}</button><button class="btn ghost sm" data-action="inj-notyet" data-v="${check.area}">${t('Not yet')}</button></div></div>` : ''}
  <section class="hero ${kindOf(next)}">
    <div class="hero-head"><div><div class="hero-tag">${t('Training {n}', { n: preview.number })} ${infoBtn('today')}</div>
      <div class="hero-title">${tplName(next)}</div>
      <div class="hero-meta">${t('{n} exercises', { n: big.length })} · ${t('{n} sets', { n: sets })}${nStretch ? ` · ${t('{n} stretches', { n: nStretch })}` : ''} · ~${E.durationOf(state)} ${t('min')}</div></div>
      <div class="hero-map">${tplMap(preview)}</div></div>
    <div class="hero-moves">${big.slice(0, 4).map(it => `<button data-action="info" data-v="${it.exId}" aria-label="${esc(exName(it.exId))}">${still(it.exId, 'mini')}</button>`).join('')}${big.length > 4 ? `<button class="more-n" data-action="see-plan" aria-label="${t("Today's plan")}">+${big.length - 4}</button>` : ''}</div>
    ${awayNote() || planNote(preview)}
    <button class="btn big" data-action="start" data-v="${next}">▶ ${t('Start workout')}</button>
    <div class="dur"><span class="muted small">${t('Duration')}</span><div class="seg sm">${DURATIONS.map(m => `<button class="${E.durationOf(state) === m ? 'on' : ''}" data-action="duration" data-v="${m}">${m === 60 ? '1 ' + t('h') : m + ' ' + t('min')}</button>`).join('')}</div></div>
  </section>
  ${plan.length > 1 ? `<h3 class="sec-h">${t('Or pick another workout')}</h3>
  <div class="tpl-cards">${plan.map(k => { const pv = k === next ? preview : E.buildSession(k, state);
    return `<button class="tpl-card ${kindOf(k)} ${k === next ? 'on' : ''}" data-action="pick" data-v="${k}">${tplMap(pv)}<b>${tplName(k)}</b><small>${k === auto ? t('up next') : '&nbsp;'}</small></button>`; }).join('')}</div>` : ''}
  ${plans.todayCards()}
  <section class="card stats">
    <div><b>${wk.done}<small>/${wk.goal}</small></b><span>${t('this week')}</span></div>
    <div><b>🔥 ${wk.streak}</b><span>${t('week streak')}</span></div>
    <div><b>${d.length}</b><span>${t('sessions')}</span></div>
  </section>
  ${acts.todayCard()}
  <section class="card today-plan" id="today-plan">
    <h3>${t("Today's plan")}</h3>
    <ul class="plan">
      <li data-action="info" data-v="${preview.warmup.exId}" role="button" tabindex="0">${still(preview.warmup.exId, 'mini')}<div class="ex-title"><div class="ex-name">${t('Warm-up')}</div><div class="ex-sub">${exName(preview.warmup.exId).split(' (')[0]} · ${preview.warmup.minutes > BP.WARM_MIN ? preview.warmup.minutes : '5–10'} ${t('min')}${TEMPLATES[next].shoulderPrep ? ' + ' + t('shoulder prep') : ''}</div></div><span class="chev">›</span></li>
      ${preview.items.map(it => `<li class="${it.block}" data-action="info" data-v="${it.exId}" role="button" tabindex="0">${still(it.exId, 'mini')}<div class="ex-title"><div class="ex-name">${exName(it.exId)}</div>
        <div class="ex-sub">${E.isStretch(it) ? `<span class="blk stretch">${blockName(it.block)}</span> ` : it.block === 'finisher' ? `<span class="blk">${t('Finisher')}</span> ` : it.block === 'core' ? `<span class="blk core">${t('Core')}</span> ` : ''}${amount(it)}${E.isStretch(it) ? ` · ${EX[it.exId].pm.slice(0, 2).map(m => t(MUSCLE_NAMES[m])).join(', ')}` : ''}</div></div><span class="chev">›</span></li>`).join('')}
    </ul>
  </section>`;
}
/** Small front + back body with the muscles a workout trains (main muscles strong, helping ones light). */
function tplMap(sess) {
  const pm = new Set(); const sm = new Set();
  for (const it of sess.items) { if (it.block === 'finisher' || E.isStretch(it)) continue; EX[it.exId].pm.forEach(m => pm.add(m)); (EX[it.exId].sm || []).forEach(m => sm.add(m)); }
  return `<div class="tpl-map">${bodyMap(ms => (ms.some(m => pm.has(m)) ? 'h3' : ms.some(m => sm.has(m)) ? 'h1' : 'h0'), [t('Muscles worked'), '', ''])}</div>`;
}
function weekCount(d) {
  const now = new Date(); const day = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  return d.filter(s => new Date(s.date) >= monday).length;
}

// ───────── ACTIVE SESSION ─────────
// One exercise and one set at a time. The page is a few fixed parts (FX); render() only redraws the parts that changed,
// so the animation, the 3D figure and the rest timer carry on while you tap.
const FX = ['top', 'ex', 'work', 'info', 'note', 'dock'];
const inWorkout = () => !view.edit && view.tab === 'today' && !view.detail && !view.summary && !!E.active(state);
const isDone = (it) => it.sets.length > 0 && it.sets.every(x => x.done);
/** The next exercise with open sets: first the ones after this one, then the ones you skipped. */
function nextOpen(s, from) {
  const at = s.items.indexOf(from);
  // warm-up moves you skipped don't come back once you train
  const late = s.items.some(i => !E.isStretch(i) && i.sets.some(x => x.done));
  return [...s.items.slice(at + 1), ...s.items.slice(0, Math.max(0, at)).filter(i => !(late && i.block === 'mobility'))].find(i => !isDone(i));
}
/** What the screen shows now: { warm } or { it, i, set, picked }. i = the set you picked, else the first open one. */
function focusNow(s) {
  if (view.openUid !== 'warmup' && !s.items.some(i => i.uid === view.openUid)) view.openUid = s.warmup?.done || E.noWarm(s) ? (s.items.find(i => !isDone(i)) || s.items[0])?.uid : 'warmup';
  if (view.openUid === 'warmup') return { warm: s.warmup };
  const it = s.items.find(i => i.uid === view.openUid);
  if (view.sel && (view.sel.uid !== it.uid || !it.sets[view.sel.i])) view.sel = null;
  const i = view.sel ? view.sel.i : it.sets.findIndex(x => !x.done);
  return { it, i, set: it.sets[i], picked: !!view.sel };
}
/** Light sets before the first main lift; none when the weight isn't known yet. */
function setWarm(it) { const w = E.warmSets(it); if (w.length) it.warm = w; else delete it.warm; }
function swapAt(s, idx, exId) { const old = s.items[idx]; const it = s.items[idx] = E.swapItem(old, exId, state); if (old.warm) setWarm(it); }
/** Index of the light set that comes now, or -1. Once you start the real sets they are over. */
const warmIdx = (it) => (it.warm && !it.sets.some(x => x.done) ? it.warm.findIndex(x => !x.done) : -1);
const shortName = (id) => exName(id).split(' (')[0];
const blockName = (b) => ({ main: t('Main block'), core: t('Core'), extra: focusName(), finisher: t('Finisher'), mobility: t('Warm-up moves'), stretch: t('Stretch'), cardio: t('Cardio') }[b]);
/** The machine at the start: the warm-up, or the whole workout in steady cardio. */
const warmName = (s) => (isSteady(s) ? t('Cardio') : t('Warm-up'));
const sideName = (x) => (x.side === 'L' ? t('Left') : t('Right'));
const hasWeight = (it) => !BODY_ONLY.has(it.exId) && !E.isStretch(it) && it.block !== 'core' || EX[it.exId].inc > 0;
const setText = (it, x) => `${+x.w ? `${+x.w} kg × ` : ''}${x.r}${unitS(it)}`;
const chipText = (it, x) => `${+x.w ? `${+x.w} × ` : ''}${x.r}${unitS(it)}`; // the kg is written right below
const targetText = (it) => it.block === 'cardio' ? `${it.sets.length} × ${it.target.r} ${t('sec')}` : E.isStretch(it) ? `${it.target.r} ${t('sec')}${sideTxt(it)}` : `${it.sets.length} × ${it.block === 'core' ? it.target.r + unitS(it) + sideTxt(it) : (it.reps || []).join('–') + sideTxt(it)}`;
const steps = (s) => [...(E.noWarm(s) ? [] : ['warmup']), ...s.items.map(i => i.uid)];

function sessionParts(s) {
  const now = focusNow(s); const { it, i, set, warm } = now;
  const resting = !warm && !now.picked && !!set && rest.endAt > Date.now();
  const lifts = s.items.filter(x => !E.isStretch(x)); // stretches are not counted as sets
  const total = lifts.reduce((n, x) => n + x.sets.length, 0);
  const doneN = lifts.reduce((n, x) => n + x.sets.filter(y => y.done).length, 0);
  const all = steps(s); const at = all.indexOf(view.openUid);
  const arrow = (d) => `<button class="fx-arrow" data-action="go" data-v="${all[at + d] || ''}" ${all[at + d] ? '' : 'disabled'} aria-label="${d < 0 ? t('Previous exercise') : t('Next exercise')}">${d < 0 ? '‹' : '›'}</button>`;
  const title = (name, sub) => `<div class="fx-title">${arrow(-1)}<div><h1>${name}</h1><div class="sub"><i class="b-dot b-${it ? it.block : 'warm'}"></i>${sub}</div></div>${arrow(1)}</div>`;
  const top = `<header class="fx-top"><div><b>${tplName(s.template)}</b><span>${total ? t('{a}/{b} sets', { a: doneN, b: total }) : timedCount(s)}</span></div>
    <button class="btn ghost sm" data-action="open-plan">${t('Exercises')}</button><button class="btn ghost sm" data-action="open-more" aria-label="${t('More options')}">⋯</button></header>
    <div class="fx-segs">${all.map(id => { const x = s.items.find(y => y.uid === id); const n = x ? x.sets.filter(y => y.done).length / (x.sets.length || 1) : +!!s.warmup.done;
      return `<i class="b-${x ? x.block : 'warm'} ${id === view.openUid ? 'on' : ''}"><u style="width:${n * 100}%"></u></i>`; }).join('')}</div>`;
  if (warm) return { top, ex: title(warmName(s), exName(warm.exId).split(' (')[0]) + `<div class="fx-warm-img">${anim(warm.exId, 'large')}</div>`, work: warmBody(s), info: '', note: '', noteKey: '', dock: warmDock(s, all[at + 1]) };

  const wi = now.picked ? -1 : warmIdx(it); const mate = E.mateOf(s, it);
  const warmChips = (it.sets.some(x => x.done) ? [] : it.warm || []).map((x, k) => (x.done || warmIdx(it) >= 0 ? `<button class="${x.done ? 'done' : ''} ${k === wi ? 'on' : ''}" data-action="warmset" data-uid="${it.uid}" data-i="${k}"><small>${t('Light')}</small>${x.done ? '✓ ' : ''}${x.w} × ${x.r}</button>` : '')).join('');
  const chips = `<div class="fx-sets"><div class="fx-chips">${warmChips}${it.sets.map((x, k) => `<button class="${x.done ? 'done' : ''} ${k === i && wi < 0 ? 'on' : ''}" data-action="pick-set" data-uid="${it.uid}" data-i="${k}"><small>${x.side ? sideName(x) : t('Set {n}', { n: k + 1 })}${E.isRecord(s, it, k, state) ? ' 🏆' : ''}</small>${x.done ? '✓ ' : ''}${chipText(it, x)}</button>`).join('')}</div>
    <div class="fx-pm" role="group" aria-label="${t('Sets')}"><small>${t('Sets')}</small><button data-action="rm-set" data-uid="${it.uid}" ${it.sets.length > 1 ? '' : 'disabled'} aria-label="${t('Remove a set')}">−</button><button data-action="add-set" data-uid="${it.uid}" aria-label="${t('Add a set')}">+</button></div></div>`;
  let work; let dock;
  if (resting) {
    work = `<div class="fx-rest" id="rest"><div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="track"/><circle cx="100" cy="100" r="88" class="bar" id="rest-ring" stroke-dasharray="${RING}" stroke-dashoffset="0"/></svg><b id="rest-t"></b></div>
      <div class="fx-next">${t('Rest')} · ${wi >= 0 ? t('next: light set') : set.side ? `${t('next:')} ${sideName(set)}` : t('next: set {n}', { n: i + 1 })}<b>${wi >= 0 ? `${it.warm[wi].w} kg × ${it.warm[wi].r}` : setText(it, set)}</b></div></div>`;
    dock = `<button class="btn ghost" data-action="rest-add">+15 s</button><button class="btn big" data-action="rest-skip">${t('Skip rest')}</button>`;
  } else if (wi >= 0) {
    const x = it.warm[wi];
    work = `<div class="fx-light"><span>${t('Light warm-up set {a} of {b}', { a: wi + 1, b: it.warm.length })} ${infoBtn('warmsets')}</span><b>${x.w} kg × ${x.r}</b><small>${t('Easy and slow. Your sets start after this.')}</small></div>`;
    dock = `<button class="btn ghost" data-action="warm-skip" data-uid="${it.uid}">${t('Skip')}</button><button class="btn big" data-action="warmset" data-uid="${it.uid}" data-i="${wi}">✓ ${t('Finish light set')}</button>`;
  } else if (set) {
    const step = (f, label, val) => `<div class="fx-step"><label>${label}</label><input type="number" inputmode="${f === 'w' ? 'decimal' : 'numeric'}" ${f === 'w' ? 'step="0.25"' : ''} class="num" data-field="${f}" data-uid="${it.uid}" data-i="${i}" value="${val}" placeholder="–" aria-label="${label}">
      <div><button class="btn ghost" data-action="step" data-f="${f}" data-uid="${it.uid}" data-i="${i}" data-v="-1" aria-label="${label} −">−</button><button class="btn ghost" data-action="step" data-f="${f}" data-uid="${it.uid}" data-i="${i}" data-v="1" aria-label="${label} +">+</button></div></div>`;
    work = `<div class="fx-steps">${hasWeight(it) ? step('w', BODYWEIGHT.has(it.exId) ? t('extra kg') : 'kg', set.w) : ''}${step('r', it.unit === 'sec' ? t('sec') : t('reps'), set.r)}</div>`;
    const tick = (cls, label) => `<button class="btn ${cls}" data-action="set-done" data-uid="${it.uid}" data-i="${i}">${label}</button>`;
    if (set.done) dock = tick('ghost', t('Undo set')) + `<button class="btn big" data-action="pick-end">${t('OK')}</button>`;
    else if (it.unit === 'sec' && i === it.sets.findIndex(x => !x.done)) dock = tick('ghost', t('No timer ✓')) + `<button class="btn big" data-action="hold-start" data-uid="${it.uid}">▶ ${s.flow && s.items.some(x => x.sets.some(y => y.done)) ? t('Carry on') : t('Start')}</button>`;
    else dock = tick('big', `✓ ${t('Finish set {n}', { n: i + 1 })}`);
  } else {
    const nx = nextOpen(s, it);
    work = `<div class="fx-ok"><b>✓</b>${nx ? t('Exercise done') : t('All sets done')}</div>`;
    dock = nx ? `<button class="btn big" data-action="go" data-v="${nx.uid}">${t('Next exercise')} ›</button>` : `<button class="btn big" data-action="finish">${t('Finish workout')}</button>`;
  }
  const last = E.history(it.exId, state, { excludeId: s.id })[0];
  const line = (k, v) => `<div class="fx-line"><span>${k}</span><p>${v}</p></div>`;
  return {
    top, dock,
    ex: title(EX[it.exId].name, `${targetText(it)}${mate ? ` · ⇄ ${shortName(mate.exId)}` : it.block === 'main' ? '' : ' · ' + blockName(it.block)}`) + swipeMedia(it.exId, it.uid, set?.side === 'R'),
    work: chips + work,
    info: `<div class="fx-info">${line(t('Goal'), esc(tDyn(it.target.note)))}
      ${last ? line(t('Last time'), last.sets.map(x => setText(it, x)).join(' · ')) : ''}
      </div>
      <div class="fx-links"><button class="btn ghost sm" data-action="info" data-v="${it.exId}">${t('How-to')}</button><button class="btn ghost sm" data-action="swap" data-uid="${it.uid}">${t('Swap')}</button>
      ${E.isStretch(it) ? '' : `<button class="btn ghost sm" data-action="not-gym" data-uid="${it.uid}">🚫 ${t('gym:Not in my gym')}</button>`}</div>`,
    // My note for this machine: right below, one per exercise. Drawn once per exercise so typing is never interrupted.
    note: E.isStretch(it) ? '' : `<label class="fx-note"><span>📝 ${t('My note for this machine')}</span><textarea data-field="note" data-v="${it.exId}" rows="2" maxlength="300" placeholder="${t('Seat height, pin number, grip…')}">${esc(state.notes[it.exId] || '')}</textarea></label>`,
    noteKey: 'note:' + it.exId,
  };
}
/**
 * After a set: the sets still to do take its weight and reps, so they always follow your last set
 * (set 1 → sets 2, 3 …; change set 2 → set 3 follows set 2). A later set you changed yourself (own) keeps its numbers.
 */
function carryOn(it, i) {
  const st = it.sets[i];
  for (let j = i + 1; j < it.sets.length; j++) {
    const nx = it.sets[j]; if (nx.done || nx.own) continue;
    if (hasWeight(it)) nx.w = st.w;
    nx.r = st.r;
  }
}
/** A change to a set that is not the next one to do: remember that you set it yourself. */
function markOwn(it, i) { const first = it.sets.findIndex(x => !x.done); const x = it.sets[i]; if (x && !x.done && i > first) x.own = true; }
/** While a number changes under + / − or the keyboard, only the small labels above follow. */
function syncChips(it) {
  document.querySelectorAll('.fx-chips [data-action=pick-set]').forEach((b, k) => { const x = it.sets[k]; if (x) b.lastChild.nodeValue = (x.done ? '✓ ' : '') + chipText(it, x); });
}
/** The whole workout as a list (sheet): jump to any exercise, add one, or finish. */
function planSheet(s) {
  let block = null; const end = s.items.findLastIndex(i => !E.isStretch(i));
  const inline = (it) => it.block === 'stretch' && s.items.indexOf(it) < end; // a stretch you added in the middle
  const row = (id, exId, sub, ok) => `<div class="card row link ${view.openUid === id ? 'cur' : ''}" data-action="go" data-v="${id}">${anim(exId, 'thumb')}<div class="ex-title"><div class="ex-name">${id === 'warmup' ? warmName(s) : exName(exId)}</div><div class="ex-sub">${sub}</div></div><span class="check ${ok ? 'on' : ''}">✓</span></div>`;
  return `<h2>${t('Exercises')}</h2>
    ${E.noWarm(s) ? '' : row('warmup', s.warmup.exId, exName(s.warmup.exId).split(' (')[0], s.warmup.done)}
    ${s.items.map(it => { const paired = it.ss && s.items[s.items.indexOf(it) - 1]?.ss === it.ss; const h = paired || it.block === block || inline(it) ? '' : `<h3 class="block-h"><i class="b-dot b-${it.block}"></i>${blockName(it.block)}</h3>`; if (!paired && !inline(it)) block = it.block;
      return h + row(it.uid, it.exId, `${it.ss ? `<b class="ss">⇄ ${t('Superset')}</b> · ` : ''}${inline(it) ? t('Stretch') + ' · ' : ''}${targetText(it)}${it.block !== 'core' && +it.target.w ? ` · ${it.target.w} kg` : ''} · ${it.sets.filter(x => x.done).length}/${it.sets.length}`, isDone(it)); }).join('')}
    <div class="add-row">${allTimed(s) ? '' : `<button class="btn ghost add-core" data-action="add-main">${t('+ Main exercise')}</button>
    <button class="btn ghost add-core" data-action="add-core">${t('+ {x} exercise', { x: focusName().toLowerCase() === 'core' ? 'Core' : focusName() })}</button>`}
    ${E.isCoreOnly(s) ? '' : `<button class="btn ghost add-core wide" data-action="add-stretch">${t('+ Stretch')}</button>`}</div>
    <div class="finish-wrap"><button class="btn big" data-action="finish">${t('Finish workout')}</button></div>`;
}
/** Pick the partner for a superset: opposite muscles first. */
function supersetSheet(s, uid) {
  const it = s.items.find(i => i.uid === uid); if (!it) return '';
  const started = (i) => i.sets.filter(x => x.done).length;
  const list = s.items.filter(i => i !== it && !i.ss && !isDone(i) && !E.isStretch(i)).map(i => ({ i, n: E.pairScore(it.exId, i.exId) })).sort((a, b) => b.n - a.n || started(a.i) - started(b.i));
  const note = [t('Same muscle, much harder'), t('Different muscles'), `<b class="ss">${t('Best match: opposite muscles')}</b>`];
  return `<h2>${t('Superset')} ${infoBtn('superset')}</h2><p class="muted small">${t('Do {x} back to back with:', { x: `<b>${shortName(it.exId)}</b>` })}</p>
    ${list.map(({ i, n }) => `<div class="card row link" data-action="do-ss" data-uid="${uid}" data-v="${i.uid}">${anim(i.exId, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(i.exId)}</div><div class="ex-sub">${note[n]}</div></div><span class="chev">+</span></div>`).join('') || `<p>${t('No other open exercise to pair with.')}</p>`}`;
}
/** Less used options (sheet behind ⋯). */
function moreSheet(s) {
  const { it } = focusNow(s);
  const b = (a, label, x = '') => `<button class="menu-row ${x.includes('danger') ? 'danger' : ''}" data-action="${a}" ${it ? `data-uid="${it.uid}" data-v="${it.exId}"` : ''}>${label}</button>`;
  return `${it ? `<h2>${exName(it.exId)}</h2><div class="menu">
      ${b('info', t('How-to'))}${b('swap', t('Swap'))}
      ${it.block === 'core' && !it.easy && it.coreLevel > 1 ? b('easy', t('Easy day')) : ''}
      ${E.mateOf(s, it) ? b('ss-off', t('Undo superset')) : !isDone(it) && !E.isStretch(it) && s.items.length > 1 ? b('superset', t('Make a superset')) : ''}
      ${b('ex', t('Full page, history & setup notes ›'))}</div>` : ''}
    <h3 class="block-h">${t('Workout')}</h3><div class="menu">${b('finish', t('Finish workout'))}${b('discard', t('Discard workout'), 'danger')}</div>`;
}

/** Warm-up: free run (start / stop) or a timed run that ends with a sound. Then distance → speed and calories. */
function warmBody(s) {
  const w = s.warmup; const tpl = TEMPLATES[s.template] || {};
  const running = w.startAt && !w.endAt;
  const finished = w.startAt && w.endAt;
  const mode = w.mode || 'free';
  const plan = w.plan || 8;
  const hasKm = w.exId !== 'stair_climber';
  let body;
  if (running) {
    const el = (Date.now() - w.startAt) / 1000;
    body = `<div class="wclock run"><div class="muted small">${mode === 'timed' ? t('Time left') : t('Time')}</div><b id="warm-t">${mmss(mode === 'timed' ? plan * 60 - el : el)}</b></div>`;
  } else if (finished) {
    // after the run: only the distance (and incline on the treadmill) → speed and calories
    // after the run: time, distance (and incline on the treadmill) can all be changed → speed and calories follow
    body = `<div class="wdone"><span>✓ ${isSteady(s) ? t('Saved') : t('Warm-up logged')}</span><button class="btn ghost sm" data-action="warm-start">↺ ${t('Again')}</button></div>
      ${warmFields(w, 'warm')}
      <div class="wstats" id="warm-stats">${warmStatsHtml(E.warmupStats(w, state.settings.profile))}</div>`;
  } else {
    body = `<div class="w-card"><div class="seg sm"><button class="${mode === 'free' ? 'on' : ''}" data-action="warm-mode" data-v="free">⏱ ${t('Free run')}</button><button class="${mode === 'timed' ? 'on' : ''}" data-action="warm-mode" data-v="timed">⏲ ${t('Timed')}</button></div>
      ${mode === 'timed' ? `<div class="w-time"><button class="btn ghost" data-action="warm-plan" data-v="-1" aria-label="−1 ${t('min')}">−</button><b>${plan}<small>${t('min')}</small></b><button class="btn ghost" data-action="warm-plan" data-v="1" aria-label="+1 ${t('min')}">+</button></div>
        <p class="w-hint">${t('A sound plays when the time is up.')}</p>`
      : `<div class="w-time"><b>0:00</b></div><p class="w-hint">${t('The clock runs until you tap Stop.')}</p>`}</div>
      <button class="link-btn wmanual" data-action="warm-manual">✎ ${t('Done without the timer? Enter time & distance')}</button>`;
  }
  return `<div class="ex-body warm">
      ${running ? '' : `<div class="w-machines" role="radiogroup" aria-label="${t('Machine')}">${WARMUP_MACHINES.filter(m => m === w.exId || !E.hurts(m, state).length).map(m => `<button class="w-mach ${m === w.exId ? 'on' : ''}" data-action="warm-machine" data-v="${m}" role="radio" aria-checked="${m === w.exId}">${anim(m, 'mini')}<span>${t(exName(m).split(' (')[0].split(' /')[0].replace('Upright ', ''))}</span></button>`).join('')}</div>`}
      ${body}
      ${tpl.shoulderPrep ? `<details class="prep"><summary>${t('Shoulder prep (right shoulder care)')}</summary><ul>${SHOULDER_PREP.filter(x => !(x.startsWith('Arm circles') && s.items.some(i => i.exId === 'arm_circles'))).map(x => `<li>${t(x)}</li>`).join('')}</ul></details>` : ''}
      ${running ? '' : `<button class="btn ghost sm add-str" data-action="add-stretch">${t('+ Stretch')}</button>`}
    </div>`;
}
/** Time (min), distance (km, not on the stair climber) and incline (treadmill) of a warm-up. pre = field name start. */
function warmFields(w, pre, id = '') {
  const v = id ? `data-v="${id}"` : '';
  const min = w.sec > 0 ? Math.round(w.sec / 6) / 10 : (+w.minutes || '');
  return `<div class="wfields">
    <label>${t('Time (min)')}<input type="number" inputmode="decimal" step="0.5" min="0" class="num" data-field="${pre}-time" ${v} value="${min}" placeholder="0"></label>
    ${w.exId !== 'stair_climber' ? `<label>${t('Distance (km)')}<input type="number" inputmode="decimal" step="0.01" min="0" class="num" data-field="${pre}-km" ${v} value="${w.km ?? ''}" placeholder="0.00"></label>` : ''}
    ${w.exId === 'treadmill' ? `<label>${t('Incline %')}<input type="number" inputmode="decimal" step="0.5" class="num" data-field="${pre}-inc" ${v} value="${w.incline ?? 0}"></label>` : ''}
  </div>`;
}
/** Writes a typed warm-up number into the warm-up (empty = take it away). */
function setWarmField(w, k, raw) {
  const n = raw === '' ? null : Math.max(0, +raw);
  if (k === 'time') { if (n == null || !n) { delete w.sec; w.minutes = 0; } else { w.sec = Math.round(n * 60); w.minutes = Math.max(1, Math.round(n)); } }
  else if (k === 'km') { if (n == null) delete w.km; else w.km = n; }
  else if (k === 'inc') { if (n == null) delete w.incline; else w.incline = +raw; }
}
function warmDock(s, next) {
  const w = s.warmup;
  if (w.startAt && !w.endAt) return `<button class="btn big" data-action="warm-stop">■ ${t('Stop')}</button>`;
  if (w.done) return `<button class="btn ghost" data-action="warm-done">${t('Undo')}</button><button class="btn big" data-action="go" data-v="${next}">${t('Next exercise')} ›</button>`;
  const ok = (cls) => `<button class="btn ${cls}" data-action="warm-done">${isSteady(s) ? t('Done') + ' ✓' : t('Warm-up done ✓')}</button>`;
  return w.endAt ? ok('big') : ok('ghost') + `<button class="btn big" data-action="warm-start">▶ ${t('Start')}</button>`;
}
function warmStatsHtml(st) {
  if (!st.min) return '';
  return `${st.kmh ? `<div><b>${st.kmh.toFixed(1)}</b><span>km/h ${t('avg')}</span></div><div><b>${mmss(st.pace * 60)}</b><span>${t('min/km')}</span></div>` : ''}
    <div><b>~${st.kcal}</b><span>kcal</span></div> ${infoBtn('warm')}`;
}

function setsTable(it, hasW) {
  const unitLbl = it.unit === 'sec' ? t('sec') : t('reps');
  return `${it.unit === 'sec' ? holdBox(it) : ''}
    <table class="sets"><thead><tr><th>${t('Set')}</th>${hasW ? '<th>kg</th>' : ''}<th>${unitLbl}</th><th></th></tr></thead><tbody>
    ${it.sets.map((st, i) => `<tr class="${st.done ? 'done' : ''}"><td>${i + 1}</td>
      ${hasW ? `<td><input type="number" inputmode="decimal" step="0.25" class="num" data-field="w" data-uid="${it.uid}" data-i="${i}" value="${st.w}" placeholder="kg"></td>` : ''}
      <td><input type="number" inputmode="numeric" class="num" data-field="r" data-uid="${it.uid}" data-i="${i}" value="${st.r}"></td>
      <td><button class="setbtn ${st.done ? 'on' : ''}" data-action="set-done" data-uid="${it.uid}" data-i="${i}">✓</button></td></tr>`).join('')}
    </tbody></table>`;
}
/** Timer for timed exercises: the app suggests a time, ±10 s changes it, Start → 3-2-1 → countdown → end sound. */
function holdBox(it) {
  const next = it.sets.findIndex(x => !x.done);
  if (next < 0) return '';
  const secs = +it.sets[next].r || it.target.r || 30;
  return `<div class="hold">
    <div class="hold-top"><span class="muted small">${t('Set {n}', { n: next + 1 })}${sideTxt(it)} · ${t('suggested {s}', { s: it.target.r + ' s' })}</span>${infoBtn('hold')}</div>
    <div class="hold-ctl">
      <button class="btn ghost sm" data-action="hold-adj" data-uid="${it.uid}" data-v="-10">−10 s</button>
      <b class="hold-secs">${mmss(secs)}</b>
      <button class="btn ghost sm" data-action="hold-adj" data-uid="${it.uid}" data-v="10">+10 s</button>
    </div>
    <button class="btn" data-action="hold-start" data-uid="${it.uid}">▶ ${t('Start')}</button></div>`;
}
const RING = 2 * Math.PI * 88;
function holdOverlay() {
  if (!hold.uid) return '';
  const it = findItem(hold.uid); if (!it) return '';
  const setN = it.sets.findIndex(x => !x.done) + 1; const side = it.sets[setN - 1]?.side; const str = E.isStretch(it); const a = view.coreDraft ? null : E.active(state);
  const round = it.block === 'cardio' ? t('Round {a} of {b}', { a: setN, b: it.sets.length }) : '';
  const head = `<div class="hold-ex">${exName(it.exId)}<span>${round || (str ? (side ? sideName({ side }) : '') : t('Set {n}', { n: setN }) + sideTxt(it))}</span></div>${str ? `<div class="hold-pic ${side === 'R' ? 'flip' : ''}">${anim(it.exId, 'thumb')}</div>` : ''}`;
  if (hold.phase === 'count') {
    return `<div class="hold-ov">${head}<div class="hold-n" id="hold-n">${Math.max(1, Math.ceil((hold.countEnd - Date.now()) / 1000))}</div><div class="muted">${hold.change ? t('Now the other side') : hold.easy ? t('Easy pace, next round soon') : hold.next ? t('Comes next') : t('Get ready')}</div>
      ${hold.next ? `<div class="actions stack"><button class="btn" data-action="hold-now">${t('Start now')}</button><div class="two"><button class="btn ghost" data-action="hold-skip">${t('Skip this move')}</button><button class="btn ghost" data-action="hold-cancel">${t('Pause')}</button></div></div>`
      : `<button class="btn ghost" data-action="hold-cancel">${t('Cancel')}</button>`}</div>`;
  }
  const left = (hold.endAt - Date.now()) / 1000;
  return `<div class="hold-ov">${head}
    <div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="track"/><circle cx="100" cy="100" r="88" class="bar" id="hold-ring"
      stroke-dasharray="${RING}" stroke-dashoffset="${RING * (1 - Math.max(0, left) / hold.secs)}"/></svg><b id="hold-t">${mmss(Math.ceil(left))}</b></div>
    <div class="actions stack"><button class="btn" data-action="hold-stop">${a?.flow ? t('Next ›') : t('Stop & log')}</button><button class="btn ghost" data-action="hold-cancel">${a?.flow ? t('Pause') : t('Cancel')}</button></div></div>`;
}

// On the 3D figure a sideways swipe turns the figure, so there the muscle page opens with a tap.
const dotText = (on, is3d) => (is3d ? (on ? t('‹ 3D view') : t('Muscles ›')) : on ? t('Muscles') : t('Swipe for muscles ›'));
/** 3D figure and muscle map side by side: swipe left to see the muscles. */
function swipeMedia(exId, key, mirror = false) {
  const ex = EX[exId]; const on = view.slide[key] || 0;
  return `<div class="swipe" data-swipe="${key}">
    <div class="slide">${anim(exId, 'large', mirror)}</div>
    <div class="slide muscles">${muscleMap(ex.pm, ex.sm)}${muscleLegend(ex.pm, ex.sm)}</div>
  </div>
  <div class="swipe-dots" data-dots="${key}" ${use3d(exId) ? 'data-is3d="1"' : ''}><span class="${on ? '' : 'on'}"></span><span class="${on ? 'on' : ''}"></span><em data-action="slide" data-v="${key}">${dotText(on, use3d(exId))}</em></div>`;
}

// ───────── FINISH ─────────
function renderSummary() {
  const { sess, events } = view.summary;
  const pages = finishPages(sess, events, state, { exName, tplName, fmtTime, esc });
  // which page is showing is set by syncPages(), so the HTML stays the same and the animations don't start again
  return `<header class="fin-head"><div><h1>${t('Workout done!')} 🎉</h1><div class="sub">${tplName(sess.template)}</div></div>${allTimed(sess) ? '' : `<button class="btn ghost sm" data-action="edit-sess" data-v="${sess.id}">✎ ${t('Edit')}</button>`}</header>
  <nav class="fin-tabs">${pages.map((p, i) => `<button data-action="sum-page" data-v="${i}"><span>${p.icon}</span>${p.title}</button>`).join('')}</nav>
  <div class="fin-wrap"><div class="done-pages">${pages.map(p => `<section class="fin-page f-${p.id}" aria-label="${esc(p.title)}">${p.html}</section>`).join('')}</div>
    <button class="fin-more" data-action="sum-next" aria-label="${t('Next page')}">›</button></div>
  <div class="done-actions"><button class="btn ghost" data-action="share-stats">📤 ${t('Share')}</button><button class="btn big" data-action="close-summary">${t('Done')}</button></div>`;
}
/** Finish screen: marks the page that is showing. A page draws itself the first time you see it. */
function syncPages() {
  const el = $app.querySelector('.done-pages'); if (!el) return; const on = view.sumPage || 0;
  $app.querySelectorAll('.fin-tabs button').forEach((b, i) => { b.classList.toggle('on', i === on); b.setAttribute('aria-current', i === on); });
  el.children[on]?.classList.add('seen');
  $app.querySelector('.fin-more')?.classList.toggle('gone', on >= el.children.length - 1);
}
const goPage = (i, smooth = true) => { const el = $app.querySelector('.done-pages'); const p = el?.children[i]; if (p) el.scrollTo({ left: p.offsetLeft - el.children[0].offsetLeft, behavior: smooth ? 'smooth' : 'instant' }); };

// ───────── EDIT A FINISHED WORKOUT ─────────
// view.edit = { id, sets: one list per exercise, was: the same as text }. Nothing is saved before you tap Save.
function openEdit(id) {
  const s = state.sessions.find(x => x.id === id && x.status === 'done'); if (!s) return;
  const sets = s.items.map(it => it.sets.map(x => ({ w: x.w ?? '', r: x.r ?? '', done: !!x.done })));
  view.edit = { id, sets, was: JSON.stringify(sets), y: window.scrollY }; window.scrollTo(0, 0);
}
function closeEdit() { const y = view.edit?.y || 0; view.edit = null; render(); window.scrollTo(0, y); }
function renderEdit() {
  const s = state.sessions.find(x => x.id === view.edit.id);
  const card = (it, k) => {
    if (E.isStretch(it)) return '';
    const l = view.edit.sets[k]; const hasW = it.unit === 'reps' && (it.block !== 'core' || !!EX[it.exId]?.inc) || l.some(x => +x.w);
    return `<section class="card ed"><div class="ed-h">${still(it.exId)}<div class="ex-title"><div class="ex-name">${exName(it.exId)}</div><div class="ex-sub">${blockName(it.block)}${sideTxt(it)}</div></div></div>
      ${l.map((x, i) => `<div class="ed-row ${x.done ? 'on' : ''}" data-row="${k}-${i}"><button class="setbtn ${x.done ? 'on' : ''}" data-action="ed-done" data-k="${k}" data-i="${i}" aria-pressed="${x.done}" aria-label="${t('Set {n}', { n: i + 1 })}">✓</button><span>${t('Set {n}', { n: i + 1 })}</span>
        ${hasW ? `<label><input type="number" inputmode="decimal" step="any" min="0" class="num" data-field="ed-w" data-k="${k}" data-i="${i}" value="${x.w}" placeholder="0"><small>kg</small></label>` : ''}
        <label><input type="number" inputmode="numeric" min="0" class="num" data-field="ed-r" data-k="${k}" data-i="${i}" value="${x.r}"><small>${it.unit === 'sec' ? t('sec') : t('reps')}</small></label></div>`).join('')}
      <button class="btn ghost sm ed-add" data-action="ed-add" data-k="${k}">+ ${t('Set')}</button></section>`;
  };
  return `<header class="top"><h1>${t('Edit workout')}</h1><div class="sub">${tplName(s.template)} · ${fmtDate(s.date)}</div></header>
    <p class="muted small pad">${t('Tap a number to change it. A set without ✓ counts as skipped.')}</p>${s.items.map(card).join('')}
    <div class="ed-dock"><button class="btn ghost" data-action="ed-cancel">${t('Cancel')}</button><button class="btn big" data-action="ed-save">${t('Save')}</button></div>`;
}
async function saveEdit() {
  const { id, sets, was } = view.edit; const at = state.sessions.findIndex(s => s.id === id);
  if (JSON.stringify(sets) === was || at < 0) { closeEdit(); return; }
  const next = E.withSets(state.sessions[at], sets);
  try { await db.putSession(next); } catch (_) { alert(t('Could not save. Nothing was changed.')); return; }
  state.sessions[at] = next;
  // still on the Finish screen: records and core levels follow the corrected numbers
  if (view.summary?.sess.id === id) { const events = E.redoEvents(next, state, view.summary.core); view.summary = { ...view.summary, sess: next, events }; await saveMeta(); }
  closeEdit(); toast(t('Saved ✓'));
}
/** Share today's workout as a picture (falls back to text, then to copying). */
async function shareStats() {
  const { sess, events } = view.summary || {}; if (!sess) return;
  const st = E.sessionStats(sess); const mins = E.sessionMinutes(sess); const kcal = E.sessionCalories(sess, state.settings.profile); const wk = E.weekGoal(state);
  const recs = events.filter(e => e.type === 'pr').length;
  const lines = [[`${mins ?? '–'}`, t('minutes')], [`${st.sets}`, t('sets')], [`${Math.round(st.volume).toLocaleString(locale())} kg`, t('lifted')], [`~${kcal ?? '–'}`, 'kcal'], [`🔥 ${wk.streak}`, t(wk.streak === 1 ? 'week in a row' : 'weeks in a row')], recs ? [`🏆 ${recs}`, t(recs === 1 ? 'new record' : 'new records')] : null].filter(x => x && !/^(~?0|–|~–)( kg)?$/.test(x[0]));
  const text = `💪 ${tplName(sess.template)} — ${lines.map(([a, b]) => `${a} ${b}`).join(' · ')}`;
  try {
    const W = 1080, H = 1350; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0f766e'); bg.addColorStop(0.55, '#6d3bd1'); bg.addColorStop(1, '#ff5d8f'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const font = (w, px) => `${w} ${px}px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif`;
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = font(800, 120); g.fillText('🎉', W / 2, 220);
    g.font = font(800, 92); g.fillText(t('Workout done!'), W / 2, 360);
    g.font = font(600, 54); g.globalAlpha = 0.9; g.fillText(tplName(sess.template), W / 2, 440); g.globalAlpha = 1;
    lines.slice(0, 6).forEach(([a, b], i) => {
      const col = i % 2, row = Math.floor(i / 2); const x = 90 + col * 470, y = 520 + row * 230;
      g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(x, y, 430, 200, 36); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = font(800, 76); g.fillText(a, x + 36, y + 102); g.font = font(600, 40); g.globalAlpha = 0.9; g.fillText(b, x + 36, y + 160); g.globalAlpha = 1;
    });
    g.textAlign = 'center'; g.font = font(600, 36); g.globalAlpha = 0.8; g.fillText(fmtDate(sess.date, { day: 'numeric', month: 'long', year: 'numeric' }) + ' · Gym Log', W / 2, H - 70);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const file = new File([blob], 'workout.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text); toast(t('Copied. Paste it anywhere.'));
  } catch (e) { if (e?.name !== 'AbortError') { try { await navigator.clipboard.writeText(text); toast(t('Copied. Paste it anywhere.')); } catch (_) {} } }
}
/** Confetti burst on a canvas above the page (removed after ~4 s). */
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
  const dpr = window.devicePixelRatio || 1; const W = innerWidth, H = innerHeight;
  c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
  const colors = ['#ff7a45', '#ffd23f', '#3ddc84', '#6b7aff', '#ff5d8f', '#38c6f4', '#ffffff'];
  const P = Array.from({ length: 170 }, (_, i) => ({
    x: W / 2 + (Math.random() - 0.5) * 60, y: H * 0.32, vx: (Math.random() - 0.5) * 15, vy: -Math.random() * 15 - 4,
    w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, col: colors[i % colors.length],
  }));
  const t0 = performance.now(); let last = t0;
  const step = (now) => {
    const dt = Math.min(2, (now - last) / 16.7); last = now;
    g.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += 0.35 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.r * 2)), p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1); g.restore();
    }
    if (now - t0 < 4200) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

// ───────── HISTORY ─────────
const dayKey = (d) => E.localDay(d);
/** Colour class of a workout: A, B, C or core. */
const typeCls = (s) => (E.isCoreOnly(s) ? 'tcore' : 't' + kindOf(s.template));
/** One workout in the list: date on the left, coloured by the kind of workout. */
function sessRow(s, rec) {
  const st = E.sessionStats(s); const n = Object.keys(rec.get(s.id) || {}).length; const d = new Date(s.date); const m = E.sessionMinutes(s);
  return `<button class="h-row ${typeCls(s)}" data-action="sess" data-v="${s.id}"><span class="h-date"><b>${d.getDate()}</b><small>${fmtDate(s.date, { weekday: 'short' })}</small></span>
    <span class="h-main"><b>${tplName(s.template)}</b><small>${[m != null ? `${m} ${t('min')}` : '', allTimed(s) ? plural(movesDone(s), '{n} move', '{n} moves') : plural(st.sets, '{n} set', '{n} sets')].filter(Boolean).join(' · ')}</small></span>
    ${n ? `<span class="h-rec">🏆 ${n}</span>` : ''}<span class="chev">›</span></button>`;
}
function calendar(d, cal) {
  const byDay = {};
  for (const s of d) (byDay[dayKey(new Date(s.date))] ||= []).push(s);
  const first = new Date(cal.y, cal.m, 1); const lead = (first.getDay() + 6) % 7; const days = new Date(cal.y, cal.m + 1, 0).getDate();
  const now = new Date(); const today = dayKey(now); const oldest = new Date(d[d.length - 1].date);
  const canBack = first > oldest; const canNext = cal.y * 12 + cal.m < now.getFullYear() * 12 + now.getMonth();
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  const kinds = new Map();
  for (let n = 1; n <= days; n++) {
    const k = dayKey(new Date(cal.y, cal.m, n)); const list = byDay[k] || [];
    for (const s of list) kinds.set(typeCls(s), E.isExtra(s) ? kindName(s.template) : tplName(s.template));
    const lead1 = list.find(s => !E.isCoreOnly(s)) || list[0];
    cells += `<button class="day ${lead1 ? `has ${typeCls(lead1)}` : ''} ${k === today ? 'today' : ''}" ${lead1 ? `data-action="cal-day" data-v="${k}"` : 'disabled'}><span>${n}</span>${list.length > 1 ? '<i></i>' : ''}</button>`;
  }
  return `<section class="card cal">
    <div class="b-week"><button class="btn ghost sm" data-action="cal-move" data-v="-1" ${canBack ? '' : 'disabled'} aria-label="${t('Previous month')}">‹</button>
      <button class="h-month" data-action="cal-pick">${monthName(cal.y, cal.m)} ${cal.y} <span>▾</span></button>
      <button class="btn ghost sm" data-action="cal-move" data-v="1" ${canNext ? '' : 'disabled'} aria-label="${t('Next month')}">›</button></div>
    <div class="cal-grid">${t('M T W T F S S').split(' ').map(x => `<em>${x}</em>`).join('')}${cells}</div>
    ${kinds.size ? `<div class="b-key">${[...kinds].sort(([a], [b]) => a.localeCompare(b)).map(([c, n]) => `<span><i class="${c}"></i>${n}</span>`).join('')}</div>` : ''}
  </section>`;
}
/** Sheet behind the month name: every year and month with the number of workouts. */
function monthSheet() {
  const years = new Map();
  for (const s of E.done(state)) { const x = new Date(s.date); const y = x.getFullYear(); if (!years.has(y)) years.set(y, Array(12).fill(0)); years.get(y)[x.getMonth()]++; }
  return `<h2>${t('Pick a month')}</h2>${[...years].reverse().map(([y, ms]) => `<div class="h-year"><b>${y}</b><span class="muted small">${plural(ms.reduce((a, b) => a + b, 0), '{n} workout', '{n} workouts')}</span></div>
    <div class="h-months">${ms.map((n, m) => `<button data-action="cal-go" data-v="${y}-${m}" class="${view.cal.y === y && view.cal.m === m ? 'on' : ''}" ${n ? '' : 'disabled'}>${new Date(y, m, 1).toLocaleDateString(locale(), { month: 'short' })}<small>${n || '–'}</small></button>`).join('')}</div>`).join('')}
    <button class="btn ghost" data-action="close-sheet">${t('Cancel')}</button>`;
}
/** Tiny line of the best estimated 1-rep max (or most reps / seconds) per workout, oldest to newest. */
function spark(vals) {
  if (vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals); const X = (i) => 3 + i * 58 / (vals.length - 1), Y = (v) => (hi === lo ? 13 : 23 - (v - lo) / (hi - lo) * 20);
  return `<svg class="spark" viewBox="0 0 64 26" aria-hidden="true"><polyline points="${vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/><circle cx="${X(vals.length - 1)}" cy="${Y(vals[vals.length - 1]).toFixed(1)}" r="3"/></svg>`;
}
// Graphs: overall strength, the last weeks, and a line for every exercise.
const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}%`;
const upCls = (n) => (n > 0 ? 'up' : '');
/** "60 kg × 10", "12 reps", "45 s": the set behind a point. */
const topText = (unit, x) => (+x.w ? `${num(+x.w)} kg × ${x.r}` : `${x.r} ${unit === 'sec' ? t('sec') : unit === 'min' ? t('min') : t('reps')}`);
const WEEK_STATS = [['workouts', 'Workouts'], ['minutes', 'Minutes'], ['volume', 'nav:Kg'], ['records', 'Records']];
function strengthCard(all) {
  const st = P.strength(all); const title = `<h3>${t('Your strength')} ${infoBtn('strength')}</h3>`;
  if (!st) return `<section class="card">${title}<p class="muted small">${t('Do the same exercise in two workouts and your line starts here.')}</p></section>`;
  const vals = st.points.map(p => Math.round(p.value)); const now = vals[vals.length - 1]; const best = Math.max(...vals);
  return `<section class="card">${title}<div class="p-big"><b class="${upCls(now)}">${signed(now)}</b><span>${t('since your first workouts')}<small>${plural(st.n, 'average of {n} exercise', 'average of {n} exercises')}${best > now && best > 0 ? ` · ${t('highest {x}', { x: signed(best) })}` : ''}</small></span></div>
    ${lineChart(thin(st.points, 80).map(p => ({ ...p, tip: signed(Math.round(p.value)) })), { unit: '%', height: 160, loc: locale(), label: t('Your strength') })}</section>`;
}
function weeksCard() {
  const k = view.weekStat; const w = P.weeks(state); const day = (d) => fmtDate(d, { day: 'numeric', month: 'short' });
  const UNIT = { workouts: ['{n} workout', '{n} workouts'], minutes: ['{n} min', '{n} min'], volume: ['{n} kg', '{n} kg'], records: ['{n} record', '{n} records'] };
  const say = (n) => t(UNIT[k][n === 1 ? 0 : 1], { n: num(n) }); const month = (x) => x.from.getMonth();
  const bars = w.map((x, i) => ({ value: x[k], tip: say(x[k]), name: `${day(x.from)} – ${day(new Date(x.to.getTime() - 43200000))}`, tick: (i ? month(x) !== month(w[i - 1]) : month(x) === month(w[1])) ? fmtDate(x.from, { month: 'short' }) : '' }));
  const now = w[w.length - 1][k];
  return `<section class="card"><h3>${t('Last 12 weeks')}</h3>
    <div class="seg sm">${WEEK_STATS.map(([v, n]) => `<button class="${v === k ? 'on' : ''}" data-action="week-stat" data-v="${v}">${t(n)}</button>`).join('')}</div>
    <div class="p-now"><b>${say(now)}</b> <span class="muted small">${t('This week').toLocaleLowerCase(locale())}${k === 'workouts' ? ` · ${t('goal {n}', { n: E.weekGoal(state).goal })}` : ''}</span></div>
    ${barChart(bars, { goal: k === 'workouts' ? E.weekGoal(state).goal : 0, label: t('Last 12 weeks') })}</section>`;
}
function renderProgress() {
  const all = P.allSeries(state);
  const groups = ['All', ...GROUPS.filter(g => all.some(x => EX[x.id].group === g))]; const cur = groups.includes(view.histGroup) ? view.histGroup : 'All';
  const show = all.filter(x => cur === 'All' || EX[x.id].group === cur); const lines = show.filter(x => x.list.length > 1); const once = show.filter(x => x.list.length === 1);
  const card = ({ id, unit, list }) => { const c = P.change(list);
    return `<button class="card p-ex" data-action="ex" data-v="${id}"><span class="p-head">${still(id, 'thumb')}<span class="h-main"><b>${shortName(id)}</b><small>${topText(unit, c.now.top)} · ${plural(list.length, '{n} session', '{n} sessions')}</small></span><b class="p-pct ${upCls(c.pct)}">${signed(c.pct)}</b></span>${miniLine(thin(list, 40))}</button>`; };
  const row = ({ id, unit, list }) => `<button class="h-row h-ex" data-action="ex" data-v="${id}">${still(id, 'thumb')}<span class="h-main"><b>${shortName(id)}</b><small>${topText(unit, list[0].top)}</small></span><span class="chev">›</span></button>`;
  return `${strengthCard(all)}${weeksCard()}
    <h2 class="h-head"><span>${t('Your exercises')}</span></h2>
    <div class="chips scroll">${groups.map(g => `<button class="pill ${g === cur ? 'on' : ''}" data-action="hist-group" data-v="${g}">${t(g)}</button>`).join('')}</div>
    ${lines.map(card).join('')}
    ${once.length ? `<h2 class="h-head"><span>${t('Done once')}</span><small>${t('the line starts at the 2nd time')}</small></h2><section class="card h-list">${once.map(row).join('')}</section>` : ''}`;
}
/** Progress of one exercise, on its own page: first / best / now and a large line. */
function progressCard(id) {
  const { unit, list } = P.series(id, state); if (!list.length) return '';
  const kinds = unit === 'kg' ? [['value', 'Strength'], ['weight', 'nav:Weight'], ['volume', 'Total kg']] : [];
  const k = kinds.some(([x]) => x === view.exStat) ? view.exStat : 'value';
  const span = (Date.now() - new Date(list[0].date)) / 86400000; const ranges = [[90, '3 months'], [365, '1 year'], [0, 'All']].filter(([d]) => !d || span > d);
  const inRange = P.lastDays(list, view.exRange); const pts = inRange.length ? inRange : list; const on = inRange.length && ranges.some(([d]) => d === view.exRange) ? view.exRange : 0;
  const u = unit === 'sec' ? t('sec') : unit === 'min' ? t('min') : unit === 'reps' ? t('reps') : 'kg'; const c = P.change(pts, k); const show = (p) => `${num(p[k])} <small>${u}</small>`;
  const what = k === 'weight' ? t('Heaviest weight in each workout') : k === 'volume' ? t('Weight × reps, all sets of a workout together') : unit === 'kg' ? t('What you could lift once, estimated from your best set') : t('Best set of each workout');
  return `<section class="card"><h3>${t('Progress')}</h3>
    ${kinds.length ? `<div class="seg sm">${kinds.map(([x, n]) => `<button class="${x === k ? 'on' : ''}" data-action="ex-stat" data-v="${x}">${t(n)}</button>`).join('')}</div>` : ''}
    ${pts.length > 1 ? `<div class="p-big"><b class="${upCls(c.pct)}">${signed(c.pct)}</b><span>${t('nav:since {d}', { d: fmtDate(c.first.date, { day: 'numeric', month: 'short', year: 'numeric' }) })}</span></div>` : ''}
    ${lineChart(thin(pts, 80).map(p => ({ date: p.date, value: p[k], best: p === c.best && pts.length > 1, tip: k === 'volume' ? `${num(p.volume)} kg` : k === 'weight' ? `${num(p.weight)} kg` : topText(unit, p.top) })), { unit: u, height: 190, loc: locale(), label: t('Progress') })}
    ${pts.length > 1 ? `<div class="b-stats p-3"><div><span>${t('First')}</span><b>${show(c.first)}</b></div><div><span><i></i>${t('Best')}</span><b>${show(c.best)}</b></div><div><span>${t('Now')}</span><b>${show(c.now)}</b></div></div>` : `<p class="muted small center">${t('One workout so far. The line starts at the 2nd time.')}</p>`}
    ${ranges.length > 1 ? `<div class="chips p-range">${ranges.map(([d, n]) => `<button class="pill ${d === on ? 'on' : ''}" data-action="ex-range" data-v="${d}">${t(n)}</button>`).join('')}</div>` : ''}
    <p class="muted small center">${what}</p></section>`;
}
function renderHistory() {
  if (view.detail?.type === 'session') return renderSessionDetail(view.detail.id);
  const d = E.done(state).slice().reverse();
  const toggle = `<div class="seg"><button class="${view.histMode === 'progress' ? 'on' : ''}" data-action="hist-mode" data-v="progress">${t('Progress')}</button><button class="${view.histMode === 'sessions' ? 'on' : ''}" data-action="hist-mode" data-v="sessions">${t('Workouts')}</button></div>`;
  const head = `<header class="top"><h1>${t('History')}</h1></header>${toggle}`;
  if (!d.length) return `${head}<div class="card empty">${t('Your finished workouts will appear here.')}</div>`;
  if (view.histMode === 'progress') return head + renderProgress();
  if (!view.cal) { const x = new Date(); view.cal = { y: x.getFullYear(), m: x.getMonth() }; }
  const rec = B.recordMap(state); const inMonth = (s, c) => { const x = new Date(s.date); return x.getFullYear() === c.y && x.getMonth() === c.m; };
  const block = (title, list) => `<h2 class="h-head"><span>${title}</span><small>${plural(list.length, '{n} workout', '{n} workouts')}</small></h2><section class="card h-list">${list.map(s => sessRow(s, rec)).join('')}</section>`;
  const name = (c) => `${monthName(c.y, c.m)} ${c.y}`;
  // the list follows the month in the calendar; "all workouts" shows every month below each other
  let list;
  if (view.histAll) {
    const months = new Map(); for (const s of d) { const x = new Date(s.date); const k = x.getFullYear() * 12 + x.getMonth(); if (!months.has(k)) months.set(k, []); months.get(k).push(s); }
    list = [...months].map(([k, l]) => block(name({ y: Math.floor(k / 12), m: k % 12 }), l)).join('');
  } else {
    const l = d.filter(s => inMonth(s, view.cal));
    list = l.length ? block(name(view.cal), l) : `<div class="card empty">${t('No workouts in this month.')}</div>`;
  }
  return `${head}${calendar(d, view.cal)}${list}<button class="btn ghost h-del" data-action="hist-all">${view.histAll ? t('Show only {m}', { m: name(view.cal) }) : t('Show all workouts ({n})', { n: d.length })}</button>`;
}
function renderSessionDetail(id) {
  const s = state.sessions.find(x => x.id === id);
  if (!s) { view.detail = null; return renderHistory(); }
  const w = s.warmup || {}; const ws = E.warmupStats(w, state.settings.profile); const st = E.sessionStats(s);
  const rec = B.recordMap(state).get(s.id) || {}; const mins = E.sessionMinutes(s); const kcal = E.sessionCalories(s, state.settings.profile);
  const stat = (v, label) => (v ? `<div><b>${v}</b><span>${label}</span></div>` : '');
  // "3 × 12 · 30 kg" when all sets are the same, else one label per set; the record set gets the cup
  const sets = (it, k) => {
    const l = it.sets.filter(x => x.done); if (!l.length) return `<em>${t('skipped')}</em>`;
    if (l.length > 1 && !(k in rec) && l.every(x => +x.w === +l[0].w && +x.r === +l[0].r)) return `<i>${l.length} × ${l[0].r}${unitS(it)}${+l[0].w ? ` · ${+l[0].w} kg` : ''}</i>`;
    return it.sets.map((x, n) => (x.done ? `<i class="${rec[k] === n ? 'rec' : ''}">${rec[k] === n ? '🏆 ' : ''}${setText(it, x)}</i>` : '')).join('');
  };
  const row = (it, k) => `<button class="h-row h-ex" data-action="ex" data-v="${it.exId}">${anim(it.exId, 'thumb')}<span class="h-main"><b>${exName(it.exId)}</b><span class="h-sets">${sets(it, k)}</span></span><span class="chev">›</span></button>`;
  let title = { main: t('Main block'), core: t('Core'), extra: focusName(s.items.find(i => i.block === 'extra')?.focus), finisher: t('Finisher'), cardio: t('Cardio'), stretch: t('Stretch') };
  if (s.items.some(i => i.block === 'mobility')) title = { mobility: t('Warm-up moves'), ...title };
  const items = Object.keys(title).map(b => { const l = s.items.map((it, k) => (it.block === b ? row(it, k) : '')).join('');
    return l && `<h3 class="block-h">${title[b]}</h3><section class="card h-list">${l}</section>`; }).join('');
  return `<header class="top"><button class="btn ghost sm" data-action="back">‹ ${t('nav:Back')}</button><h1 class="h-title ${typeCls(s)}">${tplName(s.template)}</h1>
    <div class="sub">${fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${s.endedAt ? ` · ${fmtTime(s.startedAt)}–${fmtTime(s.endedAt)}` : ''}</div></header>
  <section class="card"><div class="b-stats h-stats">${stat(mins, t('minutes'))}${allTimed(s) ? stat(movesDone(s), t('moves')) : stat(st.sets, t('sets'))}${stat(st.volume ? num(st.volume) : 0, t('kg in total'))}${stat(kcal ? '~' + kcal : 0, 'kcal')}</div>
    ${E.noWarm(s) ? '' : view.warmEdit === s.id ? `<div class="h-warm"><div class="row"><b>${warmName(s)} · ${exName(w.exId).split(' (')[0]}</b><button class="btn sm" data-action="hw-edit" data-v="">${t('Done')}</button></div>
        ${warmFields(w, 'hw', s.id)}<div class="wstats" id="hw-stats">${warmStatsHtml(ws)}</div></div>`
      : `<p class="muted small center">${warmName(s)}: ${exName(w.exId).split(' (')[0]} · ${w.sec > 0 ? mmss(w.sec) : (w.minutes || 0) + ' ' + t('min')}${w.km ? ` · ${w.km} km` : ''}${ws.kmh ? ` · ${ws.kmh.toFixed(1)} km/h` : ''}${ws.kcal ? ` · ~${ws.kcal} kcal` : ''}${w.done ? ' ✓' : ''} <button class="btn ghost sm" data-action="hw-edit" data-v="${s.id}">✎ ${t('Edit')}</button></p>`}</section>
  ${allTimed(s) ? '' : `<button class="btn ghost ed-open" data-action="edit-sess" data-v="${s.id}">✎ ${t('Edit weights and reps')}</button>`}
  ${items}
  <button class="btn danger-ghost h-del" data-action="del-sess" data-v="${s.id}">${t('Delete this session')}</button>`;
}

// ───────── ACTIVITIES (js/outdoorview.js) ─────────
const acts = activityTab({ state, view, esc, num: (n) => num(n), fmtDate, fmtTime, localDay: E.localDay, saveMeta, saveActs, confirmSheet, toast, render,
  saveStrava: async (k, v) => { await db.set(k, v); state[k] = v; }, busy: () => !!E.active(state) });

// ───────── EXTRA PLANS (js/extrasview.js) ─────────
const plans = extrasTab({ state, view, still, exName, targetText, blockName, saveMeta: () => saveMeta(), begin: (s) => beginSession(s) });

// ───────── BODY ─────────
const inTime = (h) => (h < 20 ? t('in ~{n} h', { n: Math.max(1, Math.round(h)) }) : Math.round(h / 24) <= 1 ? t('in ~1 day') : t('in ~{n} days', { n: Math.round(h / 24) }));
const num = (n) => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
function renderBody() {
  const w = B.weekSummary(state, view.bodyWeek); const p = B.weekSummary(state, view.bodyWeek - 1);
  const older = E.done(state).some(s => new Date(s.date) < w.from);
  const day = (d) => fmtDate(d, { day: 'numeric', month: 'short' });
  const name = view.bodyWeek === 0 ? t('This week') : view.bodyWeek === -1 ? t('Last week') : t('{n} weeks ago', { n: -view.bodyWeek });
  const stat = (v, prev, label) => `<div><b>${v}</b><span>${label}</span><small>${t('before: {x}', { x: prev })}</small></div>`;
  const worked = view.bodyMode === 'worked';
  let map; let list;
  if (worked) {
    map = bodyMap(m => 'h' + B.setLevel(B.muscleSets(w.sessions, m)), [t('Muscles worked'), t('FRONT'), t('BACK')]);
    list = `<div class="b-key"><span><i class="h1"></i>${t('under 4 sets')}</span><span><i class="h2"></i>4–9</span><span><i class="h3"></i>10+</span>${infoBtn('bodysets')}</div>
      ${B.BODY_GROUPS.map(g => { const n = B.muscleSets(w.sessions, g.ids);
        return `<div class="b-row ${n ? '' : 'zero'}"><span>${t(g.name)}</span><div><i class="h${B.setLevel(n)}" style="width:${Math.min(100, n * 10)}%"></i></div><b>${n ? num(n) : '–'}</b></div>`; }).join('')}`;
  } else {
    const left = (ids) => B.restLeft(state, ids);
    const rows = B.BODY_GROUPS.map(g => ({ g, h: left(g.ids) }));
    const tired = rows.filter(x => x.h > 0).sort((a, b) => b.h - a.h); const ready = rows.filter(x => x.h <= 0);
    const next = E.nextTemplate(state); const main = E.buildSession(next, state).items.filter(i => i.block === 'main').flatMap(i => EX[i.exId].pm);
    const wait = tired.filter(x => x.g.ids.some(m => main.includes(m)));
    map = bodyMap(m => (left(m) > 0 ? 'tired' : 'h2'), [t('Muscles resting'), t('FRONT'), t('BACK')]);
    list = `<div class="b-key"><span><i class="h2"></i>${t('Ready')}</span><span><i class="tired"></i>${t('Resting')}</span>${infoBtn('bodyrest')}</div>
      <p class="b-next">${t('Next: {w}.', { w: `<b>${tplName(next)}</b>` })} ${wait.length ? t('Still resting: {m} ({x}).', { m: wait.map(x => t(x.g.name)).join(', '), x: inTime(wait[0].h) }) : t('The muscles it needs are ready.')}</p>
      ${tired.map(x => `<div class="b-line"><span>${t(x.g.name)}</span><b>${inTime(x.h)}</b></div>`).join('')}
      ${ready.length ? `<div class="b-line"><span>${ready.length === rows.length ? t('All muscles') : ready.map(x => t(x.g.name)).join(', ')}</span><b class="ok">${t('Ready')} ✓</b></div>` : ''}`;
  }
  return `<header class="top"><h1>${t('nav:Body')}</h1></header>
  <section class="card">
    <div class="b-week"><button class="btn ghost sm" data-action="body-week" data-v="-1" ${older ? '' : 'disabled'} aria-label="${t('Previous week')}">‹</button><div><b>${name}</b><div class="muted small">${day(w.from)} – ${day(new Date(w.to.getTime() - 43200000))}</div></div><button class="btn ghost sm" data-action="body-week" data-v="1" ${view.bodyWeek < 0 ? '' : 'disabled'} aria-label="${t('Next week')}">›</button></div>
    <div class="b-stats">${stat(w.workouts, p.workouts, t('workouts'))}${stat(w.minutes, p.minutes, t('minutes'))}${stat(w.sets, p.sets, t('sets'))}${stat(w.records, p.records, t('records'))}</div>
    <p class="muted small center">${t('Total lifted: {a} kg (the week before: {b} kg)', { a: num(w.volume), b: num(p.volume) })}</p>
  </section>
  <section class="card">
    <div class="seg sm"><button class="${worked ? 'on' : ''}" data-action="body-mode" data-v="worked">${t('Worked')}</button><button class="${worked ? '' : 'on'}" data-action="body-mode" data-v="rest">${t('nav:Resting')}</button></div>
    <div class="mm-wrap b-map">${map}</div>${list}
  </section>
  ${bodyLog()}`;
}
/** Weight and measurements: the latest value, a chart, and every entry (tap to change). */
function bodyLog() {
  const log = B.cleanBody(state.settings.body);
  const add = `<div class="actions b-add"><button class="btn ghost" data-action="body-add">${t('+ Add today')}</button><button class="btn ghost" data-action="body-import">${t('Bring in values')}</button></div>`;
  if (!log.length) return `<section class="card"><h3>${t('Weight & measurements')}</h3><p class="muted small">${t('Write down your weight, body fat, muscle or waist now and then to see how it changes. Fill in only what you want.')}</p>${add}</section>`;
  const have = B.METRICS.filter(([k]) => log.some(x => x[k])); const mk = B.makeup(log);
  const [k, , unit] = have.find(([x]) => x === view.metric) || have[0];
  const pts = B.bodyPoints(log, k); const last = pts[pts.length - 1];
  const from = pts.find(x => (new Date(last.date) - new Date(x.date)) <= 31 * 86400000); const diff = Math.round((last.value - from.value) * 10) / 10;
  const date = (d) => fmtDate(d + 'T12:00:00', { day: 'numeric', month: 'short' });
  return `<section class="card"><h3>${t('Weight & measurements')}</h3>
    ${have.length > 1 ? `<div class="chips">${have.map(([x, n]) => `<button class="pill ${x === k ? 'on' : ''}" data-action="body-metric" data-v="${x}">${t(n)}</button>`).join('')}</div>` : ''}
    <div class="b-now"><b>${num(last.value)}</b> ${unit}<span class="muted small">${date(last.date)}${from !== last ? ` · ${diff > 0 ? '+' : diff < 0 ? '−' : ''}${num(Math.abs(diff))} ${unit} ${t('since {d}', { d: date(from.date) })}` : ''}</span></div>
    ${pts.length > 1 ? lineChart(thin(pts, 60), { unit, loc: locale() }) : ''}
    ${mk ? `<div class="b-make"><h4 class="set-h">${t('Made up of')} <small>${date(mk.d)}</small></h4>
      <div class="b-bar">${[['muscle', mk.muscle], ['other', mk.other], ['fat', mk.fat]].map(([c, v]) => (v ? `<i class="m-${c}" style="width:${v / mk.weight * 100}%"></i>` : '')).join('')}</div>
      <div class="b-key">${mk.muscle ? `<span><i class="m-muscle"></i>${t('Muscle')} ${num(mk.muscle)} kg</span>` : ''}<span><i class="m-other"></i>${mk.muscle ? t('Water, bones, organs') : t('Everything but fat')} ${num(mk.other)} kg</span><span><i class="m-fat"></i>${t('Fat')} ${num(mk.fat)} kg</span></div></div>` : ''}${add}
    <details class="b-all" data-grp="body-log" ${view.histOpen['body-log'] ? 'open' : ''}><summary>${t('All entries')} (${log.length})</summary>${log.slice(view.bodyAll ? 0 : -30).reverse().map(x => `<div class="b-line link" data-action="body-add" data-v="${x.d}"><span>${fmtDate(x.d + 'T12:00:00', { day: 'numeric', month: 'short', year: 'numeric' })}</span><b>${entryText(x)} ›</b></div>`).join('')}${log.length > 30 && !view.bodyAll ? `<button class="btn ghost sm" data-action="body-all">${t('Show all')}</button>` : ''}</details></section>${bodyLink()}`;
}
/** Under the measurements: what they do to the plan; opens the Coach. */
function bodyLink() {
  const p = BP.bodyPlan(state);
  return `<button class="card row link lib-link" data-action="tab" data-v="coach">${icon('coach')}<span class="ex-title"><b>${p.goal ? bodyWords(p)[0] : t('Let these values shape your plan')}</b><small>${p.goal ? t('What it means for your plan') : t('Choose a goal in the Coach tab')}</small></span><span class="chev">›</span></button>`;
}
/** Long lists: at most n points, evenly spread, always with the first and the newest. */
const thin = (pts, n) => (pts.length <= n ? pts : Array.from({ length: n }, (_, i) => pts[Math.round(i * (pts.length - 1) / (n - 1))]));
/** One line per day: the first three values, then how many more there are. */
function entryText(x) {
  const have = B.METRICS.filter(([m]) => x[m]);
  return have.slice(0, 3).map(([m, n, u]) => `${m === 'weight' ? '' : t(n) + ' '}${num(x[m])}${u ? ' ' + u : ''}`).join(' · ') + (have.length > 3 ? ` · +${have.length - 3}` : '');
}
/** Your newest weight is also used for the calories. days: the days that just changed. */
function useNewestWeight(days) {
  const w = B.bodyPoints(state.settings.body, 'weight').pop();
  if (w && days.includes(w.date)) state.settings.profile.weightKg = w.value;
}
/** Values read from text or a file. One day opens in the form to check; more days ask first. */
function offerBody(rows, note = '') {
  if (!rows.length) { alert(t('No measurements found. Your saved values were not changed.')); return; }
  if (rows.length === 1) { const { d, ...draft } = rows[0]; view.sheet = { type: 'body', d, draft, note }; render(); return; }
  const m = B.mergeBody(state.settings.body, rows);
  if (!m.added) { view.sheet = null; render(); toast(t('Everything in it is already saved.')); return; }
  const day = (d) => fmtDate(d + 'T12:00:00', { day: 'numeric', month: 'short', year: 'numeric' });
  const kinds = B.METRICS.filter(([k]) => rows.some(r => r[k])).map(([, n]) => t(n)).join(', ');
  confirmSheet(t('Add these values?'), t('{n} new values on {days} days, {from} – {to}: {kinds}. Values you already saved stay as they are.', { n: m.added, days: m.days, from: day(rows[0].d), to: day(rows[rows.length - 1].d), kinds }), t('Add'), async () => {
    state.settings.body = B.mergeBody(state.settings.body, rows).list; useNewestWeight(rows.map(r => r.d));
    await saveMeta(); toast(t('Added.'));
  });
}
const bodyImport = () => import('./bodyimport.js'); // loaded only when needed: it uses newer Safari features (16.4+)
const SHORTCUT = 'Gym Log'; // the name the user gives the iPhone shortcut
function importSheet() {
  const step = (list) => `<ol class="steps">${list.map(x => `<li>${x}</li>`).join('')}</ol>`;
  return `<h2>${t('Bring in values')}</h2><p class="muted small">${t('Everything is read on this phone. Nothing is sent anywhere.')}</p>
    <section class="b-imp"><h3>${t('Evolt or another body scan')}</h3>
      ${step([t('Take screenshots of your result. In Evolt: the Summary and Body Composition parts.'), t('Choose them all here. The app reads the numbers and fills in the form.')])}
      <label class="btn">${t('Choose screenshots')}<input type="file" accept="image/*" multiple data-field="scan-files" hidden></label><p class="muted small" id="scan-progress" role="status"></p>
      <details><summary>${t('Paste text instead')}</summary><button class="btn ghost" data-action="body-paste">${t('Paste')}</button><textarea id="body-text" placeholder="${t('Paste or type here, for example: Body fat 20 %')}"></textarea><button class="btn ghost" data-action="body-read">${t('Read this text')}</button></details></section>
    <section class="b-imp"><h3>Apple Health</h3><p class="muted small">${t('Weight, body fat, lean mass and waist.')}</p>
      <details><summary>${t('All past values, from a file')}</summary>
        ${step([t('Health app → your picture at the top right → Export All Health Data. This can take a few minutes.'), t('Choose Save to Files.'), t('Pick that export.zip here.')])}
        <label class="btn">${t('Choose the file')}<input type="file" accept=".zip,.xml,application/zip,text/xml,application/xml" data-field="health-file" hidden></label><p class="muted small" id="health-progress"></p></details>
      <details><summary>${t('Newest values, with a shortcut')}</summary><p class="small">${t('Set it up once in the Shortcuts app:')}</p>
        ${step([t('New shortcut, named <b>{n}</b>.', { n: SHORTCUT }), t('Add <b>Find Health Samples</b> three times: Weight, Body Fat Percentage, Lean Body Mass. In each: sort by Start Date, Latest First, limit 1.'),
          t('Add <b>Text</b> with three lines, one for each result: <b>Weight</b>, <b>Body fat</b>, <b>Lean mass</b>. After each word put the result’s Value, Unit and Start Date.'), t('Add <b>Copy to Clipboard</b> with that text.')])}
        <p class="small">${t('From then on: run it, come back here, tap Paste.')}</p>
        <div class="actions"><a class="btn ghost" href="shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}">${t('Run the shortcut')}</a><button class="btn" data-action="body-paste">${t('Paste')}</button></div></details></section>
    <button class="btn ghost" data-action="close-sheet">${t('Cancel')}</button>`;
}
function bodySheet(d, draft, note) {
  const log = B.cleanBody(state.settings.body); const saved = log.find(x => x.d === d); const e = draft ? { ...saved, ...draft } : saved; const prev = log.filter(x => x.d < d).reverse();
  const hint = (k) => prev.find(x => x[k])?.[k] ?? (k === 'weight' ? state.settings.profile.weightKg : '');
  return `<h2>${t('Weight & measurements')}</h2><p class="muted small">${draft ? (note || t('Check the numbers before you save.')) : t('Fill in only what you measured. The grey numbers are from last time.')}</p>
    <label class="field">${t('Date')}<input type="date" class="txt" data-field="body-date" value="${d}" max="${E.localDay()}"></label>
    ${[['', B.METRICS.slice(0, 1)], [t('Body composition'), B.COMPOSITION], [t('Tape measure'), B.TAPE]].map(([title, list]) => `${title ? `<h4 class="set-h">${title}</h4>` : ''}<div class="prof">${list.map(([k, n, u]) => `<label>${t(n)}${u ? ` (${u})` : ''}<input type="number" inputmode="decimal" step="0.1" class="num" data-body="${k}" value="${e?.[k] ?? ''}" placeholder="${hint(k)}"></label>`).join('')}</div>`).join('')}
    <div class="actions stack"><button class="btn" data-action="body-save">${t('Save')}</button>${saved && !draft ? `<button class="btn danger-ghost" data-action="body-del">${t('Delete')}</button>` : ''}<button class="btn ghost" data-action="close-sheet">${t('Cancel')}</button></div>`;
}

// ───────── EXERCISE DETAIL ─────────
function renderExercise(id) {
  const ex = EX[id];
  const h = E.history(id, state).slice().reverse();
  const progress = ex.group === 'Stretch' ? '' : progressCard(id); const first = view.tab === 'history'; // from History the graph comes first
  const excluded = state.settings.excluded.includes(id);
  return `<header class="top row"><button class="btn ghost sm" data-action="back">‹ ${t('nav:Back')}</button></header>
  <h1 class="pad">${ex.name}</h1>
  <div class="pad muted">${ex.equip} · ${t(ex.group)}</div>
  ${first ? progress : ''}${anim(id, 'large')}${first ? '' : progress}
  <section class="card"><h3>${ex.group === 'Stretch' ? t('Muscles stretched') : t('Muscles worked')}</h3>${muscleMap(ex.pm, ex.sm)}${muscleLegend(ex.pm, ex.sm)}</section>
  <section class="card"><h3>${t('How to')}</h3><div class="tags">${safety(ex)}</div>${howTo(ex)}</section>
  <section class="card"><h3>${t('My notes')} ${infoBtn('notes')}</h3>
    <textarea data-field="note" data-v="${id}" placeholder="${t('e.g. seat 4, back pad 2, use the left machine')}">${esc(state.notes[id] || '')}</textarea></section>
  ${h.length ? `<section class="card"><h3>${t('All sessions')}</h3>${h.slice().reverse().map(x => `<div class="last-row"><span>${fmtDate(x.date, { day: 'numeric', month: 'short', year: '2-digit' })}</span><span>${x.sets.map(s => (+s.w ? `${+s.w}×` : '') + s.r).join(' · ')}</span></div>`).join('')}</section>` : ''}
  <button class="btn ${excluded ? '' : 'ghost'}" data-action="exclude" data-v="${id}">${excluded ? t('✓ Marked as not in my gym (tap to restore)') : t('Not available in my gym')}</button>`;
}

// ───────── CORE / FOCUS AREA ─────────
// One tab for every focus area: today's mix (3 moves), your progress, and all moves as pictures. Explanations are on the page of a move.
const pic = (id) => `<span class="pic">${still(id, 'tile')}</span>`;
const MIX_ROLE = { up: 'Get better', back: "It's been a while", again: 'Once more', new: 'New for you' };
const MIX_KEY = 'gym-mix'; // today's mix, so it stays the same all day. Only a suggestion, so it isn't kept with the workout data.
function todayMix(shuffle = false) {
  let m = view.mix; if (!m) { try { m = JSON.parse(localStorage.getItem(MIX_KEY)); } catch (_) { /* private mode */ } }
  if (shuffle || !F.mixValid(m, state)) {
    const n = shuffle && m ? (m.n || 0) + 1 : 0;
    m = { day: E.localDay(), area: focusKey(), n, items: F.makeMix(state, n) };
    try { localStorage.setItem(MIX_KEY, JSON.stringify(m)); } catch (_) { /* private mode */ }
  }
  return (view.mix = m);
}
const doneToday = () => { const d = E.localDay(); return new Set(E.done(state).filter(s => E.localDay(new Date(s.date)) === d).flatMap(s => s.items.filter(i => i.sets.some(x => x.done)).map(i => i.exId))); };
/** Five skills as one shape: the further out, the higher the level. Tap a skill to open it. */
function skillShape() {
  const at = (i, r) => { const a = (i * 72 - 90) * Math.PI / 180; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; };
  const line = (f) => CORE_ORDER.map((k, i) => at(i, f(k)).map(v => v.toFixed(1)).join(',')).join(' ');
  const size = (k) => 16 + 74 * F.skillPart(k, state);
  return `<div class="shape"><svg viewBox="0 0 200 200" aria-hidden="true">${[90, 65, 40].map(r => `<polygon class="web" points="${line(() => r)}"/>`).join('')}
    <polygon class="me" points="${line(size)}"/>${CORE_ORDER.map((k, i) => { const [x, y] = at(i, size(k)); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5"/>`; }).join('')}</svg>
    ${CORE_ORDER.map((k, i) => `<button class="s${i}" data-action="core-open" data-v="${k}"><b>${t(CORE_SKILLS[k].name)}</b><small>${t('Level {n}', { n: state.core.levels[k] || 1 })}</small></button>`).join('')}</div>`;
}
function gainRows(area) {
  const all = F.gains(state, area); if (!all.length) return `<p class="muted small">${t('Do the same move in two workouts and your progress shows up here.')}</p>`;
  return all.slice(0, 3).map(g => `<button class="gain" data-action="focus-open" data-v="${g.id}"><span>${shortName(g.id)}</span>${spark(g.vals)}<b class="${g.pct > 0 ? 'up' : ''}">${g.pct > 0 ? '+' : g.pct < 0 ? '−' : ''}${Math.abs(g.pct)}%</b></button>`).join('');
}
function weekBars(area) {
  const w = F.weekSets(state, area); const now = w[w.length - 1]; const top = Math.max(F.WEEK_GOAL, ...w);
  const show = (n) => (Math.round(n * 2) / 2).toLocaleString(locale());
  return `<div class="wk"><div><b>${show(now)}<small> / ${F.WEEK_GOAL}</small></b><span>${t('sets this week')}</span></div>
    <div class="wk-bars" role="img" aria-label="${t('Sets in the last 4 weeks')}: ${w.map(show).join(', ')}">${w.map((n, i) => `<i class="${i === w.length - 1 ? 'now' : ''}" style="height:${n ? Math.max(8, n / top * 100) : 4}%"></i>`).join('')}</div></div>`;
}
function renderCore() {
  if (view.detail?.type === 'core') return renderCoreLog();
  const area = focusKey(); const core = area === 'core'; const c = state.core; const today = doneToday();
  const moves = F.focusMoves(area, state); const tried = F.doneMap(state);
  const fresh = moves.filter(id => !tried.has(id)); const known = moves.filter(id => tried.has(id)).sort((a, b) => tried.get(b).last.localeCompare(tried.get(a).last));
  const tab = view.moveTab || (fresh.length ? 'new' : 'done'); const list = tab === 'new' ? fresh : known;
  const mix = todayMix().items; const left = mix.filter(x => !today.has(x.ex));
  const next = [1, 5, 10, 25, 50, 100].find(n => c.coreSessions < n);
  return `<header class="top fo-top"><button class="fo-pick" data-action="focus-pick" aria-label="${t('Focus area')}: ${focusName()}"><h1>${focusName()}</h1><span>▾</span></button>${infoBtn('focus')}</header>
  ${mix.length ? `<section class="hero mix">
    <div class="mix-head"><div><div class="hero-title">${left.length ? t("Today's mix") : t('Mix done!')}</div><div class="hero-meta">${left.length ? `${t('{n} moves', { n: mix.length })} · ~${F.mixMinutes(mix.map(x => F.itemFor(x.key, area, state)))} ${t('min')}` : t('Shuffle if you want more.')}</div></div>
      <button class="btn ghost sm" data-action="mix-shuffle">⟳ ${t('Shuffle')}</button></div>
    <div class="mix-row">${mix.map((x, i) => `<button class="${today.has(x.ex) ? 'ok' : ''}" data-action="mix-open" data-v="${i}">${pic(x.ex)}<small class="r-${x.role}">${t(MIX_ROLE[x.role])}</small><b>${shortName(x.ex)}</b></button>`).join('')}</div>
    ${left.length ? `<button class="btn big" data-action="mix-start">▶ ${left.length < mix.length ? t('Continue') : t('Start')}</button>` : ''}
  </section>` : ''}
  <h2 class="block-h">${core ? t('Your skills') : t('Your progress')} ${infoBtn(core ? 'ladder' : 'gains')}</h2>
  <section class="card">${core ? skillShape() : gainRows(area)}${weekBars(area)}</section>
  <h2 class="block-h">${t('All moves')}</h2>
  <div class="seg"><button class="${tab === 'new' ? 'on' : ''}" data-action="move-tab" data-v="new">${t('Not tried yet')} · ${fresh.length}</button><button class="${tab === 'done' ? 'on' : ''}" data-action="move-tab" data-v="done">${t('Tried')} · ${known.length}</button></div>
  ${list.length ? `<div class="tiles">${list.map(id => `<button class="${today.has(id) ? 'ok' : ''}" data-action="focus-open" data-v="${id}">${pic(id)}<b>${shortName(id)}</b></button>`).join('')}</div>`
    : `<div class="card empty">${moves.length ? (tab === 'new' ? t('You tried them all 🎉') : t('Nothing yet. Start with the mix above.')) : t('No move fits your injuries and your gym right now.')}</div>`}
  ${core ? `<div class="fo-foot">🔥 ${t('{n} in a row', { n: c.streak })} · ${t('{n} core sessions', { n: c.coreSessions })}${next ? ` · ${t('next badge at {n}', { n: next })}` : ''}</div>` : ''}`;
}
/** Opens the page of one move. key = a ladder skill or an exercise. */
function openMove(key, mixAt = null) {
  const area = focusKey();
  view.coreDraft = { key: CORE_SKILLS[key] ? key : null, focus: area === 'core' ? undefined : area, item: { ...F.itemFor(key, area, state), added: true }, startedAt: Date.now(), mixAt };
  view.detail = { type: 'core' }; stopRest(); window.scrollTo(0, 0);
}
/** The next move of the mix that isn't done or skipped, or the end of it. */
function nextInMix() {
  const run = view.mixRun; const today = doneToday(); const items = todayMix().items;
  const i = items.findIndex((x, k) => !today.has(x.ex) && !run.skip.includes(k));
  if (i >= 0) return openMove(items[i].key, i);
  view.coreDraft = null; view.detail = null; view.mixRun = null; stopRest(); window.scrollTo(0, 0);
  if (run.sets) view.sheet = { type: 'mix-done', ...run };
}
function mixDoneSheet(r) {
  const fact = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  return `<div class="mix-done"><div class="big-ok">✓</div><h2>${r.skip.length ? t('Nice work!') : t('Mix done!')}</h2>
    <div class="stats">${fact(r.moves.length, t(r.moves.length === 1 ? 'move' : 'moves'))}${fact(r.sets, t('sets'))}${r.fresh ? fact('+' + r.fresh, t('new for you')) : ''}</div>
    <div class="mix-row">${r.moves.map(id => `<div>${pic(id)}<b>${shortName(id)}</b></div>`).join('')}</div>
    ${r.events.map(e => `<p class="lvl-up">⬆ ${tDyn(e.text)}</p>`).join('')}
    <button class="btn big" data-action="close-sheet">${t('OK')}</button></div>`;
}
/** Every focus area with its muscles; the choice also sets the extra part of the workouts. */
const focusSheet = () => `<h2>${t('Focus area')}</h2><p class="muted small">${t('Also changes the extra moves in your workouts. Your core levels stay saved.')}</p>
  <div class="tpl-cards fo-areas">${Object.keys(FOCUS_AREAS).map(k => `<button class="tpl-card ${k === focusKey() ? 'on' : ''}" data-action="focus-set" data-v="${k}"><div class="tpl-map">${bodyMap(ms => (ms.some(m => F.FOCUS_MUSCLES[k].includes(m)) ? 'h3' : 'h0'), [t('Muscles worked'), '', ''])}</div><b>${focusName(k)}</b></button>`).join('')}</div>`;

/** One move: picture, how to do it, today's sets (weight only where it applies, timer for holds), then Log. */
function renderCoreLog() {
  const dr = view.coreDraft; const it = dr.item; const ex = EX[it.exId];
  const skill = CORE_SKILLS[dr.key]; const mix = dr.mixAt != null && view.mixRun ? todayMix().items : null;
  const hasW = ex.inc > 0;
  const doneN = it.sets.filter(x => x.done).length;
  const max = skill?.levels.length;
  return `<header class="top row"><button class="btn ghost sm" data-action="core-close">‹ ${focusName(dr.focus || 'core')}</button>${mix ? `<div class="sub">${t("Today's mix")} · ${dr.mixAt + 1}/${mix.length}</div>` : ''}</header>
  <h1 class="pad">${ex.name}</h1>
  <div class="pad muted">${it.sets.length} × ${it.target.r}${it.unit === 'sec' ? ' s' : ''}${sideTxt(it)}</div>
  <section class="card core-media">${swipeMedia(it.exId, 'core-' + it.exId)}
    ${howTo(ex, true)}</section>
  <h2 class="block-h">${t('Your sets today')} ${infoBtn('corelog')}</h2>
  <section class="card">
    ${state.notes[it.exId] ? `<div class="setup">📝 ${t('My note:')} ${esc(state.notes[it.exId])}</div>` : ''}
    ${setsTable(it, hasW)}
    <div class="actions"><button class="btn ghost sm" data-action="add-set" data-uid="${it.uid}">${t('+ Set')}</button>
      ${it.sets.length > 1 ? `<button class="btn ghost sm" data-action="rm-set" data-uid="${it.uid}">${t('− Set')}</button>` : ''}</div>
  </section>
  <button class="btn big" data-action="core-log" ${doneN ? '' : 'disabled'}>${doneN ? plural(doneN, 'Log {n} set', 'Log {n} sets') : t('Tick a set to log it')}</button>
  ${mix ? `<button class="link-btn" data-action="mix-skip">${t('Skip this move')} ›</button>` : ''}
  ${skill ? `<section class="card lad"><div class="row"><b>${t(skill.name)}</b><span class="muted small">${it.coreLevel >= max ? t('Top level 🏆') : t('{w}/2 wins to next level', { w: state.core.wins[dr.key] || 0 })}</span></div>
    <div class="dots">${skill.levels.map((_, i) => `<span class="${i < it.coreLevel ? 'on' : ''}"></span>`).join('')}</div><div class="muted small">${t(skill.why)}</div></section>` : ''}
  <section class="card prev">${lastLine(it.exId)}</section>`;
}

// ───────── COACH ─────────
// How you are doing, today's targets and why, a small weekly challenge, and what improved or got stuck. Numbers: js/coach.js, js/target.js.
const kgR = (w, r) => (+w ? `${num(+w)} kg × ${r}` : t('{n} reps', { n: r }));
/** On Today after 2 weeks or more off: one line that says what the weights do. */
function awayNote() {
  const off = C.review(state).off; if (off == null || off < HOLD_DAYS) return '';
  return `<div class="hero-note">${off < BREAK_DAYS ? t('{n} days off: same weights as last time, nothing harder.', { n: off }) : t('Welcome back after {n} days. Weights start lighter and climb back step by step.', { n: off })}</div>`;
}
// ───────── your measurements and the plan (numbers: js/bodyplan.js) ─────────
const changesIn = (sess) => { const n = sess.items.filter(i => i.plus).length; return [sess.warmup.minutes > BP.WARM_MIN ? t('{n} min warm-up', { n: sess.warmup.minutes }) : '', n ? t(n === 1 ? '+1 set on {n} exercise' : '+1 set on {n} exercises', { n }) : ''].filter(Boolean); };
/** On Today: what your measurements changed in this workout. */
function planNote(sess) { const c = changesIn(sess); return c.length ? `<div class="hero-note">${t('From your measurements: {x}.', { x: `<b>${c.join(' · ')}</b>` })}</div>` : ''; }
const dayText = (d) => fmtDate(d + 'T12:00:00', { day: 'numeric', month: 'long' });
/** Headline and explanation for what the values say (p = BP.bodyPlan). */
function bodyWords(p) {
  const g = p.goal; const w = p.trends.weight;
  return {
    none: [t('No measurements yet'), t('Add your weight, waist or a body scan. After a second one, 2 weeks later, the plan can follow them.')],
    need: [t('One more measurement'), t('Measure again on {d} or later. With two measurements at least 2 weeks apart the app can see a direction.', { d: p.next ? dayText(p.next) : '' })],
    stale: [t('Time to measure again'), t('Your last values are more than 6 weeks old, so they no longer change the plan.')],
    low: [t('No weight loss needed'), t('Your weight is already low for your height. The plan stays on strength, without extra cardio.')],
    wait: [t('Too early to tell'), t('Nothing has clearly moved yet. The plan stays the same until a few more weeks have passed.')],
    blind: [t('Weight alone is not enough'), t('Your weight is steady, but that can hide less fat and more muscle. Add your waist or a body scan to see it.')],
    good: [t('You are on track'), g === 'muscle' ? t('Your body is growing at a good pace. The plan stays as it is.') : t('The numbers go the right way. The plan stays as it is.')],
    flat: [t('Nothing has moved lately'), g === 'muscle' ? t('Weight and muscle stand still. Muscles with little work get one more set. Eating a little more helps too.') : p.cardio ? t('So the plan gets a little more easy cardio.') : t('So muscles with little work get one more set.')],
    up: [t('Fat is going up a little'), t('So the plan gets a little more easy cardio. Smaller portions do the rest.')],
    fast: [t('You are losing weight fast'), t('{x}% a week. From 0.5 to 1% keeps your muscles best. Eat a little more; the plan adds no extra work now.', { x: num(r1(Math.abs(w?.pct || 0))) })],
    muscle: [t('Your muscle mass went down'), t('Muscles with little work get one more set, and there is no extra cardio. Eat enough protein. If it was a scan, check it again at the same time of day.')],
    less: [t('You are losing weight'), t('Muscles need energy to grow. Eat a little more first; more sets would not help now.')],
    gainfat: [t('Part of the gain is fat'), t('So the plan gets a little easy cardio. Eating slightly less is enough.')],
    gainfast: [t('You are gaining fast'), t('{x}% a week. From 0.25 to 0.5% is enough to build muscle; more is mostly fat. The plan stays as it is.', { x: num(r1(w?.pct || 0)) })],
    part: [t('One area got smaller'), t('{x}: these muscles come first for one more set.', { x: p.parts.map(k => t(B.METRICS.find(m => m[0] === k)[1])).join(', ') })],
    fit: [t('Your plan stays the same'), t('Your measurements are shown, but they change nothing.')],
  }[p.id];
}
const r1 = (n) => Math.round(n * 10) / 10;
const goalChips = () => BP.GOALS.map(([k, n]) => `<button class="pill ${BP.goalOf(state) === k ? 'on' : ''}" data-action="goal-set" data-v="${k}">${t(n)}</button>`).join('');
/** Coach: goal, what the measurements say, and what that changes. */
function bodyCard() {
  const p = BP.bodyPlan(state); const head = `<h2 class="block-h">${t('Your body and the plan')} ${infoBtn('bodyplan')}</h2>`;
  if (!p.goal) return `${head}<section class="card bp"><b class="bp-t">${t('What do you want to reach?')}</b><p>${t('Then your weight and measurements also shape the plan: cardio time and sets.')}</p><div class="chips">${goalChips()}</div></section>`;
  const [title, text] = bodyWords(p); const reg = BP.regular(state);
  const next = E.buildSession(E.nextTemplate(state), state); const ch = changesIn(next);
  const rows = B.METRICS.filter(([k]) => p.trends[k]).map(([k, n, u]) => { const x = p.trends[k];
    return `<div class="b-line"><span>${t(n)}<small>${t('{n} days', { n: x.days })}</small></span><b>${num(x.from)} → ${num(x.to)} ${u}<small>${x.dir ? `${x.diff > 0 ? '+' : '−'}${num(Math.abs(x.diff))} ${u}` : t('no clear change')}</small></b></div>`; }).join('');
  const add = ['none', 'need', 'stale', 'blind'].includes(p.id);
  return `${head}<section class="card bp">
    <button class="bp-goal" data-action="goal-pick"><span>${t('Goal')}: <b>${t(BP.GOALS.find(([k]) => k === p.goal)[1])}</b></span><em>${t('Change')} ›</em></button>
    <b class="bp-t">${title}</b><p>${text}</p>
    ${p.sets && !reg.ok ? `<p>${t('You did {a} of {b} planned workouts in the last 4 weeks. Coming regularly helps more than extra sets, so those wait.', { a: reg.have, b: reg.of })}</p>` : ''}
    ${ch.length ? `<div class="bp-ch"><small>${t('Changed in your next workout')}</small>${ch.map(x => `<i class="ct up">${x}</i>`).join('')}</div>` : ''}
    ${rows}
    ${p.ratio ? `<div class="b-line"><span>${t('Waist to height')}</span><b>${Math.round(p.ratio * 100)}%<small>${t('healthy: under 50%')}</small></b></div>` : ''}
    ${add ? `<button class="btn" data-action="body-add">${t('+ Add today')}</button>` : ''}</section>`;
}
const goalSheet = () => `<h2>${t('What do you want to reach?')}</h2><p class="muted small">${t('Then your weight and measurements also shape the plan: cardio time and sets.')}</p>
  <div class="actions stack">${BP.GOALS.map(([k, n]) => `<button class="btn ${BP.goalOf(state) === k ? '' : 'ghost'}" data-action="goal-set" data-v="${k}">${t(n)}</button>`).join('')}</div>`;
/** After you save values: one line on what they mean. */
const bodyToast = () => { const p = BP.bodyPlan(state); if (p.goal && p.goal !== 'fit') toast(`${bodyWords(p)[0]} · ${t('see Coach')}`); };

const CH_KEY = 'gym-challenge'; // the challenge of this week: only a suggestion, so it isn't kept with the workout data
function weekChallenge(other = false) {
  let c = view.challenge; if (!c) { try { c = JSON.parse(localStorage.getItem(CH_KEY)); } catch (_) { /* private mode */ } }
  if (other || !C.challengeValid(c, state)) {
    c = C.makeChallenge(state, other && c ? (c.n || 0) + 1 : 0);
    try { localStorage.setItem(CH_KEY, JSON.stringify(c)); } catch (_) { /* private mode */ }
  }
  return (view.challenge = c);
}
function challengeCard() {
  const c = weekChallenge(); const s = C.challengeState(c, state); const x = c.id ? `<b>${shortName(c.id)}</b>` : '';
  const text = c.type === 'reps' ? t('{x}: {n} in one set. That is one rep more than ever.', { x, n: `<b>${kgR(c.w, c.r)}</b>` })
    : c.type === 'try' ? t('Try something new: {x}', { x })
      : c.type === 'muscle' ? t('{n} sets for: {x}. It got the least work lately.', { n: `<b>${c.goal}</b>`, x: `<b>${t(B.BODY_GROUPS.find(g => g.key === c.key).name)}</b>` })
        : t('{n} workouts this week. The rhythm comes first.', { n: `<b>${c.goal}</b>` });
  return `<section class="card chal ${s.done ? 'ok' : ''}"><div class="chal-top">${c.id ? `<button data-action="info" data-v="${c.id}" aria-label="${esc(exName(c.id))}">${still(c.id, 'mini')}</button>` : '<span class="chal-i">🎯</span>'}<p>${text}</p></div>
    ${s.goal > 1 ? `<div class="chal-bar" role="img" aria-label="${num(s.have)} / ${s.goal}"><i style="width:${Math.min(100, s.have / s.goal * 100)}%"></i></div>` : ''}
    <div class="chal-foot"><span>${s.done ? `✓ ${t('Challenge done!')}` : s.goal > 1 ? `${num(s.have)} / ${s.goal}` : t('Until Sunday')}</span>${s.done ? '' : `<button class="btn ghost sm" data-action="coach-other">⟳ ${t('Another one')}</button>`}</div></section>`;
}
/** Small label: what changes against last time. */
function changeTag(it) {
  const c = C.change(it, state); const n = (x) => num(Math.abs(x));
  return c.kind === 'new' ? `<i class="ct new">${t('tag:new')}</i>`
    : c.kind === 'up' ? `<i class="ct up">↑ ${n(c.kg)} kg</i>`
      : c.kind === 'rep' ? `<i class="ct up">+${plural(c.reps, '{n} rep', '{n} reps')}</i>`
        : c.kind === 'down' ? `<i class="ct down">${c.kg < 0 ? `↓ ${n(c.kg)} kg` : t('easier')}</i>` : `<i class="ct">${t('same')}</i>`;
}
const coachItems = () => { const k = E.nextTemplate(state); return { k, items: E.buildSession(k, state).items.filter(i => E.STRENGTH_BLOCKS.includes(i.block)) }; };
function renderCoach() {
  const r = C.review(state); const m = C.mood(r); const { k, items } = coachItems();
  const [title, sub] = {
    start: [t('Getting to know you'), t('{n} more workouts and your first review is here.', { n: r.need })],
    away: [t('Good to see you'), r.off < BREAK_DAYS ? t('{n} days off: same weights as last time, nothing harder.', { n: r.off }) : t('Welcome back after {n} days. Weights start lighter and climb back step by step.', { n: r.off })],
    back: [t('Finding your rhythm again'), r.back?.home ? t('{a} of {b} exercises are back at their old weight.', { a: r.back.home, b: r.back.of }) : t('Your old weights come back step by step.')],
    up: [t('You are getting stronger'), t('{n} exercises improved in the last 4 weeks.', { n: r.better.length })],
    stuck: [t('Time for a small change'), t('{n} exercises are standing still. The plan below takes care of it.', { n: r.stuck.length })],
    steady: [t('Holding steady'), t('One more rep somewhere is all it takes.')],
  }[m];
  const w = C.rhythm(state); const goal = E.daysOf(state); const max = Math.max(goal, ...w);
  const all = view.coachAll; const better = all ? r.better : r.better.slice(0, 3);
  return `<header class="top fo-top"><h1>${t('nav:Coach')}</h1>${infoBtn('coach')}</header>
  <section class="hero co-hero"><div class="co-top"><div><div class="hero-title">${title}</div><div class="hero-meta">${sub}</div></div>
      ${r.overall > 0 && m !== 'away' && m !== 'back' ? `<div class="co-num"><b>+${r.overall}%</b><span>${t('strength, 4 weeks')}</span></div>` : ''}</div>
    <div class="co-weeks" role="img" aria-label="${t('Workouts per week')}: ${w.join(', ')}"><u style="bottom:${goal / max * 100}%"></u>${w.map((n, i) => `<i class="${n >= goal ? 'hit' : ''} ${i === w.length - 1 ? 'now' : ''}" style="height:${n ? n / max * 100 : 4}%"></i>`).join('')}</div>
    <div class="co-cap"><span>${t('Last 8 weeks')}</span><span>${t('This week: {a} of {b}', { a: w[w.length - 1], b: goal })}</span></div></section>
  <h2 class="block-h">${t('Next workout')} · ${tplName(k)}</h2>
  <section class="card co-plan">${items.map(it => `<button data-action="why" data-v="${it.exId}">${still(it.exId, 'mini')}<span><b>${shortName(it.exId)}</b><small>${C.change(it, state).kind === 'new' ? t('Find your weight') : `${plural(it.sets.length, '{n} set', '{n} sets')} · ${kgR(it.target.w, it.target.r)}`}</small></span>${changeTag(it)}</button>`).join('')}
    <button class="btn" data-action="tab" data-v="today">${t('Go to the workout')} ›</button></section>
  ${bodyCard()}
  <h2 class="block-h">${t('Challenge of the week')}</h2>
  ${challengeCard()}
  ${r.stuck.length ? `<h2 class="block-h">${t('Standing still')}</h2><section class="card co-rows">${r.stuck.map(x => `<button class="gain" data-action="${x.swap ? 'ex' : 'why'}" data-v="${x.swap || x.id}"><span>${shortName(x.id)}<small>${x.swap ? t('Stuck again. Try this instead: {x}', { x: shortName(x.swap) }) : t('3 times {x}. Next: one easier day.', { x: kgR(x.at.w, x.at.r) })}</small></span><em>›</em></button>`).join('')}</section>` : ''}
  ${better.length || m === 'start' ? `<h2 class="block-h">${t('What got better')}</h2>
  <section class="card co-rows">${better.length ? better.map(x => `<button class="gain" data-action="ex" data-v="${x.id}"><span>${shortName(x.id)}<small>${kgR(x.from.w, x.from.r)} → ${kgR(x.to.w, x.to.r)}</small></span>${spark(x.vals)}<b class="up">+${x.pct}%</b></button>`).join('') : `<p class="muted small">${t('Do the same move in two workouts and your progress shows up here.')}</p>`}
    ${r.better.length > 3 ? `<button class="link-btn" data-action="coach-all">${all ? t('Show less') : t('Show all {n}', { n: r.better.length })}</button>` : ''}</section>` : ''}`;
}
/** Why today's target is what it is. */
function whySheet(id) {
  const it = coachItems().items.find(i => i.exId === id);
  const h = E.history(id, state, { blocks: E.STRENGTH_BLOCKS });
  const target = it?.target || E.strengthTarget(id, [8, 12], 'main', state); const sets = it ? it.sets.length : 3;
  return `<div class="why"><h2>${exName(id)}</h2>${still(id, 'tile')}
    <div class="why-t"><small>${t('Next target')}</small><b>${h.length ? kgR(target.w, target.r) : t('Find your weight')}</b>${h.length ? `<small>${plural(sets, '{n} set', '{n} sets')}</small>` : ''}</div>
    <p>${esc(tDyn(target.note))}${it?.plus ? `<br>${t('One set more, because of your measurements.')}` : ''}</p>
    ${h.length ? `<h3>${t('Last times')}</h3>${h.slice(0, 4).map(x => `<div class="last-row"><span>${fmtDate(x.date, { day: 'numeric', month: 'short' })}</span><span>${x.sets.map(s => (+s.w ? `${+s.w}×` : '') + s.r).join(' · ')}</span></div>`).join('')}` : ''}
    <button class="btn ghost" data-action="ex" data-v="${id}">${t('Full page, history & setup notes ›')}</button></div>`;
}

// ───────── LIBRARY (from Settings; adding and swapping in a workout have their own lists) ─────────
function renderLibrary() {
  const list = EXERCISES.filter(e => view.libGroup === 'All' || e.group === view.libGroup);
  return `<header class="top"><button class="btn ghost sm" data-action="tab" data-v="more">‹ ${t('Settings')}</button><h1>${t('Library')}</h1><div class="sub">${t('{n} exercises', { n: EXERCISES.length })}</div></header>
  <input class="search" type="search" placeholder="${t('Search exercises…')}" data-field="search">
  <div class="chips scroll">${['All', ...GROUPS].map(g => `<button class="pill ${g === view.libGroup ? 'on' : ''}" data-action="lib-group" data-v="${g}">${t(g)}</button>`).join('')}</div>
  <div id="liblist">${list.map(e => `<div class="card row link" data-action="ex" data-v="${e.id}" data-name="${esc(e.name.toLowerCase())}">${anim(e.id, 'thumb')}
    <div class="ex-title"><div class="ex-name">${e.name}${state.settings.excluded.includes(e.id) ? ` <span class="tag warn">${t('not in gym')}</span>` : ''}</div><div class="ex-sub">${e.equip}</div></div><span class="chev">›</span></div>`).join('')}</div>`;
}

// ───────── SETTINGS ─────────
// Each section is a dropdown (closed by default) that shows its current value on the right.
function setGroup(key, title, value, body) {
  const open = view.histOpen['set-' + key] ?? false;
  return `<details class="grp set" data-grp="set-${key}" ${open ? 'open' : ''}><summary><span>${title}</span><span class="muted small">${value}</span></summary><div class="set-body">${body}</div></details>`;
}
const restStep = (k, label) => {
  const v = state.settings.rest[k];
  return `<div class="row rest-row"><span>${label}</span><div class="stepper"><button class="btn ghost sm" data-action="rest-set" data-k="${k}" data-v="-15">−</button><b>${mmss(v)}</b><button class="btn ghost sm" data-action="rest-set" data-k="${k}" data-v="15">+</button></div></div>`;
};
function renderMore() {
  const s = state.settings; const p = s.profile;
  const theme = THEMES.find(x => x.id === s.theme) || THEMES[0];
  const font = FONTS.find(x => x.id === s.font) || FONTS[0];
  const pat = E.patternOf(state);
  const draft = view.patDraft;
  const sel = (field, opts, cur) => `<select data-field="${field}">${opts.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const wakeOk = 'wakeLock' in navigator;
  return `<header class="top"><button class="btn ghost sm" data-action="tab" data-v="today">‹ ${t('Today')}</button><h1>${t('Settings')}</h1></header>
  <button class="card row link lib-link" data-action="tab" data-v="library">${icon('library')}<span class="ex-title"><b>${t('Exercise library')}</b><small>${t('{n} exercises', { n: EXERCISES.length })}</small></span><span class="chev">›</span></button>
  ${setGroup('me', t('Me & health'), `${userName() ? esc(userName()) + ' · ' : ''}${p.age} · ${p.weightKg} kg${E.injuriesOf(state).length ? ' · 🩹 ' + E.injuriesOf(state).length : ''}`, `
    <label class="field">${t('Name')}<input type="text" class="txt" data-field="name" value="${esc(userName())}" placeholder="${t('Your name')}" autocomplete="given-name" maxlength="30"></label>
    <div class="prof">
      <label>${t('Age')}<input type="number" inputmode="numeric" class="num" data-field="prof" data-k="age" value="${p.age}"></label>
      <label>${t('Height (cm)')}<input type="number" inputmode="numeric" class="num" data-field="prof" data-k="heightCm" value="${p.heightCm}"></label>
      <label>${t('Weight (kg)')}<input type="number" inputmode="decimal" step="0.1" class="num" data-field="prof" data-k="weightKg" value="${p.weightKg}"></label>
      <label>${t('Sex')}${sel('prof-sex', [['', t('Not set')], ['m', t('Male')], ['f', t('Female')]], p.sex)}</label>
    </div><p class="muted small">${t('Used only to estimate calories. Stays on this phone.')} ${infoBtn('me')}</p>
    <h4 class="set-h">🩹 ${t('Injuries & sensitive areas')} ${infoBtn('injury')}</h4>
    ${injuryRows()}`)}
  ${setGroup('plan', t('Training plan'), `${t('{n} days a week', { n: E.daysOf(state) })} · ${focusName()}`, `
    <h4 class="set-h">${t('Days a week')} ${infoBtn('days')}</h4>
    <div class="seg days">${[2, 3, 4, 5, 6].map(n => `<button class="${E.daysOf(state) === n ? 'on' : ''}" data-action="days" data-v="${n}">${n}</button>`).join('')}</div>
    <div class="plan-chips">${pat.map((k, i) => `<span class="pchip ${kindOf(k)}"><small>${i + 1}</small>${tplName(k)}</span>`).join('')}</div>
    ${E.daysOf(state) === 3 ? `<details class="sub-d"><summary>${t('Order of A, B and C')} <span class="muted small">${pat.join('-')}</span></summary>
      ${E.PATTERN_PRESETS.map(pr => { const on = pr.join('') === pat.join('');
        return `<button class="pat-opt ${on ? 'on' : ''}" data-action="pat-preset" data-v="${pr.join('')}">${patChips(pr)}<span class="muted small">${patNote(pr)}</span></button>`; }).join('')}
      ${draft ? `<div class="pat-edit"><div class="pat-draft">${draft.length ? patChips(draft) : `<span class="muted small">${t('Tap A, B or C to build your order')}</span>`}</div>
          <div class="actions">${ROTATION.map(k => `<button class="btn ghost sm pc-btn ${k}" data-action="pat-add" data-v="${k}">+ ${k}</button>`).join('')}<button class="btn ghost sm" data-action="pat-del">⌫</button></div>
          <div class="actions"><button class="btn sm" data-action="pat-save" ${draft.length ? '' : 'disabled'}>${t('Save')}</button><button class="btn ghost sm" data-action="pat-cancel">${t('Cancel')}</button></div></div>`
        : `<button class="btn ghost sm" data-action="pat-edit">✎ ${t('Make my own')}</button>`}
      <p class="muted small">${ROTATION.map(k => `<b>${k}</b> ${tplName(k)}`).join(' · ')}</p></details>` : ''}
    <h4 class="set-h">${t('Next workout')}</h4>
    <label class="field">${sel('override', [['auto', t('Auto (in order)')], ...[...new Set(pat)].map(k => [k, tplName(k)])], s.nextOverride && pat.includes(s.nextOverride) ? s.nextOverride : 'auto')}</label>
    <h4 class="set-h">${t('Goal')} ${infoBtn('bodyplan')}</h4>
    <div class="chips">${goalChips()}</div>
    <h4 class="set-h">${t('Focus area')} ${infoBtn('focus')}</h4>
    <label class="field">${sel('focus', Object.keys(FOCUS_AREAS).map(k => [k, focusName(k)]), focusKey())}</label>
    <p class="muted small">${t('The extra part of your workouts. The Core tab and the extra exercises in B and C (and on 1 h workouts) follow this choice.')}</p>
    <h4 class="set-h">${t('Not in my gym')} <span class="muted small">${s.excluded.length || ''}</span></h4>
    ${s.excluded.length ? s.excluded.map(id => `<div class="row"><span>${exName(id)}</span><button class="btn ghost sm" data-action="exclude" data-v="${id}">${t('Restore')}</button></div>`).join('') : `<p class="muted small">${t('Nothing excluded. Mark an exercise from its page or from the Swap sheet.')}</p>`}
    <p class="muted small">${t('Started {d}', { d: fmtDate(s.startDate, { day: 'numeric', month: 'short', year: 'numeric' }) })} · ${t('Main lifts rotate after you have done that workout {n} times; accessories rotate every session.', { n: E.MAIN_BLOCK })} ${infoBtn('program')}</p>`)}
  ${setGroup('workout', t('During a workout'), `${s.sound !== false ? '🔊' : '🔇'} · ${mmss(s.rest.main)} · ${s.keepAwake !== false ? '☀︎' : ''}`, `
    <h4 class="set-h">${t('Rest times')} ${infoBtn('rest')}</h4>
    ${restStep('main', t('Main lifts'))}${restStep('acc', t('Other exercises'))}${restStep('core', t('Core & holds'))}${restStep('between', t('Between exercises'))}
    <label class="row toggle"><span>${t('Suggest light warm-up sets before the first exercise')}</span><input type="checkbox" data-field="warm-sets" ${s.warmSets !== false ? 'checked' : ''}></label>
    <label class="row toggle"><span>${t('Plan stretches in the warm-up and at the end')}<br><small class="muted">${t('They take turns: different ones each workout, until every muscle had its turn.')}</small></span><input type="checkbox" data-field="stretch" ${s.stretch !== false ? 'checked' : ''}></label>
    <h4 class="set-h">${t('Sound')} ${infoBtn('screen')}</h4>
    <label class="row toggle"><span><b>${t('Sounds')}</b><br><small class="muted">${t('Beeps and timer sounds. Your music keeps playing.')}</small></span><input type="checkbox" data-field="sound" ${s.sound !== false ? 'checked' : ''}></label>
    ${s.sound !== false ? `<label class="row toggle"><span>${t('Rest countdown (3 beeps + end sound)')}</span><input type="checkbox" data-field="rest-sound" ${s.restSound !== false ? 'checked' : ''}></label>
    <label class="field">${t('Sound at the end of a timer')}${sel('end-sound', sound.END_SOUNDS.map(k => [k, t(SOUND_NAMES[k])]), s.endSound || 'beeps')}</label>
    <div class="row"><span class="muted small">${t('Hear how it sounds')}</span><button class="btn ghost sm" data-action="test-gong">🔔 ${t('Test')}</button></div>` : ''}
    <h4 class="set-h">${t('Screen')}</h4>
    <label class="row toggle"><span>${t('Keep screen on during a workout')}</span><input type="checkbox" data-field="awake" ${s.keepAwake !== false ? 'checked' : ''}></label>
    ${wakeOk ? '' : `<p class="muted small">⚠️ ${t('This iPhone does not support it yet (needs iOS 18.4 or newer).')}</p>`}`)}
  ${setGroup('look', t('Look & language'), `${theme.name} · ${LANGS.find(l => l.id === s.lang)?.name || 'English'}`, `
    <label class="field">${t('Theme')}${sel('look-theme', THEMES.map(x => [x.id, `${x.name} · ${t(x.note)}`]), s.theme)}</label>
    <label class="field">${t('Font')}${sel('look-font', FONTS.map(f => [f.id, f.name]), s.font)}</label>
    <div class="font-sample">Chest Press · 3 × 10 · 42.5 kg<span>Aa 12</span></div>
    <label class="field">${t('Language')}${sel('lang', LANGS.map(l => [l.id, l.name]), s.lang)}</label>
    <p class="muted small">${t('Exercise names stay in English.')}</p>`)}
  ${setGroup('backup', t('Backup & data'), s.lastBackup ? fmtDate(s.lastBackup) : t('No backup yet'), `
    <div class="actions"><button class="btn" data-action="export">${t('Export backup')}</button>
    <label class="btn ghost">${t('Import backup')}<input type="file" accept="application/json,.json" data-field="import" hidden></label>${infoBtn('backup')}</div>
    <p class="muted small" id="persist"></p>
    <h4 class="set-h">${t('Danger zone')}</h4><button class="btn danger" data-action="reset">${t('Erase all data')}</button>`)}
  <p class="muted small center credits">${t('3D figure: MakeHuman (CC0) · three.js (MIT) · Anatomy map: react-body-highlighter (MIT, © 2020 GV79) · Fonts: OFL.')}</p>`;
}
/** Kind of workout → colour class (A teal/orange, B legs, C violet). */
const kindOf = (k) => (TEMPLATES[k]?.kind || planKind(k) || k);
const areaName = (id) => t(AREAS.find(a => a.id === id)?.name || id);
/** Settings → Me & health: the areas you marked, and a list to add one. */
function injuryRows() {
  const list = E.injuriesOf(state);
  const left = (area) => EXERCISES.filter(e => E.hurts(e.id, { settings: { ...state.settings, excluded: [], injuries: list.filter(x => x.area === area) } }).length).map(e => e.id);
  const rows = list.map(x => { const out = left(x.area);
    return `<div class="inj"><div class="inj-top"><b>${areaName(x.area)}</b><button class="btn ghost sm" data-action="inj-del" data-v="${x.area}" aria-label="${t('Remove')}">✕</button></div>
      <div class="seg sm"><button class="${x.kind !== 'temp' ? 'on' : ''}" data-action="inj-kind" data-v="${x.area}" data-k="perm">${t('Permanent')}</button><button class="${x.kind === 'temp' ? 'on' : ''}" data-action="inj-kind" data-v="${x.area}" data-k="temp">${t('Temporary')}</button></div>
      <div class="seg sm"><button class="${!x.strict ? 'on' : ''}" data-action="inj-strict" data-v="${x.area}" data-k="0">${t('Avoid heavy load')}</button><button class="${x.strict ? 'on' : ''}" data-action="inj-strict" data-v="${x.area}" data-k="1">${t('Avoid any load')}</button></div>
      <details class="sub-d"><summary>${t('{n} exercises left out', { n: out.length })}</summary><p class="muted small">${out.map(exName).join(' · ') || '–'}</p></details>
      ${x.kind === 'temp' ? `<p class="muted small">${t('The app asks again after {n} workouts whether it is better.', { n: E.INJURY_CHECK })}</p>` : ''}</div>`; }).join('');
  const free = AREAS.filter(a => !list.some(x => x.area === a.id));
  return `${rows || `<p class="muted small">${t('Mark an area and the app stops suggesting exercises that put a lot of stress on it. Exercises that only use it lightly stay (for example holding a dumbbell with a straight wrist).')}</p>`}
    ${free.length ? `<label class="field"><select data-field="inj-add"><option value="">+ ${t('Add an area…')}</option>${free.map(a => `<option value="${a.id}">${t(a.name)}</option>`).join('')}</select></label>` : ''}`;
}
const SOUND_NAMES = { beeps: 'Timer beeps (beep-beep-beep-beeep)', bell: 'Boxing bell (ding-ding-ding)', chime: 'Soft chime' };
function patNote(p) {
  return t('legs {b} of {n}', { b: p.filter(x => x === 'B').length, n: p.length });
}

// ───────── info texts (ⓘ) ─────────
function tipBody(k) {
  const a = E.active(state);
  const next = E.nextTemplate(state); const pv = E.buildSession(next, state);
  const coreN = pv.items.filter(i => i.block === 'core').length;
  const T = {
    coach: [t('How the coach thinks'), `<ul class="tips"><li>${t('<b>Reps first, then weight.</b> Reach the top of the rep range twice in a row (or go 2 reps over it once) and the weight goes up one small step.')}</li>
      <li>${t('<b>2 to 3 weeks off:</b> strength holds that long, so the weight stays the same. No increase.')}</li>
      <li>${t('<b>3 weeks or more off:</b> 10 to 20% lighter after about a month, 30% after 2 months, up to 50% after half a year. Fewer reps and one set less. Then up to 10% comes back with each good workout.')}</li>
      <li>${t('<b>Stuck for 3 workouts:</b> one easier day, then you try again. Stuck again: the coach suggests another exercise.')}</li></ul>
      <p class="muted small">${t('Based on: ACSM 2009, Plotkin 2022 (weight or reps), McMaster 2013 and Halonen 2024 (time off), CSCCa/NSCA 2019 (safe return), Bell 2023 (easier days). The exact steps are a careful choice between them. If something hurts, stop.')}</p>`],
    bodyplan: [t('Your body and the plan'), `<p>${t('You choose a goal. The app compares your newest values (the average of a week) with those from 2 to 10 weeks before and changes at most two things: a longer easy warm-up ({n} min), or one more set for muscles that get under 10 sets a week.', { n: BP.CARDIO_MIN })}</p>
      <ul class="tips"><li>${t('<b>Small changes do not count.</b> Weight moves up and down during a week, and a body scan is never exact. For example, weight has to move 1%, the waist 2 cm, body fat about 2 points.')}</li>
      <li>${t('<b>Losing fat:</b> 0.5 to 1% of your weight a week keeps the muscles best. For the waist, 150 minutes of cardio a week in total work clearly better; walking outside counts too.')}</li>
      <li>${t('<b>Building muscle:</b> 0.25 to 0.5% a week is enough.')}</li><li>${t('The weights and reps of each exercise still follow your workouts only.')}</li></ul>
      <p class="muted small">${t('Based on: Helms 2014 and Iraki 2019 (pace), Jayedi 2024 (cardio), Pelland 2024 (sets), NICE NG246 (waist). The exact steps are a careful choice. This is not medical advice.')}</p>`],
    today: [t('Today'), `<p>${t('Warm-up · {m} exercises{c} · finisher · about {d} min.', { d: E.durationOf(state), m: pv.items.filter(i => i.block !== 'finisher' && !E.isStretch(i)).length, c: coreN ? ' ' + t('(incl. {n} core)', { n: coreN }) : '' })}</p>
      <p>${t('Phase 1 (sessions 1–15): 5 exercises · Phase 2 (16–30): 6 · Phase 3 (31+): 7.')}</p><p>${t('How many days a week and the order of your workouts are set in Settings → Training plan.')}</p>`],
    days: [t('Days a week'), `<p>${t('Pick how often you can train. The app builds a balanced week from it, like well-known programs do:')}</p>
      <ul class="tips"><li>${t('<b>2 days:</b> full body twice (every muscle twice a week).')}</li><li>${t('<b>3 days:</b> A Chest + Back · B Legs + Core · C Shoulders + Arms, each with a short full-body finisher.')}</li>
      <li>${t('<b>4 days:</b> upper body / legs, twice.')}</li><li>${t('<b>5 days:</b> push · pull · legs · upper · legs.')}</li><li>${t('<b>6 days:</b> push · pull · legs, twice.')}</li></ul>
      <p>${t('Each muscle gets about 10 or more hard sets a week, with about 2 days between workouts for the same muscles. Your weights and history stay: progress is kept per exercise.')}</p>`],
    injury: [t('Injuries & sensitive areas'), `<p>${t('Every exercise has a list of the body areas it stresses: high (the area carries the weight or moves under it) or some (the area works or holds still).')}</p>
      <p>${t('<b>Avoid heavy load</b> leaves out only the exercises with high stress on that area. <b>Avoid any load</b> also leaves out the ones that use it a little.')}</p>
      <p>${t('<b>Temporary:</b> after {n} workouts the app asks whether it is better, and brings the exercises back when it is.', { n: E.INJURY_CHECK })}</p>
      <p>${t('This is a simple guide, not medical advice. If something hurts, stop and ask a doctor or physiotherapist.')}</p>`],
    bodysets: [t('Sets per muscle'), `<p>${t('A set counts 1 for the main muscle and ½ for a helping muscle.')}</p><p>${t('About 4 sets a week is enough for a muscle to start growing. Around 10 gives more, after that each extra set adds less.')}</p>`],
    bodyrest: [t('Rest'), `<p>${t('A simple estimate from your last workouts: about 2 days for the upper body and belly, about 3 days for the legs, 1 day after only a little work.')}</p><p>${t('It cannot know how you slept or feel. If a muscle still hurts, give it more time.')}</p>`],
    warmsets: [t('Light warm-up sets'), `<p>${t('Two light sets prepare the muscles and joints for the first heavy exercise: 6 reps at about 40% and 80% of your weight.')}</p><p>${t('They are not counted in your records or totals. You can turn them off in Settings → Rest & warm-up sets.')}</p>`],
    superset: [t('Superset'), `<p>${t('You do one set of each exercise back to back, then rest. It saves time.')}</p><p>${t('It works best with opposite muscles, such as chest and back. Two exercises for the same muscle are much harder.')}</p>`],
    core: [t('Core'), `<ol class="steps"><li>${t('<b>Pick an exercise</b> below and open it.')}</li><li>${t('Do your sets and enter the reps (or use the <b>timer</b> for holds like the plank).')}</li>
      <li>${a ? t("Tap <b>Log</b>. It's saved in the workout you're doing now.") : t("Tap <b>Log</b>. It's saved in today's workout, or as a new core session in History if you haven't trained today.")}</li></ol>`],
    ladder: [t('How the ladder works'), `<ul class="tips"><li>${t('Each skill starts at an easy level 1.')}</li><li>${t('Hit the target in <b>2 sessions in a row</b> and the next level unlocks.')}</li>
      <li>${t('You never get moved down. A shorter hold is never a failure: log what you did.')}</li><li>${t('More core moves: free choice, no levels, just log what you do.')}</li></ul>`],
    corelog: [t('Your sets today'), `<p>${t('Tick ✓ for each set you did. Change the number first if you did more or less.')}</p><p>${a ? t("Goes into the workout you're doing now.") : t("Saved to today's workout in History (a new core session if you haven't trained today).")}</p>`],
    sets: [t('Core'), `<p>${t('Every finished set counts. Stopping a hold early is fine: write the seconds you did.')}</p>`],
    hold: [t('Timer'), `<p>${t('The app suggests a time from your level. Use −10 s / +10 s to change it before you start.')}</p><p>${t('Start → 3, 2, 1 → the time counts down, the last 3 seconds beep → a sound plays and the set is ticked. Stop early and the seconds you held are logged.')}</p>`],
    warm: [t('Warm-up'), `<p>${t('Free run: start and stop yourself. Timed: pick the minutes, a sound plays at the end.')}</p><p>${t('Enter the distance from the machine to see your average speed and pace.')}</p>
      <p>${t('Calories on the treadmill use the ACSM walking/running equations (speed, incline, your weight). Other machines: MET × your resting burn × minutes.')}</p>`],
    notes: [t('My notes'), `<p>${t('Anything you want to remember for this exercise next time, like the seat height or pin number on the machine. It shows up inside your workout.')}</p>`],
    me: [t('Me'), `<p>${t('Calories = activity MET (2024 Compendium: weight training 3.5, core 2.8, cardio warm-up 4–9) × your resting burn × minutes. With sex set, resting burn uses the Harris-Benedict formula with your age and height.')}</p>`],
    pattern: [t('Workout pattern'), `<p>${t('A = Chest + Back, B = Legs + Core, C = Shoulders + Arms.')}</p><p>${t('A-C-A-C-B has fewer leg days. If you pick a different workout on the day, the pattern carries on from the one you did.')}</p>`],
    focus: [t('Focus area'), `<p>${t('Pick the muscle you want extra work for: core, biceps, triceps, shoulders, chest, back, legs or glutes.')}</p><p>${t('With core you get the core ladder. With another area, the core exercises in workouts B and C are replaced by exercises for that area, and this tab lists them so you can also log them on their own.')}</p><p>${t('Your core levels are kept, so you can switch back any time.')}</p>`],
    gains: [t('Your progress'), `<p>${t('How much stronger you are than the first time you logged a move: your estimated 1-rep max, or your reps if you use no weight.')}</p><p>${t('Sets this week also count half a set when the muscle only helps. Around 10 sets a week is a good goal.')}</p>`],
    strength: [t('Your strength'), `<p>${t('For every exercise with a weight, the app compares each workout with your first time. The line is the average of all those exercises.')}</p><p>${t('It uses your estimated 1-rep max, so more reps count as progress too, not only more weight.')}</p><p>${t('A dip after a break or a tired day is normal.')}</p>`],
    rest: [t('Rest times'), `<p>${t('Main lifts are the first heavy exercises of each workout. Other exercises are the accessories. The finisher keeps its short 40 s rest.')}</p><p>${t('Between exercises: the rest after the last set, before you start the next exercise.')}</p><p>${t('While resting, +15s adds time and Skip ends the rest.')}</p>`],
    screen: [t('Screen & sound'), `<p>${t('While a workout or timer is running the screen stays on. iPhone home-screen apps support this from iOS 18.4.')}</p><p>${t('The sound uses the media volume. If the ring/silent switch is on silent, iPhone may mute it.')}</p>`],
    backup: [t('Backup'), `<p>${t('Your data lives only on this iPhone. Export a backup now and then (save it to Files / iCloud Drive).')}</p>`],
    program: [t('Program'), `<p>${t('Main lifts rotate after you have done that workout {n} times (about 4 weeks); accessories rotate every session.', { n: E.MAIN_BLOCK })}</p><p>${t('Phase 1 (sessions 1–15): 5 exercises · Phase 2 (16–30): 6 · Phase 3 (31+): 7.')}</p>`],
  };
  return T[k] || ['', ''];
}

// ───────── sheet (bottom modal) ─────────
function renderSheet() {
  const sh = view.sheet;
  if (!sh) return '';
  let body = '';
  if (sh.type === 'tip') {
    const [title, html] = tipBody(sh.k);
    body = `<h2>${title}</h2><div class="tip-body">${html}</div><button class="btn ghost" data-action="close-sheet">${t('OK')}</button>`;
  } else if (sh.type === 'info') {
    const ex = EX[sh.id];
    body = `<div class="info-sheet"><h2>${ex.name}</h2><div class="muted small">${ex.equip} · ${t(ex.group)}</div>${anim(sh.id, 'large')}
      <h3>${ex.group === 'Stretch' ? t('Muscles stretched') : t('Muscles worked')}</h3><div class="info-m">${muscleMap(ex.pm, ex.sm)}${muscleLegend(ex.pm, ex.sm)}</div>
      <h3>${t('How to')}</h3><div class="tags">${safety(ex)}</div>${howTo(ex)}
      <button class="btn ghost" data-action="ex" data-v="${sh.id}">${t('Full page, history & setup notes ›')}</button></div>`;
  } else if (sh.type === 'swap') {
    const a = E.active(state); const it = a.items.find(i => i.uid === sh.uid);
    const list = E.swapChoices(it, a, state);
    body = `<h2>${t('Swap')} ${EX[it.exId].name}</h2><p class="muted small">${list.length ? t('Same muscles, same safety rules.') : t('Nothing else fits here: the other moves are already in this workout or not in your gym.')}</p>
      ${list.map(id => `<div class="card row link" data-action="do-swap" data-v="${id}">${anim(id, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(id)}</div><div class="ex-sub">${EX[id].equip}</div></div></div>`).join('')}
      <button class="btn ghost" data-action="exclude-swap" data-v="${it.exId}">${t('“{x}” isn\'t in my gym', { x: EX[it.exId].name })}</button>`;
  } else if (sh.type === 'plan' && E.active(state)) { body = planSheet(E.active(state));
  } else if (sh.type === 'more' && E.active(state)) { body = moreSheet(E.active(state));
  } else if (sh.type === 'why') { body = whySheet(sh.id);
  } else if (sh.type === 'goal') { body = goalSheet();
  } else if (sh.type === 'focus') { body = focusSheet();
  } else if (sh.type === 'mix-done') { body = mixDoneSheet(sh);
  } else if (sh.type === 'months') { body = monthSheet();
  } else if (sh.type === 'body') { body = bodySheet(sh.d, sh.draft, sh.note);
  } else if (acts.sheets[sh.type]) { body = acts.sheets[sh.type](sh);
  } else if (plans.sheets[sh.type]) { body = plans.sheets[sh.type](sh);
  } else if (sh.type === 'body-import') { body = importSheet();
  } else if (sh.type === 'superset' && E.active(state)) { body = supersetSheet(E.active(state), sh.uid);
  } else if (sh.type === 'locked') {
    body = `<h2>${t("You're in a workout")}</h2><p>${t('Finish or discard the workout first. Everything you entered stays saved.')}</p>
      <div class="actions stack"><button class="btn" data-action="close-sheet">${t('Stay in workout')}</button><button class="btn ghost" data-action="locked-finish">${t('Finish workout')}</button></div>`;
  } else if (sh.type === 'confirm' && sh.keep) {
    body = `<h2>${sh.title}</h2><p>${sh.text}</p><div class="actions stack"><button class="btn" data-action="close-sheet">${sh.keep}</button><button class="btn danger" data-action="confirm-yes">${sh.yes}</button></div>`;
  } else if (sh.type === 'confirm') {
    body = `<h2>${sh.title}</h2><p>${sh.text}</p><div class="actions stack"><button class="btn ${sh.danger ? 'danger' : ''}" data-action="confirm-yes">${sh.yes}</button>
      ${sh.alt ? `<button class="btn danger-ghost" data-action="confirm-alt">${sh.alt.label}</button>` : ''}<button class="btn ghost" data-action="close-sheet">${t('Cancel')}</button></div>`;
  } else if (sh.type === 'add-stretch') {
    const a = E.active(state); const cur = a.items.find(i => i.uid === view.openUid); const L = E.stretchList(state, cur?.exId);
    const row = (id) => `<div class="card row link" data-action="do-add-stretch" data-v="${id}">${anim(id, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(id)}</div><div class="ex-sub">${STRETCHES[id].sec} ${t('sec')}${sideTxt(STRETCHES[id])} · ${EX[id].pm.map(m => MUSCLE_NAMES[m]).join(', ')}</div></div><span class="chev">+</span></div>`;
    const part = (h, ids) => (ids.length ? `<h3 class="block-h">${h}</h3>${ids.map(row).join('')}` : '');
    body = `<h2>${t('Add a stretch')}</h2><p class="muted small">${t('It starts right away. After it you carry on where you were.')}</p>
      ${part(t('Fits what you are doing now'), L.near)}${part(t('Stretches (hold)'), L.hold.filter(id => !L.near.includes(id)))}${part(t('Warm-up moves'), L.move)}`;
  } else if (sh.type === 'add-main') {
    const a = E.active(state); const have = new Set(a.items.map(i => i.exId));
    const row = (id) => `<div class="card row link" data-action="do-add-main" data-v="${id}">${anim(id, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(id)}</div><div class="ex-sub">${t(EX[id].equip)}</div></div><span class="chev">+</span></div>`;
    const sug = E.mainSuggestions(a, state).filter(id => !have.has(id));
    const groups = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms'];
    const g = groups.includes(sh.group) ? sh.group : null;
    const list = g || !sug.length ? E.mainByGroup(g || 'Chest', state).filter(id => !have.has(id)) : sug;
    body = `<h2>${t('Add a main exercise')}</h2><p class="muted small">${t('It goes after the other main exercises. Weights follow your history.')}</p>
      <label class="field">${t('Muscle group')}<select data-field="addmain-group">${sug.length ? `<option value="">${t('Fits this workout')}</option>` : ''}${groups.map(x => `<option value="${x}" ${x === (g || (sug.length ? null : 'Chest')) ? 'selected' : ''}>${t(x)}</option>`).join('')}</select></label>
      ${list.map(row).join('')}`;
  } else if (sh.type === 'add-core' && focusKey() !== 'core') {
    body = `<h2>${t('+ Add {x} exercise', { x: focusName() })}</h2><p class="muted small">${t("It's added at the end of today's workout.")}</p>
      ${E.focusList(focusKey(), state).map(id => `<div class="card row link" data-action="do-add-focus" data-v="${id}">${anim(id, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(id)}</div><div class="ex-sub">${EX[id].equip}</div></div><span class="chev">+</span></div>`).join('')}`;
  } else if (sh.type === 'add-core') {
    const c = state.core;
    body = `<h2>${t('Add a core exercise')}</h2><p class="muted small">${t("It's added at the end of today's workout.")}</p>
      <h3 class="block-h">${t('Your ladders')}</h3>
      ${CORE_ORDER.map(k => { const def = E.coreLevelDef(k, c.levels[k] || 1);
        return `<div class="card row link" data-action="do-add-core" data-v="${k}">${anim(def.ex, 'thumb')}<div class="ex-title"><div class="ex-name">${t(CORE_SKILLS[k].name)}: ${exName(def.ex)}</div><div class="ex-sub">${t('Level {n}', { n: c.levels[k] || 1 })} · ${def.sets} × ${def.target}${unitS(def)}</div></div><span class="chev">+</span></div>`; }).join('')}
      <h3 class="block-h">${t('More moves')}</h3>
      ${CORE_EXTRAS.map(x => `<div class="card row link" data-action="do-add-core" data-v="${x.ex}">${anim(x.ex, 'thumb')}<div class="ex-title"><div class="ex-name">${exName(x.ex)}</div><div class="ex-sub">${x.sets} × ${x.target}${unitS(x)}${sideTxt(x)}</div></div><span class="chev">+</span></div>`).join('')}`;
  }
  return `<div class="overlay" data-action="close-sheet"></div><div class="sheet" id="sheet"><div class="grab" data-action="close-sheet" aria-label="${t('Close')}"><i></i></div>${body}</div>`;
}

// Rest timer: a big card in the middle of the screen with a ring.
const restBar = () => `<div id="rest" class="rest-ov hidden"><div class="rest-card">
  <div class="muted small up">${t('Rest')}</div>
  <div class="ring sm"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="track"/><circle cx="100" cy="100" r="88" class="bar" id="rest-ring" stroke-dasharray="${RING}" stroke-dashoffset="0"/></svg><b id="rest-t"></b></div>
  <div class="rest-next" id="rest-l"></div>
  <div class="actions"><button class="btn ghost" data-action="rest-add">+15 s</button><button class="btn" data-action="rest-skip">${t('Skip')}</button></div></div></div>`;

// ───────── render ─────────
/** Puts html in el only when it changed, so everything that stayed the same keeps running. Typed numbers follow the state. */
function put(el, html, fixed) {
  const key = fixed ?? html.replace(/\b(gp|glow)\d+/g, '$1'); // the muscle map numbers its colour ids anew each time
  if (el._html !== key) { el.innerHTML = html; el._html = key; return true; }
  el.querySelectorAll('input.num').forEach(i => { const v = i.getAttribute('value') || ''; if (i.value !== v && i !== document.activeElement) i.value = v; });
  return false;
}
function render() {
  if (!document.getElementById('main')) $app.innerHTML = `<main id="main"></main><div id="r-rest"></div><div id="r-bar"></div><div id="r-sheet"></div><div id="r-hold"></div><div id="toast" class="toast"></div><div id="pr-pop" class="pr-pop" role="status" aria-live="polite"></div>`;
  const part = (id) => document.getElementById(id); const main = part('main');
  const fx = inWorkout();
  document.documentElement.lang = state.settings.lang || 'en';
  const sum = !!view.summary && !view.edit && view.tab === 'today' && !view.detail;
  document.body.classList.toggle('fx-on', fx); document.body.classList.toggle('sum-on', sum);
  if (fx) {
    const p = sessionParts(E.active(state));
    if (main._html !== 'fx') { main.innerHTML = FX.map(k => `<div id="fx-${k}"></div>`).join(''); main._html = 'fx'; }
    for (const k of FX) if (put(part('fx-' + k), p[k], k === 'note' ? p.noteKey : undefined) && k === 'work') { // keep the current (or the new) set in view
      const box = main.querySelector('.fx-chips'); const on = box?.querySelector('.on');
      if (box) box.scrollLeft = view.chipsEnd ? box.scrollWidth : on ? on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2 : 0;
    }
    view.chipsEnd = false;
  } else {
    let html;
    if (view.edit) html = renderEdit();
    else if (view.detail?.type === 'ex') html = renderExercise(view.detail.id);
    else if (view.detail?.type === 'core') html = renderCore();
    else if (view.tab === 'today') html = renderToday();
    else if (view.tab === 'history') html = renderHistory();
    else if (view.tab === 'core') html = renderCore();
    else if (view.tab === 'out') html = acts.page();
    else if (view.tab === 'body') html = renderBody();
    else if (view.tab === 'coach') html = renderCoach();
    else if (view.tab === 'library') html = renderLibrary();
    else html = renderMore();
    put(main, html);
  }
  put(part('r-rest'), fx ? '' : restBar()); // in the workout the rest timer is part of the page
  put(part('r-bar'), fx || sum || view.edit ? '' : tabbar());
  put(part('r-sheet'), renderSheet());
  put(part('r-hold'), holdOverlay());
  document.body.classList.toggle('noscroll', !!view.sheet || !!hold.uid);
  if (view.tab === 'more' && !view.detail) showPersist();
  $app.querySelectorAll('[data-swipe]').forEach(el => { if (view.slide[el.dataset.swipe] && !el.scrollLeft) el.scrollLeft = el.scrollWidth; });
  if (sum) { if (view.sumPage && !$app.querySelector('.done-pages').scrollLeft) goPage(view.sumPage, false); syncPages(); }
  hydrate3d($app);
  tickRest();
  syncWake();
}
/** "New record!" card: slides in, stays 3 s, slides out. It is not part of the page, so a redraw can't keep it. */
function showRecord(text, name) {
  const el = document.getElementById('pr-pop'); if (!el) return;
  clearTimeout(showRecord._t);
  el.innerHTML = `<span>🏆</span><div><b>${t('New record!')} ${esc(text)}</b><small>${esc(name)}</small></div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  showRecord._t = setTimeout(hideRecord, 3000);
}
function hideRecord() { clearTimeout(showRecord._t); document.getElementById('pr-pop')?.classList.remove('show'); }
function toast(msg) {
  view.toast = msg; clearTimeout(toast._t);
  const el = document.getElementById('toast'); if (el) { el.textContent = msg; el.classList.add('show'); }
  toast._t = setTimeout(() => { view.toast = null; document.getElementById('toast')?.classList.remove('show'); }, 3500);
}
// History groups and settings sections remember whether you opened or closed them
document.addEventListener('toggle', (e) => {
  const d = e.target; const g = d.dataset?.grp; if (!g) return;
  view.histOpen[g] = d.open;
  // Settings: only one section open at a time
  if (d.open && d.classList.contains('set')) document.querySelectorAll('details.grp.set[open]').forEach(o => { if (o !== d) { o.open = false; view.histOpen[o.dataset.grp] = false; } });
}, true);
// swipe carousel: remember which slide is showing and update the dots
document.addEventListener('scroll', (e) => {
  const el = e.target;
  if (el.classList && el.classList.contains('done-pages')) { // Finish screen: the page nearest to the left edge is showing
    const x0 = el.children[0].offsetLeft; const far = (p) => Math.abs(p.offsetLeft - x0 - el.scrollLeft); const l = [...el.children];
    const i = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 ? l.length - 1 : l.reduce((m, p, k) => (far(p) < far(l[m]) ? k : m), 0);
    if (i !== (view.sumPage || 0)) { view.sumPage = i; syncPages(); } return;
  }
  if (!el.dataset || !el.dataset.swipe) return;
  const on = el.scrollLeft > el.clientWidth / 2 ? 1 : 0; const key = el.dataset.swipe;
  if ((view.slide[key] || 0) === on) return;
  view.slide[key] = on;
  const dots = document.querySelector(`[data-dots="${key}"]`);
  if (dots) { dots.children[0].className = on ? '' : 'on'; dots.children[1].className = on ? 'on' : ''; dots.querySelector('em').textContent = dotText(on, dots.dataset.is3d); }
}, true);
async function showPersist() {
  const el = document.getElementById('persist'); if (!el || !navigator.storage?.persisted) return;
  const p = await navigator.storage.persisted();
  el.textContent = p ? t("🔒 Storage is persistent: iOS won't clear it automatically.") : t('Storage not yet marked persistent: install to Home Screen and keep backups.');
}

// ───────── timers ─────────
const endKind = () => state.settings.endSound || 'bell';
function stopRest() { rest.endAt = 0; rest.planned = false; sound.cancelCountdown('rest'); }
function startRest(sec, label) { sound.cancelCountdown('rest'); rest.endAt = Date.now() + sec * 1000; rest.total = sec; rest.label = label; rest.planned = false; tickRest(); }
function tickRest() {
  const el = document.getElementById('rest');
  const left = Math.ceil((rest.endAt - Date.now()) / 1000);
  const loud = state.settings.restSound !== false && state.settings.sound !== false;
  if (left <= 0) {
    el?.classList.add('hidden');
    if (rest.endAt) {
      // rest is over: back to the set (only once). The sound was already put on the audio clock (see below).
      if (loud && !rest.planned) sound.countdown(0, endKind());
      rest.endAt = 0; rest.planned = false;
      if (navigator.vibrate) navigator.vibrate(300);
      if (inWorkout() && !document.activeElement?.matches('input.num')) render(); // not while you type a number
    }
    return;
  }
  // 4 s before the end: plan beep (3) · beep (2) · beep (1) · end sound (0) on the audio clock, so they come exactly on time
  if (loud && !rest.planned && rest.endAt - Date.now() <= 4200) { rest.planned = true; sound.countdown(rest.endAt - Date.now(), endKind()); }
  if (!el) return;
  el.classList.remove('hidden');
  document.getElementById('rest-t').textContent = mmss(left);
  const lbl = document.getElementById('rest-l'); if (lbl) lbl.textContent = rest.label;
  const ring = document.getElementById('rest-ring');
  if (ring && rest.total) ring.setAttribute('stroke-dashoffset', RING * (1 - Math.min(1, (rest.endAt - Date.now()) / 1000 / rest.total)));
}
function tickHold() {
  if (!hold.uid) { if (hold.planned) { hold.planned = false; sound.cancelCountdown('hold'); } return; } // cancelled: no more beeps
  const now = Date.now();
  if (hold.phase === 'count') {
    const n = Math.ceil((hold.countEnd - now) / 1000);
    if (n > 0) {
      if (n !== hold.shown) { hold.shown = n; if (n <= 3) sound.beep(); const el = document.getElementById('hold-n'); if (el) el.textContent = n; }
      return;
    }
    hold.phase = 'run'; hold.startAt = now; hold.endAt = now + hold.secs * 1000; hold.shown = 0; sound.beep(true); render(); return;
  }
  const left = (hold.endAt - now) / 1000;
  const el = document.getElementById('hold-t'); if (el) el.textContent = mmss(Math.ceil(left));
  const ring = document.getElementById('hold-ring'); if (ring) ring.setAttribute('stroke-dashoffset', RING * (1 - Math.max(0, left) / hold.secs));
  // the last 3 seconds beep, the same way as in a rest
  if (!hold.planned && left <= 4.2) { hold.planned = true; sound.countdown(left * 1000, endKind(), 'hold'); }
  if (left <= 0) {
    hold.planned = false; if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    const name = exName(findItem(hold.uid)?.exId); const secs = hold.secs;
    const flow = !view.coreDraft && E.active(state)?.flow; logHold(secs); if (!flow) toast(`🔔 ${t('Time! {x} · {s} s logged', { x: name, s: Math.round(secs) })}`); render();
  }
}
/** After a finished set: record?, rest timer, and on to the next exercise after the last set. */
function afterSet(it, i) {
  const s = view.coreDraft ? null : E.active(state); const more = it.sets.some(x => !x.done);
  view.sel = null; view.pr = null;
  if (s && E.isRecord(s, it, i, state)) { showRecord(setText(it, it.sets[i]), exName(it.exId)); if (navigator.vibrate) navigator.vibrate([80, 60, 160]); }
  const pair = s ? E.supersetNext(s, it) : null;
  if (pair) { // superset: straight to the partner, rest after both
    view.openUid = pair.go.uid; if (inWorkout() && pair.go !== it) window.scrollTo(0, 0);
    if (pair.rest) startRest(E.restFor(it, state.settings), `${t('next:')} ${exName(pair.go.exId)}`); else stopRest();
    return;
  }
  const nextIt = !more && s ? nextOpen(s, it) : null;
  if (more) startRest(E.restFor(it, state.settings), it.unit === 'sec' ? t('next hold') : t('next: set {n}', { n: it.sets.findIndex(x => !x.done) + 1 }));
  else if (nextIt) { startRest(E.restFor(it, state.settings, true), `${t('next:')} ${exName(nextIt.exId)}`); view.openUid = nextIt.uid; if (inWorkout()) window.scrollTo(0, 0); }
  else stopRest(); // that was the last set
}
/** Ticks the next open set of the timed exercise with the seconds held. */
const CHANGE_SIDE = 8;
function logHold(secs) {
  if (hold.planned) { hold.planned = false; sound.cancelCountdown('hold'); } // stopped early
  const it = findItem(hold.uid); hold.uid = null; hold.phase = null;
  if (!it) return;
  const i = it.sets.findIndex(x => !x.done); if (i < 0) return;
  it.sets[i].r = secs; it.sets[i].done = true;
  afterSet(it, i);
  const s = view.coreDraft ? null : E.active(state); if (s?.flow && E.isStretch(it)) { flowOn(s, it); saveActiveSoon(); return; }
  // the other side of a stretch starts by itself, after a moment to turn around
  if (E.isStretch(it) && it.sets[i].side && it.sets.some(x => !x.done)) { stopRest(); const st = it.sets.find(x => !x.done); st.r = hold.secs || it.target.r; Object.assign(hold, { uid: it.uid, phase: 'count', change: true, next: false, easy: false, secs: Math.max(5, +st.r), countEnd: Date.now() + CHANGE_SIDE * 1000, shown: 0 }); }
  saveActiveSoon();
}
/** Guided flow: the next pose or round starts by itself after a short gap. At the end it offers to finish. */
function flowOn(s, from) {
  stopRest(); const it = flowNext(s, view.flowSkip || []); hold.next = false;
  if (!it || !E.isStretch(it)) { if (!s.items.some(i => i.sets.some(x => !x.done))) actions.finish(); return; }
  const st = it.sets.find(x => !x.done); const side = it === from && !!st.side; view.openUid = it.uid; view.sel = null;
  Object.assign(hold, { uid: it.uid, phase: 'count', change: side, next: true, easy: it === from && !side && it.block === 'cardio', secs: Math.max(5, +st.r || it.target.r), countEnd: Date.now() + flowGap(from, it) * 1000, shown: 0 });
}
let warmPlanned = false;
function tickWarm() {
  const a = E.active(state); const w = a?.warmup;
  if (!w || !w.startAt || w.endAt) { if (warmPlanned) { warmPlanned = false; sound.cancelCountdown('warm'); } return; }
  const el = (Date.now() - w.startAt) / 1000;
  const left = (w.plan || 8) * 60 - el;
  if (w.mode === 'timed' && !warmPlanned && left <= 4.2) { warmPlanned = true; sound.countdown(left * 1000, endKind(), 'warm'); }
  if (w.mode === 'timed' && left <= 0) {
    warmPlanned = false;
    finishWarm(w, w.startAt + (w.plan || 8) * 60000);
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    toast(`🔔 ${isSteady(a) ? t('Time is up! Enter the distance if you like.') : t('Warm-up time is up! Enter the distance if you like.')}`); render(); return;
  }
  const out = document.getElementById('warm-t'); if (out) out.textContent = mmss(w.mode === 'timed' ? left : el);
}
function finishWarm(w, endAt) {
  w.endAt = endAt;
  w.sec = Math.max(1, Math.round((w.endAt - w.startAt) / 1000));
  w.minutes = Math.max(1, Math.round(w.sec / 60));
  saveActiveSoon();
}
setInterval(() => { tickRest(); tickHold(); tickWarm(); }, 200);
// Back from another app or a locked screen: the audio clock stood still, so plan the last seconds again.
document.addEventListener('visibilitychange', () => { if (document.hidden) return; sound.cancelCountdown(); rest.planned = hold.planned = warmPlanned = false; });
document.addEventListener('click', () => { if (wantAwake()) sound.keepAlive(); }, true);

// ───────── actions ─────────
/** `keep` = label of the safe button; it then comes first, where the button you just tapped was, so a double tap can't confirm. */
function confirmSheet(title, text, yes, fn, danger = false, alt = null, keep = '') { view.sheet = { type: 'confirm', title, text, yes, fn, danger, alt, keep, at: Date.now() }; render(); }
const findItem = (uid) => (view.coreDraft?.item.uid === uid ? view.coreDraft.item : E.active(state)?.items.find(i => i.uid === uid));
const updateWarmStats = () => { const a = E.active(state); const el = document.getElementById('warm-stats'); if (a && el) el.innerHTML = warmStatsHtml(E.warmupStats(a.warmup, state.settings.profile)); };

/** Saves a new workout and opens it. */
async function beginSession(sess) {
  const first = sess.items.find(i => i.block === 'main'); // light sets before the first main lift
  if (first && hasWeight(first) && state.settings.warmSets !== false) setWarm(first);
  state.sessions.push(sess); view.openUid = null; view.sel = null; await db.putSession(sess); window.scrollTo(0, 0);
}
const actions = {
  tab: (v) => {
    // During a workout you stay in it: other tabs are locked until you finish or discard it.
    if (E.active(state) && v !== 'today') { view.sheet = { type: 'locked' }; return; }
    view.tab = v; view.detail = null; view.prevDetail = null; view.sheet = null; view.coreDraft = null; view.mixRun = null; view.patDraft = null; window.scrollTo(0, 0);
  },
  duration: async (v) => { state.settings.duration = +v; await saveMeta(); },
  why: (v) => { view.sheet = { type: 'why', id: v }; },
  'coach-other': () => { weekChallenge(true); },
  'coach-all': () => { view.coachAll = !view.coachAll; },
  'goal-pick': () => { view.sheet = { type: 'goal' }; },
  'goal-set': async (v) => { if (v !== state.settings.goal) { state.settings.goal = v; state.settings.goalAt = E.localDay(); } if (view.sheet) view.sheet = null; await saveMeta(); },
  'focus-pick': () => { view.sheet = { type: 'focus' }; },
  'focus-set': async (v) => { state.settings.focus = v; view.moveTab = null; view.mix = null; view.sheet = null; await saveMeta(); window.scrollTo(0, 0); },
  'focus-open': (v) => openMove(focusKey() === 'core' ? F.coreKey(v, state) : v),
  'move-tab': (v) => { view.moveTab = v; },
  'mix-shuffle': () => { todayMix(true); },
  'mix-start': () => { view.mixRun = { skip: [], moves: [], sets: 0, fresh: 0, events: [] }; nextInMix(); },
  'mix-open': (v) => openMove(todayMix().items[+v].key),
  'mix-skip': () => { hold.uid = null; hold.phase = null; view.mixRun.skip.push(view.coreDraft.mixAt); nextInMix(); },
  'do-add-focus': (v) => {
    const a = E.active(state); if (!a) return;
    const it = { ...E.focusItem(v, focusKey(), state), added: true }; a.items.push(it);
    view.sheet = null; view.openUid = it.uid; view.tab = 'today'; view.detail = null; saveActiveSoon();
    view.sel = null; stopRest(); window.scrollTo(0, 0);
  },
  'locked-finish': () => { view.sheet = null; actions.finish(); },
  // Back returns to the same place in the list.
  back: () => { view.detail = view.prevDetail || null; view.prevDetail = null; const y = view.scrolls.pop() || 0; requestAnimationFrame(() => window.scrollTo(0, y)); },
  slide: (key) => { const el = document.querySelector(`[data-swipe="${key}"]`); if (el) el.scrollTo({ left: view.slide[key] ? 0 : el.scrollWidth, behavior: 'smooth' }); },
  tip: (v) => { view.sheet = { type: 'tip', k: v }; },
  start: async (v) => {
    await beginSession(E.buildSession(v, state)); view.pick = null;
    if (state.settings.nextOverride) { state.settings.nextOverride = null; await saveMeta(); }
    window.scrollTo(0, 0);
  },
  'core-open': (v) => openMove(v),
  'core-close': () => { view.coreDraft = null; view.detail = null; view.mixRun = null; hold.uid = null; stopRest(); },
  'core-log': async () => {
    const dr = view.coreDraft; if (!dr) return;
    if (hold.uid === dr.item.uid) hold.uid = null;
    const isNew = !E.history(dr.item.exId, state).length;
    const res = E.logCoreItem(dr.item, state, dr.startedAt);
    if (res.where === 'active') saveActiveSoon(); else await db.putSession(res.session);
    await saveMeta();
    if (dr.mixAt != null && view.mixRun) { // on to the next move of the mix; the end shows the sum
      const run = view.mixRun; run.moves.push(dr.item.exId); run.sets += dr.item.sets.filter(x => x.done).length; run.fresh += +isNew; run.events.push(...res.events.filter(e => e.type === 'level'));
      nextInMix(); return;
    }
    view.coreDraft = null; view.detail = null; stopRest();
    const lvl = res.events.find(e => e.type === 'level');
    const x = exName(dr.item.exId);
    const where = res.where === 'active' ? t('{x} logged in your workout ✓', { x }) : res.where === 'today' ? t("{x} logged in today's workout ✓", { x }) : (res.session.template === 'FOCUS' ? t('{x} logged as a new session ✓', { x }) : t('{x} logged as a new core session ✓', { x }));
    toast(where + (lvl ? ' · ' + tDyn(lvl.text) : ''));
  },
  'hold-adj': (v, el) => {
    const it = findItem(el.dataset.uid); if (!it) return;
    for (const st of it.sets) if (!st.done) st.r = Math.min(600, Math.max(5, (+st.r || it.target.r) + +v));
    saveActiveSoon();
  },
  'hold-start': (_, el) => {
    const it = findItem(el.dataset.uid); if (!it) return;
    const st = it.sets.find(x => !x.done); if (!st) return;
    sound.unlock(); view.flowSkip = [];
    Object.assign(hold, { uid: it.uid, phase: 'count', change: false, next: false, easy: false, secs: Math.max(5, +st.r || it.target.r || 30), countEnd: Date.now() + 3000, shown: 0 });
    stopRest();
  },
  'hold-stop': () => {
    if (hold.phase !== 'run') { hold.uid = null; hold.phase = null; return; }
    const secs = Math.round((Date.now() - hold.startAt) / 1000);
    if (secs >= 3) logHold(Math.min(secs, hold.secs)); else { hold.uid = null; hold.phase = null; }
  },
  'hold-cancel': () => { hold.uid = null; hold.phase = null; },
  'hold-now': () => { hold.countEnd = Date.now(); tickHold(); },
  'hold-skip': () => { const s = E.active(state); const it = findItem(hold.uid); hold.uid = null; hold.phase = null; (view.flowSkip ||= []).push(it.uid); flowOn(s, it); },
  'test-gong': () => { sound.unlock(); sound.countdown(3000, endKind(), 'test'); },
  'cal-move': (v) => { const c = view.cal; const d = new Date(c.y, c.m + +v, 1); view.cal = { y: d.getFullYear(), m: d.getMonth() }; view.histAll = false; },
  'cal-pick': () => { view.sheet = { type: 'months' }; },
  'cal-go': (v) => { const [y, m] = v.split('-').map(Number); view.cal = { y, m }; view.histAll = false; view.sheet = null; window.scrollTo(0, 0); },
  'hist-all': () => { view.histAll = !view.histAll; if (!view.histAll) window.scrollTo(0, 0); },
  'week-stat': (v) => { view.weekStat = v; },
  'ex-stat': (v) => { view.exStat = v; },
  'ex-range': (v) => { view.exRange = +v; },
  'hist-group': (v) => { view.histGroup = v; },
  // A day opens its workout; with two or more that day, the list jumps to them.
  'cal-day': (v) => {
    const list = E.done(state).filter(s => E.localDay(new Date(s.date)) === v);
    if (list.length === 1) { view.scrolls = [window.scrollY]; view.detail = { type: 'session', id: list[0].id }; window.scrollTo(0, 0); return; }
    requestAnimationFrame(() => list.forEach((s, i) => { const el = document.querySelector(`.h-row[data-v="${s.id}"]`); if (!el) return; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); if (!i) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }));
  },
  'add-core': () => { view.sheet = { type: 'add-core' }; },
  'add-stretch': () => { view.sheet = { type: 'add-stretch' }; },
  'do-add-stretch': (v) => {
    const a = E.active(state); if (!a) return;
    const it = E.addStretch(a, v, view.openUid);
    view.sheet = null; view.openUid = it.uid; view.tab = 'today'; view.detail = null; saveActiveSoon();
    view.sel = null; stopRest(); window.scrollTo(0, 0);
  },
  'add-main': () => { view.sheet = { type: 'add-main' }; },
  'do-add-main': (v) => {
    const a = E.active(state); if (!a) return;
    const it = E.addedMainItem(v, state);
    // after the last main exercise, so it sits in the main block (or at the end if there is none)
    let at = -1; a.items.forEach((x, i) => { if (x.block === 'main') at = i; });
    a.items.splice(at >= 0 ? at + 1 : a.items.length, 0, it);
    view.sheet = null; view.openUid = it.uid; view.tab = 'today'; view.detail = null; saveActiveSoon();
    view.sel = null; stopRest(); window.scrollTo(0, 0);
  },
  'do-add-core': (v) => {
    const a = E.active(state); if (!a) return;
    const it = E.addedCoreItem(v, state); a.items.push(it);
    view.sheet = null; view.openUid = it.uid; view.tab = 'today'; view.detail = null; saveActiveSoon();
    view.sel = null; stopRest(); window.scrollTo(0, 0);
  },
  // light warm-up sets
  warmset: (_, el) => {
    const it = findItem(el.dataset.uid); const x = it?.warm?.[+el.dataset.i]; if (!x) return;
    x.done = !x.done; view.sel = null; stopRest();
    if (x.done) { sound.unlock(); startRest(60, ''); }
    saveActiveSoon();
  },
  'warm-skip': (_, el) => { const it = findItem(el.dataset.uid); it.warm = it.warm.filter(x => x.done); if (!it.warm.length) delete it.warm; stopRest(); saveActiveSoon(); },
  superset: (_, el) => { view.sheet = { type: 'superset', uid: el.dataset.uid }; },
  'do-ss': (v, el) => { const s = E.active(state); const a = findItem(el.dataset.uid), b = findItem(v); if (a && b) E.pairItems(s, a, b); view.sheet = null; saveActiveSoon(); },
  'ss-off': (_, el) => { const s = E.active(state); const it = findItem(el.dataset.uid); const m = E.mateOf(s, it); delete it.ss; if (m) delete m.ss; saveActiveSoon(); },
  // Body screen
  'body-week': (v) => { view.bodyWeek = Math.min(0, view.bodyWeek + +v); },
  'body-mode': (v) => { view.bodyMode = v; },
  'body-metric': (v) => { view.metric = v; },
  'body-add': (v) => { view.sheet = { type: 'body', d: v || E.localDay(), edit: !!v }; },
  'body-save': async () => {
    const d = document.querySelector('[data-field=body-date]').value || E.localDay();
    const vals = Object.fromEntries([...document.querySelectorAll('[data-body]')].map(i => [i.dataset.body, i.value]));
    if (view.sheet.edit && view.sheet.d !== d) state.settings.body = B.setBodyEntry(state.settings.body, view.sheet.d, {}); // moved to another day
    state.settings.body = B.setBodyEntry(state.settings.body, d, vals);
    useNewestWeight([d]);
    view.sheet = null; await saveMeta(); bodyToast();
  },
  'body-import': () => { view.sheet = { type: 'body-import' }; },
  'body-all': () => { view.bodyAll = true; },
  'body-paste': async () => {
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch (_) { toast(t('The phone did not allow it. Paste into the text box instead.')); return; }
    offerBody((await bodyImport()).parseBodyText(text, E.localDay()));
  },
  'body-read': async () => { const text = document.getElementById('body-text').value; offerBody((await bodyImport()).parseBodyText(text, E.localDay())); },
  'body-del': async () => { state.settings.body = B.setBodyEntry(state.settings.body, view.sheet.d, {}); view.sheet = null; await saveMeta(); },
  go: (v) => { if (!v) return; if (v !== view.openUid) hideRecord(); view.openUid = v; view.sel = null; view.sheet = null; window.scrollTo(0, 0); },
  'open-plan': () => { view.sheet = { type: 'plan' }; },
  'open-more': () => { view.sheet = { type: 'more' }; },
  'pick-set': (_, el) => { const i = +el.dataset.i; const it = findItem(el.dataset.uid); // the next set can be picked while you rest, to change it early
    view.sel = (view.sel?.i === i && view.sel.uid === it.uid) || (i === it.sets.findIndex(x => !x.done) && rest.endAt <= Date.now() && warmIdx(it) < 0) ? null : { uid: it.uid, i }; },
  'pick-end': () => { view.sel = null; },
  // − / + under the big numbers. Only the number changes on the page.
  step: (v, el) => {
    const it = findItem(el.dataset.uid); const st = it?.sets[+el.dataset.i]; if (!st) return;
    markOwn(it, +el.dataset.i);
    if (el.dataset.f === 'w') {
      const w = +st.w || 0; const by = E.loadStep(EX[it.exId], +v < 0 ? w - 0.01 : w);
      st.w = Math.max(0, Math.round((w + +v * by) * 4) / 4);
    } else if (it.unit === 'sec') {
      const r = Math.min(600, Math.max(5, (+st.r || it.target.r) + +v * 10));
      if (st.done) st.r = r; else for (const x of it.sets.slice(+el.dataset.i)) if (!x.done) x.r = r;
    } else st.r = Math.max(0, (+st.r || 0) + +v);
    const inp = el.closest('.fx-step').querySelector('input'); inp.value = st[el.dataset.f]; syncChips(it);
    saveActiveSoon();
  },
  'warm-machine': (v) => { const w = E.active(state).warmup; const was = w.exId; w.exId = v; if (v !== 'treadmill') delete w.incline;
    E.active(state).items.forEach(i => { if (i.block === 'cardio' && i.exId === was) i.exId = v; }); saveActiveSoon(); }, // intervals stay on the same machine
  'warm-mode': (v) => { E.active(state).warmup.mode = v; saveActiveSoon(); },
  'warm-plan': (v) => { const w = E.active(state).warmup; w.plan = Math.min(60, Math.max(1, (w.plan || 8) + +v)); saveActiveSoon(); },
  'warm-start': () => {
    const w = E.active(state).warmup; sound.unlock();
    w.mode = w.mode || 'free'; w.startAt = Date.now(); delete w.endAt; delete w.sec; w.done = false; saveActiveSoon();
  },
  'warm-manual': () => { const w = E.active(state).warmup; const now = Date.now(); w.startAt = now; w.endAt = now; w.sec = (w.mode === 'timed' ? (w.plan || 8) : 0) * 60; w.minutes = Math.round(w.sec / 60); saveActiveSoon();
    setTimeout(() => document.querySelector('[data-field="warm-time"]')?.focus(), 60); },
  'warm-stop': () => { const w = E.active(state).warmup; if (w.startAt && !w.endAt) finishWarm(w, Date.now()); },
  'warm-done': () => {
    const a = E.active(state); const w = a.warmup;
    if (w.startAt && !w.endAt) finishWarm(w, Date.now());
    w.done = !w.done; if (w.done) { view.openUid = (a.items.find(i => !isDone(i)) || a.items[0])?.uid; window.scrollTo(0, 0); } saveActiveSoon();
  },
  'set-done': (_, el) => {
    const it = findItem(el.dataset.uid); if (!it) return; const i = +el.dataset.i; const st = it.sets[i];
    st.done = !st.done;
    if (st.done) {
      carryOn(it, i);
      sound.unlock();
      afterSet(it, i);
    } else { stopRest(); view.sel = null; view.pr = null; }
    saveActiveSoon();
  },
  'add-set': (_, el) => { const it = findItem(el.dataset.uid); const l = it.sets[it.sets.length - 1]; if (l.side) it.sets.push({ w: '', r: l.r, done: false, side: 'L' }, { w: '', r: l.r, done: false, side: 'R' }); else it.sets.push({ w: l.w, r: l.r, done: false }); view.chipsEnd = true; saveActiveSoon(); },
  // Takes away the last open set. A finished set is only removed after you confirm.
  'rm-set': (_, el) => {
    const it = findItem(el.dataset.uid); if (!it || it.sets.length < 2) return;
    const drop = (i) => { it.sets.splice(i, 1); view.sel = null; view.chipsEnd = true; saveActiveSoon(); };
    const i = it.sets.findLastIndex(x => !x.done);
    if (i >= 0) { drop(i); return; }
    const last = it.sets.length - 1;
    confirmSheet(t('Remove set {n}?', { n: last + 1 }), t('You already finished this set: {x}.', { x: setText(it, it.sets[last]) }), t('Remove'), () => drop(last), true);
  },
  'see-plan': () => document.getElementById('today-plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  info: (v) => { view.sheet = { type: 'info', id: v, back: view.sheet?.type === 'extras' ? view.sheet : null }; }, // closing it goes back to the plan
  swap: (_, el) => { view.sheet = { type: 'swap', uid: el.dataset.uid }; },
  'do-swap': (v) => {
    const a = E.active(state); const idx = a.items.findIndex(i => i.uid === view.sheet.uid);
    swapAt(a, idx, v); view.openUid = a.items[idx].uid; view.sel = null; view.sheet = null; saveActiveSoon();
  },
  'exclude-swap': async (v) => {
    if (!state.settings.excluded.includes(v)) state.settings.excluded.push(v);
    await saveMeta();
    const a = E.active(state); const idx = a.items.findIndex(i => i.uid === view.sheet.uid);
    const alt = E.swapChoices(a.items[idx], a, state)[0];
    if (alt) swapAt(a, idx, alt);
    view.sheet = null; saveActiveSoon();
  },
  // "Not in my gym" during a workout: mark it and swap to the first alternative that is in your gym.
  'not-gym': (_, el) => {
    const a = E.active(state); const idx = a?.items.findIndex(i => i.uid === el.dataset.uid); if (!(idx >= 0)) return;
    const it = a.items[idx]; const name = exName(it.exId);
    const alt = E.swapChoices(it, a, state)[0];
    const go = async () => {
      if (!state.settings.excluded.includes(it.exId)) state.settings.excluded.push(it.exId);
      await saveMeta();
      if (alt) { swapAt(a, idx, alt); view.openUid = a.items[idx].uid; view.sel = null; stopRest(); hideRecord(); saveActiveSoon(); }
      view.sheet = null; render();
      toast(alt ? t('Swapped to {x}. You can bring it back in Settings → Not in my gym.', { x: exName(alt) }) : t('Marked as not in your gym. No other machine for this one.'));
    };
    const done = it.sets.filter(x => x.done).length;
    confirmSheet(t('“{x}” is not in my gym?', { x: name }),
      (alt ? t('The app will use {y} instead, today and in future workouts.', { y: `<b>${esc(exName(alt))}</b>` }) : t('It will not be planned again.')) + (done ? ' ' + t('The {n} set(s) you already did on it are replaced.', { n: done }) : ''),
      alt ? t('Yes, swap it') : t('Yes, mark it'), go);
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
    confirmSheet(t('Finish workout?'), left ? t("{n} set(s) are not ticked. They'll be saved as skipped, and that's fine.", { n: left }) : t('Great work. Save this session?'), t('Save workout'), async () => {
      if (a.warmup?.startAt && !a.warmup.endAt) finishWarm(a.warmup, Date.now());
      const core = structuredClone(state.core); // from before this workout, for corrections on the Finish screen
      const events = E.finishSession(a, state);
      await db.putSession(a); await saveMeta();
      view.sumPage = 0; view.summary = { sess: a, events, core }; view.openUid = null; view.sel = null; view.pr = null; stopRest(); hold.uid = null; window.scrollTo(0, 0);
      setTimeout(confetti, 120);
    }, false, { label: t("Discard, don't save"), fn: () => actions.discard() });
  },
  // Only ever deletes the workout that is in progress right now; finished sessions are never touched here.
  discard: () => { const n = E.active(state)?.items.reduce((k, i) => k + i.sets.filter(x => x.done).length, 0) || 0;
    confirmSheet(t('Are you sure?'), (n ? t('The {n} set(s) you did in this workout will be deleted.', { n: `<b>${n}</b>` }) + ' ' : '') + t('Nothing from this session will be saved. Your earlier workouts stay as they are.'), t('Yes, discard it'), async () => {
    const a = E.active(state); if (!a) return;
    state.sessions = state.sessions.filter(s => s !== a); await db.deleteSession(a.id); view.openUid = null; view.sel = null; view.pr = null; view.slide = {}; stopRest(); hold.uid = null;
    }, true, null, t('No, keep my workout')); },
  'close-summary': () => { view.summary = null; view.sumPage = 0; },
  'share-stats': () => shareStats(),
  'sum-page': (v) => goPage(+v),
  'sum-next': () => goPage((view.sumPage || 0) + 1),
  'edit-sess': (v) => openEdit(v),
  'ed-done': (_, el) => { const x = view.edit.sets[+el.dataset.k][+el.dataset.i]; x.done = !x.done; },
  'ed-add': (_, el) => { const l = view.edit.sets[+el.dataset.k]; const last = l[l.length - 1] || { w: '', r: '' }; l.push({ w: last.w, r: last.r, done: true }); },
  'ed-save': () => saveEdit(),
  'ed-cancel': () => {
    if (JSON.stringify(view.edit.sets) === view.edit.was) { closeEdit(); return; }
    confirmSheet(t('Leave without saving?'), t('Your changes to this workout will be lost.'), t('Leave'), () => closeEdit(), true, null, t('Back to editing'));
  },
  'hist-mode': (v) => { view.histMode = v; },
  sess: (v) => { view.scrolls = [window.scrollY]; view.detail = { type: 'session', id: v }; window.scrollTo(0, 0); },
  ex: (v) => { view.scrolls = view.detail ? [...view.scrolls, window.scrollY] : [window.scrollY]; view.prevDetail = view.detail; view.detail = { type: 'ex', id: v }; view.sheet = null; window.scrollTo(0, 0); },
  'del-sess': (v) => confirmSheet(t('Delete session?'), t('This removes it from your history permanently.'), t('Delete'), async () => {
    state.sessions = state.sessions.filter(s => s.id !== v); await db.deleteSession(v); view.detail = null;
  }, true),
  'lib-group': (v) => { view.libGroup = v; },
  'pat-preset': async (v) => { E.setPattern(v.split(''), state); state.settings.nextOverride = null; await saveMeta(); },
  'pat-edit': () => { view.patDraft = []; },
  'pat-add': (v) => { if (view.patDraft.length < 12) view.patDraft.push(v); },
  'pat-del': () => { view.patDraft.pop(); },
  'pat-cancel': () => { view.patDraft = null; },
  'pat-save': async () => { if (!view.patDraft?.length) return; E.setPattern(view.patDraft, state); state.settings.nextOverride = null; view.patDraft = null; await saveMeta(); },
  'rest-set': async (v, el) => { const r = state.settings.rest; const k = el.dataset.k; r[k] = Math.min(600, Math.max(15, (+r[k] || 60) + +v)); await saveMeta(); },
  override: async (v) => { state.settings.nextOverride = v === 'auto' ? null : v; await saveMeta(); },
  pick: (v) => { view.pick = v; },
  days: async (v) => { E.setDays(state, +v); view.pick = null; await saveMeta(); },
  'inj-del': async (v) => { state.settings.injuries = E.injuriesOf(state).filter(x => x.area !== v); await saveMeta(); },
  'inj-kind': async (v, el) => { const x = E.injuriesOf(state).find(i => i.area === v); if (x) { x.kind = el.dataset.k; x.at = E.strengthDone(state).length; } await saveMeta(); },
  'inj-strict': async (v, el) => { const x = E.injuriesOf(state).find(i => i.area === v); if (x) x.strict = el.dataset.k === '1'; await saveMeta(); },
  // "Is it better?" for a temporary injury after 10 workouts
  'inj-healed': async (v) => { state.settings.injuries = E.injuriesOf(state).filter(x => x.area !== v); await saveMeta(); toast(t('Great! Exercises for your {x} are back in the plan.', { x: areaName(v).toLowerCase() })); },
  'inj-notyet': async (v) => { const x = E.injuriesOf(state).find(i => i.area === v); if (x) x.at = E.strengthDone(state).length; await saveMeta(); },
  export: async () => {
    const data = { app: 'gymapp', version: 1, exportedAt: new Date().toISOString(), sessions: state.sessions, settings: state.settings, core: state.core, notes: state.notes, activities: state.acts };
    const name = `gym-backup-${E.localDay()}.json`;
    const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Gym backup' });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); }
      state.settings.lastBackup = new Date().toISOString(); await saveMeta();
    } catch (_) { /* user cancelled share */ }
  },
  reset: () => confirmSheet(t('Erase everything?'), t('All sessions, activities, core levels and notes will be deleted from this phone. Export a backup first if unsure.'), t('Erase all'), async () => {
    await db.clearAll(); location.reload();
  }, true),
  'rest-add': () => { rest.endAt += 15000; rest.total = Math.max(rest.total, (rest.endAt - Date.now()) / 1000); rest.planned = false; sound.cancelCountdown('rest'); tickRest(); },
  'rest-skip': () => { rest.endAt = 0; rest.planned = false; sound.cancelCountdown('rest'); document.getElementById('rest')?.classList.add('hidden'); },
  'close-sheet': () => { view.sheet = view.sheet?.back || null; },
  'hw-edit': async (v) => { if (!v && view.warmEdit) { const s = state.sessions.find(x => x.id === view.warmEdit); if (s) await db.putSession(s); } view.warmEdit = v || null; },
  'confirm-yes': async () => { if (view.sheet.keep && Date.now() - view.sheet.at < 600) return; const fn = view.sheet.fn; view.sheet = null; await fn(); },
  ...acts.actions,
  ...plans.actions,
  'confirm-alt': async () => { const fn = view.sheet.alt.fn; view.sheet = null; await fn(); },
};

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT') return;
  if (el.classList.contains('grab') && Date.now() - (drag.noTap || 0) < 400) return;
  const fn = actions[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  if (view.sheet?.type === 'more') view.sheet = null; // the ⋯ menu closes when you pick something
  await fn(el.dataset.v, el);
  if (!['rest-add', 'test-gong', 'slide', 'step'].includes(el.dataset.action)) render();
});

// Sheets: pull down on the handle (or anywhere, when the sheet is scrolled to the top) to close it.
const drag = { on: false };
document.addEventListener('touchstart', (e) => {
  const sh = e.target.closest?.('#sheet'); drag.on = false; if (!sh || e.touches.length !== 1) return;
  const grab = !!e.target.closest('.grab');
  if (!grab && (sh.scrollTop > 0 || e.target.closest('canvas, .swipe, input, textarea, select, .fx-chips'))) return;
  Object.assign(drag, { on: true, sh, grab, y: e.touches[0].clientY, x: e.touches[0].clientX, t: Date.now(), dy: 0, dir: null });
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!drag.on) return;
  const dy = e.touches[0].clientY - drag.y; const dx = e.touches[0].clientX - drag.x;
  if (!drag.dir) { if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return; drag.dir = Math.abs(dx) > Math.abs(dy) || dy < 0 ? 'no' : 'down'; }
  if (drag.dir !== 'down') { drag.on = false; return; }
  e.preventDefault();
  drag.dy = Math.max(0, dy);
  drag.sh.style.transition = 'none'; drag.sh.style.transform = `translateY(${drag.dy}px)`;
  const ov = drag.sh.previousElementSibling; if (ov) ov.style.opacity = String(Math.max(0.2, 1 - drag.dy / 400));
}, { passive: false });
document.addEventListener('touchend', () => {
  if (!drag.on) return; drag.on = false;
  const { sh, dy } = drag; const fast = dy > 30 && dy / Math.max(1, Date.now() - drag.t) > 0.5;
  if (!drag.dir || drag.dir !== 'down') return;
  sh.style.transition = 'transform .22s ease-out';
  const ov = sh.previousElementSibling;
  if (dy > 90 || fast) {
    sh.style.transform = 'translateY(105%)'; if (ov) { ov.style.transition = 'opacity .22s'; ov.style.opacity = '0'; }
    setTimeout(() => { view.sheet = null; render(); }, 210);
  } else { sh.style.transform = ''; if (ov) ov.style.opacity = ''; }
  // a pull on the handle is not a tap on it
  if (drag.grab && dy > 6) drag.noTap = Date.now();
});

// Swipes: from the left edge to the right = back (like iOS). In a workout, swipe left / right on the set area = next / previous exercise.
const sw = { on: false };
document.addEventListener('touchstart', (e) => {
  sw.on = false; if (e.touches.length !== 1 || view.sheet || drag.on) return;
  const tg = e.target; const x = e.touches[0].clientX, y = e.touches[0].clientY;
  if (tg.closest?.('#sheet, input, textarea, select, canvas, .swipe, .fx-chips, .done-pages, .tpl-cards, .w-machines, .rest-ring')) return;
  const edge = x < 28; const inWork = !!tg.closest?.('#fx-top, #fx-work, #fx-info, #fx-note, #fx-dock');
  if (!edge && !inWork) return;
  Object.assign(sw, { on: true, x, y, edge, inWork, t: Date.now() });
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!sw.on) return; sw.on = false;
  const p = e.changedTouches[0]; const dx = p.clientX - sw.x, dy = p.clientY - sw.y;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - sw.t > 1200) return;
  const arrows = document.querySelectorAll('.fx-arrow');
  if (arrows.length === 2 && (sw.inWork || sw.edge)) { const b = arrows[dx < 0 ? 1 : 0]; if (!b.disabled) b.click(); return; }
  if (sw.edge && dx > 0) { const b = $app.querySelector('header [data-action="back"], header [data-action="core-close"], header [data-action="tab"]:not(.gear)'); if (b) b.click(); }
}, { passive: true });

// Charts: touch, drag or point at them to read a value.
for (const ev of ['pointerdown', 'pointermove']) document.addEventListener(ev, (e) => { const c = e.target.closest?.('.chart[data-marks]'); if (c) readChart(c, e.clientX); }, { passive: true });

document.addEventListener('input', (e) => {
  const el = e.target; const f = el.dataset.field;
  if (!f) return;
  if (f === 'w' || f === 'r') { const it = findItem(el.dataset.uid); markOwn(it, +el.dataset.i); it.sets[+el.dataset.i][f] = el.value === '' ? '' : +el.value; syncChips(it); saveActiveSoon(); }
  else if (f === 'ed-w' || f === 'ed-r') { // changing a set means you did it
    const { k, i } = el.dataset; const x = view.edit.sets[+k][+i]; x[f.slice(3)] = el.value === '' ? '' : +el.value; x.done = +x.r > 0;
    const row = el.closest('.ed-row'); row.classList.toggle('on', x.done); const b = row.querySelector('.setbtn'); b.classList.toggle('on', x.done); b.setAttribute('aria-pressed', x.done);
  }
  else if (f === 'prof') {
    const k = el.dataset.k; state.settings.profile[k] = el.value === '' ? '' : +el.value;
    clearTimeout(el._t); el._t = setTimeout(saveMeta, 400);
  }
  else if (f === 'warm-min') { const w = E.active(state).warmup; w.minutes = +el.value || 0; delete w.sec; saveActiveSoon(); updateWarmStats(); }
  else if (f === 'warm-time' || f === 'warm-km' || f === 'warm-inc') { const w = E.active(state).warmup; setWarmField(w, f.slice(5), el.value); saveActiveSoon(); updateWarmStats(); }
  else if (f === 'hw-time' || f === 'hw-km' || f === 'hw-inc') { // warm-up of a past workout (History)
    const s = state.sessions.find(x => x.id === el.dataset.v); if (!s) return; s.warmup = s.warmup || { exId: 'treadmill', minutes: 0 };
    setWarmField(s.warmup, f.slice(3), el.value);
    const st = document.getElementById('hw-stats'); if (st) st.innerHTML = warmStatsHtml(E.warmupStats(s.warmup, state.settings.profile));
    clearTimeout(el._t); el._t = setTimeout(() => db.putSession(s), 400);
  }
  else if (f === 'name') { state.settings.name = el.value.slice(0, 30); clearTimeout(el._t); el._t = setTimeout(saveMeta, 400); }
  else if (f === 'note') { const v = el.value.trim(); if (v) state.notes[el.dataset.v] = v; else delete state.notes[el.dataset.v]; clearTimeout(el._t); el._t = setTimeout(saveMeta, 400); }
  else if (f === 'search') {
    const q = el.value.toLowerCase().trim();
    document.querySelectorAll('#liblist [data-name]').forEach(c => { c.style.display = !q || c.dataset.name.includes(q) ? '' : 'none'; });
  }
});
document.addEventListener('focusin', (e) => { if (e.target.classList?.contains('num')) setTimeout(() => e.target.select(), 0); });
document.addEventListener('change', async (e) => {
  const el = e.target; const f = el.dataset.field;
  if (f === 'prof-sex') { state.settings.profile.sex = el.value; await saveMeta(); render(); return; }
  if (f === 'look-theme') { state.settings.theme = el.value; applyLook(state.settings); await saveMeta(); render(); return; }
  if (f === 'look-font') { state.settings.font = el.value; applyLook(state.settings); await saveMeta(); render(); return; }
  if (f === 'lang') { state.settings.lang = el.value; setLang(el.value); await saveMeta(); render(); return; }
  if (f === 'end-sound') { state.settings.endSound = el.value; await saveMeta(); sound.unlock(); sound.countdown(0, el.value, 'test'); render(); return; }
  if (f === 'pick-tpl') { view.pick = el.value; render(); return; }
  if (f === 'addmain-group') { if (view.sheet) view.sheet.group = el.value; render(); return; }
  if (f === 'warm-machine') { const w = E.active(state)?.warmup; if (w) { w.exId = el.value; if (el.value !== 'treadmill') delete w.incline; saveActiveSoon(); render(); } return; }
  if (f === 'override') { state.settings.nextOverride = el.value === 'auto' ? null : el.value; view.pick = null; await saveMeta(); render(); return; }
  if (f === 'inj-add') { if (el.value) { state.settings.injuries = [...E.injuriesOf(state), { area: el.value, kind: 'perm', strict: false, at: E.strengthDone(state).length }]; await saveMeta(); } render(); return; }
  if (f === 'focus') { state.settings.focus = el.value; await saveMeta(); render(); return; }
  if (f === 'sound') { state.settings.sound = el.checked; sound.setEnabled(el.checked); await saveMeta(); if (el.checked) { sound.unlock(); sound.beep(); } render(); return; }
  if (f === 'rest-sound') { state.settings.restSound = el.checked; await saveMeta(); render(); return; }
  if (f === 'warm-sets') { state.settings.warmSets = el.checked; await saveMeta(); render(); return; }
  if (f === 'body-date') { // a day you already filled in opens with its values
    if (el.value && B.cleanBody(state.settings.body).some(x => x.d === el.value)) { // what you typed so far comes along, except when you were changing another day
      const typed = view.sheet.edit ? {} : Object.fromEntries([...document.querySelectorAll('[data-body]')].filter(i => i.value).map(i => [i.dataset.body, i.value]));
      view.sheet = { type: 'body', d: el.value, draft: Object.keys(typed).length ? typed : undefined }; render();
    }
    return;
  }
  if (f === 'stretch') { state.settings.stretch = el.checked; await saveMeta(); render(); return; }
  if (f === 'awake') { state.settings.keepAwake = el.checked; await saveMeta(); render(); return; }
  if (f === 'scan-files') {
    const files = [...el.files]; if (!files.length) return; const sheet = view.sheet;
    const say = (x) => { const p = document.getElementById('scan-progress'); if (p) p.textContent = x; };
    say(t('Getting ready… The first time this loads about 7 MB.'));
    try {
      const M = await bodyImport(); const { rows, dated } = await M.readScans(files, E.localDay(), (n) => say(t('Reading… {n} %', { n: Math.round(n * 100) })));
      const note = [dated ? '' : t('No date found in the picture. Check the date.'), rows.every(M.addsUp) ? '' : t('Some numbers do not fit together. Compare them with your screenshot.')].filter(Boolean).join(' ');
      if (view.sheet === sheet) offerBody(rows, note); // closed while reading = cancelled
    } catch (_) { alert(t('The pictures could not be read. The first time needs internet.')); }
    finally { say(''); el.value = ''; }
    return;
  }
  if (f === 'act-files') { await acts.pickFiles(el); return; }
  if (f === 'health-file') {
    const file = el.files[0]; if (!file) return; const sheet = view.sheet;
    const say = (x) => { const p = document.getElementById('health-progress'); if (p) p.textContent = x; };
    try {
      const rows = await (await bodyImport()).readHealthFile(file, (n) => say(t('Reading… {n} %', { n: Math.round(n * 100) })));
      if (view.sheet === sheet) offerBody(rows); // closed while reading = cancelled
    } catch (_) { alert(t('This file could not be read. Pick the export.zip from the Health app.')); }
    finally { say(''); el.value = ''; }
    return;
  }
  if (f !== 'import') return;
  const file = el.files[0]; if (!file) return;
  try {
    const data = E.validateBackup(JSON.parse(await file.text()));
    confirmSheet(t('Import backup?'), t("This replaces the data on this phone with the backup from {d} ({n} sessions). If you're not sure, export a backup of the current data first.", { d: fmtDate(data.exportedAt), n: data.sessions.length }), t('Import'), async () => {
      try { await db.replaceAll(data); }
      catch (err) { alert(t('Could not import, your data was not changed: ') + err.message); return; }
      await load();
    });
  } catch (err) { alert(t('Could not import, your data was not changed: ') + err.message); }
  finally { el.value = ''; }
});

// ───────── boot ─────────
await load();
render();
acts.sync();
document.addEventListener('visibilitychange', () => { if (!document.hidden) acts.sync(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
setTimeout(savePreviews, 4000); // after the first screen is up
