// The Activities tab: runs, rides, walks (list, one activity with its route, adding). Numbers come from outdoor.js.
import * as O from './outdoor.js';
import * as S from './strava.js';
import { barChart, heightChart } from './chart.js';
import { t, locale } from './i18n.js';

const trackImport = () => import('./trackimport.js'); // loaded only when needed: it uses newer Safari features (16.4+)
const MAP_W = 340, MAP_H = 250;

/** app: what this tab needs from app.js. Returns the pages, the sheets and what the buttons do. */
export function activityTab({ state, view, esc, num, fmtDate, fmtTime, localDay, saveMeta, saveActs, saveStrava, busy, confirmSheet, toast, render }) {
  let seen = {}; // the joined list is worked out again only when one of its parts changed
  const list = () => { if (seen.a !== state.acts || seen.b !== state.stravaActs) seen = { a: state.acts, b: state.stravaActs, out: S.together(state.acts, state.stravaActs) }; return seen.out; };
  const find = (id) => list().find(a => a.id === id);
  const clock = (sec) => { sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = String(sec % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
  const hours = (sec) => { const m = Math.round(sec / 60); return m < 60 ? `${m} ${t('min')}` : `${Math.floor(m / 60)} ${t('h')}${m % 60 ? ` ${m % 60} ${t('min')}` : ''}`; };
  const km2 = (n) => n.toLocaleString(locale(), { maximumFractionDigits: n < 10 ? 2 : 1 });
  const name = (a) => (a.name ? esc(a.name) : t(O.TYPES[a.type]));
  const many = (n) => t(n === 1 ? '{n} activity' : '{n} activities', { n });
  /** Pace on foot, per 100 m in the water, speed for everything else. [value, unit, name] */
  function tempo(a, sp = O.speed(a)) {
    if (!sp) return null;
    if (['run', 'walk', 'hike'].includes(a.type)) return [clock(sp.pace), '/km', t('pace')];
    return a.type === 'swim' ? [clock(sp.pace / 10), '/100 m', t('pace')] : [num(sp.kmh), 'km/h', t('speed')];
  }
  const shape = (a) => { const v = a.route && O.routeView(a.route, 56, 56, 7); return v ? `<svg class="o-shape" viewBox="0 0 56 56" aria-hidden="true"><path d="${v.d}"/></svg>` : `<span class="o-shape none">${O.TYPE_ICON[a.type]}</span>`; };
  const row = (a) => { const s = tempo(a);
    return `<button class="h-row" data-action="act" data-v="${esc(a.id)}">${shape(a)}<span class="h-main"><b>${name(a)}</b><small>${O.TYPE_ICON[a.type]} ${fmtDate(a.date)}</small><span class="o-nums">${[a.km && `<b>${km2(a.km)} km</b>`, a.sec && clock(a.sec), s && `${s[0]} ${s[1]}`].filter(Boolean).join(' · ')}</span></span><span class="chev">›</span></button>`; };

  function page() {
    if (view.detail?.type === 'act' && find(view.detail.id)) return detail(find(view.detail.id));
    const all = list(); const head = `<header class="top o-top"><h1>${t('Activities')}</h1>${all.length ? `<button class="btn sm" data-action="act-add">+ ${t('Add')}</button>` : ''}</header>`;
    if (!all.length && !state.strava) return `${head}<section class="card o-empty"><svg viewBox="0 0 120 60" aria-hidden="true"><path d="M8 48C22 20 34 50 48 34S66 6 82 18 96 50 112 30"/><circle cx="8" cy="48" r="4"/><circle cx="112" cy="30" r="4"/></svg>
      <h3>${t('Your runs, rides and walks')}</h3><p>${t('Bring them in from Strava or your watch with their route, or write them down yourself. Everything stays on this phone.')}</p>
      <button class="btn big" data-action="act-add">+ ${t('Add an activity')}</button></section>`;
    if (!all.length) return `${head}${stravaLine()}<section class="card empty">${sync.on ? t('Getting your activities from Strava…') : t('No activities yet.')}</section>`;
    const kinds = Object.keys(O.TYPES).filter(k => all.some(a => a.type === k)); const cur = kinds.includes(view.actType) ? view.actType : 'all';
    const show = cur === 'all' ? all : all.filter(a => a.type === cur);
    const wk = O.weeks(show); const now = wk[wk.length - 1]; const before = wk[wk.length - 2]; const day = (d) => fmtDate(d, { day: 'numeric', month: 'short' });
    const byKm = wk.some(w => w.km > 0); const val = (w) => (byKm ? w.km : w.sec / 60); const txt = (w) => (byKm ? `${num(w.km)} km` : hours(w.sec));
    const stat = (v, label) => `<div><b>${v}</b><span>${label}</span></div>`;
    const months = new Map(); for (const a of show) { const d = new Date(a.date); const k = `${d.getFullYear()}-${d.getMonth()}`; if (!months.has(k)) months.set(k, []); months.get(k).push(a); }
    const open = view.actAll ? [...months] : [...months].slice(0, 3); const hidden = months.size - open.length;
    return `${head}${kinds.length > 1 ? `<div class="chips scroll">${['all', ...kinds].map(k => `<button class="pill ${k === cur ? 'on' : ''}" data-action="act-type" data-v="${k}">${k === 'all' ? t('All') : `${O.TYPE_ICON[k]} ${t(O.TYPES[k])}`}</button>`).join('')}</div>` : ''}
    ${stravaLine()}<section class="card"><h3>${t('This week')}</h3>
      <div class="b-stats p-3">${stat(`${num(now.km)} <small>km</small>`, t('distance'))}${stat(now.sec ? hours(now.sec) : '–', t('time'))}${stat(now.n, t('activities'))}</div>
      <p class="muted small center">${t('Last week: {x}', { x: before.n ? `${txt(before)} · ${many(before.n)}` : '–' })}</p>
      ${barChart(wk.map((w, i) => ({ value: val(w), tip: txt(w), name: `${day(w.from)} · ${many(w.n)}`, tick: i % 4 === 0 ? day(w.from) : '' })), { label: t('Last 12 weeks') })}</section>
    ${open.map(([, l]) => { const s = O.totals(l); return `<h2 class="h-head"><span>${fmtDate(l[0].date, { month: 'long', year: 'numeric' })}</span><small>${s.km ? `${num(s.km)} km` : hours(s.sec)} · ${many(s.n)}</small></h2><section class="card h-list">${l.map(row).join('')}</section>`; }).join('')}
    ${hidden ? `<button class="btn ghost h-del" data-action="act-all">${t('Show older ({n})', { n: [...months.values()].slice(3).flat().length })}</button>` : ''}`;
  }

  function map(a) {
    const v = O.routeView(a.route, MAP_W, MAP_H, 26); if (!v) return ''; const on = !!state.settings.mapTiles;
    return `<section class="card o-mapcard"><div class="o-map ${on ? 'on' : ''}"><svg viewBox="0 0 ${MAP_W} ${MAP_H}" role="img" aria-label="${t('Route')}">
        ${on ? v.tiles.map(x => `<image href="https://tile.openstreetmap.org/${x.z}/${x.x}/${x.y}.png" x="${x.left}" y="${x.top}" width="${v.size}" height="${v.size}"/>`).join('') : ''}
        <path class="halo" d="${v.d}"/><path class="way" d="${v.d}"/><circle class="end" cx="${v.end[0]}" cy="${v.end[1]}" r="6"/><circle class="start" cx="${v.start[0]}" cy="${v.start[1]}" r="6"/></svg>
        ${on ? '<a class="o-osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>' : ''}</div>
      <div class="o-key"><span><i class="start"></i>${t('nav:Start')}</span><span><i class="end"></i>${t('nav:Finish')}</span><button class="btn ghost sm" data-action="act-map">${on ? t('Hide the map') : t('Show the map')}</button></div>
      ${on ? '' : `<p class="muted small">${t('The map comes from OpenStreetMap over the internet. They then see which area you look at, nothing else from the app.')}</p>`}</section>`;
  }
  /** One bar per kilometre, or per 5 or 10 on long ones. Longer bar = faster. */
  function splits(a) {
    const l = a.splits; if (!l || l.length < 2) return ''; const step = l.length > 60 ? 10 : l.length > 25 ? 5 : 1; const parts = [];
    for (let i = 0; i + step <= l.length; i += step) parts.push({ to: i + step, pace: l.slice(i, i + step).reduce((n, x) => n + x, 0) / step });
    if (parts.length < 2) return ''; const best = Math.min(...parts.map(p => p.pace));
    return `<section class="card"><h3>${step === 1 ? t('Every kilometre') : t('Every {n} km', { n: step })}</h3>${parts.map(p => { const x = tempo(a, { pace: p.pace, kmh: 3600 / p.pace });
      return `<div class="o-split ${p.pace === best ? 'best' : ''}"><span>${p.to}</span><div><i style="width:${Math.max(8, best / p.pace * 100).toFixed(1)}%"></i></div><b>${x[0]}</b></div>`; }).join('')}
      <p class="muted small center">${t('In {u}, without the time you stood still. The fastest part is highlighted.', { u: ['run', 'walk', 'hike'].includes(a.type) ? t('min/km') : tempo(a, { pace: 1, kmh: 1 })[1] })}</p></section>`;
  }
  function detail(a) {
    const s = tempo(a); const k = O.kcalOf(a, state.settings.profile); const stat = (v, unit, label) => `<div><b>${v}${unit ? ` <small>${unit}</small>` : ''}</b><span>${label}</span></div>`;
    return `<header class="top"><button class="btn ghost sm" data-action="back">‹ ${t('nav:Back')}</button><h1 class="o-name">${name(a)}</h1>
      <div class="sub">${O.TYPE_ICON[a.type]} ${t(O.TYPES[a.type])} · ${fmtDate(a.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${fmtTime(new Date(a.date).getTime())}</div></header>
    ${a.route ? map(a) : ''}
    <section class="card"><div class="b-stats p-3 o-stats">${[a.km && stat(km2(a.km), 'km', t('distance')), a.sec && stat(clock(a.sec), '', t('time')), s && stat(s[0], s[1], s[2]), a.up != null && stat(num(a.up), 'm', t('climbed')), a.hr && stat(a.hr, '', a.hrMax ? t('heart rate (max {n})', { n: a.hrMax }) : t('heart rate')), k && stat((k.est ? '~' : '') + num(k.n), '', 'kcal')].filter(Boolean).join('')}</div></section>
    ${splits(a)}
    ${a.ele ? `<section class="card"><h3>${t('Height')} <small class="muted">m</small></h3>${heightChart(a.ele, { label: t('Height'), loc: locale(), tip: (x, m) => [`${num(m)} m`, `${km2(x)} km`] })}</section>` : ''}
    ${a.src === 'strava' ? `<p class="o-from"><a href="https://www.strava.com/activities/${a.id.slice(1)}" target="_blank" rel="noopener">View on Strava</a></p>` : `<div class="actions stack"><button class="btn ghost" data-action="act-edit" data-v="${esc(a.id)}">✎ ${a.src === 'hand' ? t('Edit') : t('Change name or type')}</button><button class="btn danger-ghost" data-action="act-del" data-v="${esc(a.id)}">${t('Delete this activity')}</button></div>`}`;
  }
  /** On Today: what you did outside the gym this week. Only once there is an activity. */
  function todayCard() {
    if (!list().length) return ''; const w = O.weeks(list(), 1)[0];
    return `<button class="card row link lib-link" data-action="tab" data-v="out">${'<span class="o-ic">🏃</span>'}<span class="ex-title"><b>${w.n ? `${w.km ? `${num(w.km)} km · ` : ''}${hours(w.sec)}` : t('Activities')}</b><small>${w.n ? `${t('Outside the gym this week')} · ${many(w.n)}` : t('Nothing outside the gym this week yet')}</small></span><span class="chev">›</span></button>`;
  }

  const ol = (l) => `<ol class="steps">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
  // ───────── Strava ─────────
  const sync = { on: false, err: '', tried: 0 };
  const api = S.client({ get: () => state.strava, set: (x) => saveStrava('strava', x) });
  const why = (e) => (e instanceof S.SignedOut ? 'out' : navigator.onLine === false ? 'offline' : /429/.test(e.message) ? 'limit' : 'fail');
  const WHY = { out: 'Strava is not connected any more. Connect again.', offline: 'No internet. Trying again later.', limit: 'Strava asks for a short break. Trying again later.', fail: 'Strava could not be reached. Trying again later.' };
  /** Gets the whole list again. By itself at most every 10 minutes, and not while you train. */
  async function sync_(asked) {
    const c = S.fresh(state.stravaActs); if (c !== state.stravaActs) { await saveStrava('stravaActs', c); if (!busy()) render(); } // also without a connection: nothing older than 7 days stays
    if (!state.strava || sync.on || (!asked && (busy() || Date.now() - Math.max(c.at, sync.tried) < 600000))) return;
    sync.on = true; sync.err = ''; sync.tried = Date.now(); if (asked) render(); const auth = state.strava.url;
    try { const got = await api.all(); if (state.strava?.url === auth) { const ids = new Set(got.map(a => a.id)); await saveStrava('stravaActs', { at: Date.now(), list: got, more: Object.fromEntries(Object.entries(state.stravaActs.more || {}).filter(([id]) => ids.has(id))) }); } }
    catch (e) { sync.err = why(e); }
    sync.on = false; if (!busy()) render();
  }
  async function connect(text) {
    const c = S.parseConnect(text); if (!c) { toast(t('That is not the text from the sign-in page. Copy it there again.')); return; }
    try { await api.connect(c); } catch (e) { toast(t('Connecting did not work. Sign in again and copy the new text: it only works once and for a few minutes.')); return; }
    view.sheet = null; view.tab = 'out'; view.detail = null; toast(t('Strava is connected.')); sync_(true);
  }
  const loading = new Set();
  async function more(id) {
    const a = find(id); if (a?.src !== 'strava' || state.stravaActs.more[id] || loading.has(id)) return; loading.add(id);
    try { const d = await api.one(id); const c = state.stravaActs; if (c.list.some(x => x.id === id)) await saveStrava('stravaActs', { ...c, more: { ...c.more, [id]: { ...d, at: Date.now() } } }); if (view.detail?.id === id) render(); }
    catch (_) { /* the totals are there already; the rest comes next time */ } finally { loading.delete(id); }
  }
  const stravaLine = () => (!state.strava ? '' : `<button class="o-sync ${sync.err ? 'bad' : ''}" data-action="${sync.err === 'out' ? 'act-add' : 'strava-sync'}"><span>Powered by Strava</span><small>${sync.on ? t('Syncing…') : sync.err ? t(WHY[sync.err]) : state.stravaActs.at ? t('Synced {d}', { d: `${fmtDate(new Date(state.stravaActs.at).toISOString(), { day: 'numeric', month: 'short' })}, ${fmtTime(state.stravaActs.at)}` }) : t('Not synced yet')}${sync.on ? '' : ' ↻'}</small></button>`);
  function stravaBox() {
    const on = state.strava; const steps = `<button class="btn" data-action="strava-paste">${t('Paste the connection')}</button><details><summary>${t('Type or paste it here instead')}</summary><textarea id="strava-text" rows="2" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><button class="btn ghost" data-action="strava-read">${t('Connect')}</button></details>`;
    if (on && sync.err !== 'out') return `<p class="muted small">${t('Connected. New activities come by themselves when you open the app. Strava allows this copy on the phone for 7 days; each sync starts it again.')}</p><div class="actions"><button class="btn" data-action="strava-sync">${sync.on ? t('Syncing…') : t('Sync now')}</button><button class="btn danger-ghost" data-action="strava-off">${t('Disconnect')}</button></div>`;
    return `<p class="muted small">${t('New activities come by themselves, with their route. Your own small server must be set up first.')}</p>${ol([on ? `<a href="${esc(on.url)}" target="_blank" rel="noopener">${t('Open your server page')}</a>` : t('Open the address of your server in Safari.'), t('Sign in to Strava there and tap Copy.'), t('Come back and paste it here, within a few minutes.')])}${steps}`;
  }

  const sheets = {
    'act-add': () => `<h2>${t('Add activities')}</h2><p class="muted small">${t('Files are read on this phone. Nothing is sent anywhere.')}</p>
      <section class="b-imp"><h3>Strava</h3>${stravaBox()}</section>
      <section class="b-imp"><h3>${t('From a file')}</h3><p class="muted small">${t('GPX, TCX or FIT from Strava, Garmin or another app, or the whole Strava download (.zip). You can choose several.')}</p>
        <label class="btn">${t('Choose files')}<input type="file" multiple data-field="act-files" hidden></label><p class="muted small" id="act-progress" role="status"></p>
        <details><summary>${t('One activity from Strava')}</summary>${ol([t('Open strava.com in Safari and sign in. It does not work in the Strava app.'), t('Open the activity → ⋯ → <b>Export GPX</b>.'), t('Choose that file here.')])}</details>
        <details><summary>${t('Everything from Strava at once')}</summary>${ol([t('strava.com → Settings → My Account → Download your account → Get Started.'), t('Tap only <b>Request download</b>. Deleting the account is on the same page; leave that alone.'), t('Strava sends an email with a link, often after a few hours. Save the .zip and choose it here. You don\'t need to unpack it.')])}
          <p class="muted small">${t('You can do this again later: what is already here is not added twice. Gym workouts in it are left out.')}</p></details></section>
      <section class="b-imp"><h3>${t('By hand')}</h3><button class="btn ghost" data-action="act-new">${t('Write one down')}</button></section>
      <button class="btn ghost" data-action="close-sheet">${t('Cancel')}</button>`,
    'act-form': (sh) => {
      const a = sh.id ? find(sh.id) : null; const file = a && a.src !== 'hand'; const d = new Date(a?.date || Date.now()); const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; const sec = a?.sec || 0;
      const n = (id, label, v, mode = 'numeric') => `<label>${label}<input type="text" inputmode="${mode}" class="num" id="${id}" value="${v}" autocomplete="off"></label>`;
      return `<h2>${a ? t('Edit activity') : t('New activity')}</h2><div class="prof o-form"><label>${t('Type')}<select id="act-t">${Object.entries(O.TYPES).map(([k, x]) => `<option value="${k}" ${k === (a?.type || view.actLast || 'run') ? 'selected' : ''}>${O.TYPE_ICON[k]} ${t(x)}</option>`).join('')}</select></label>
        ${file ? '' : n('act-km', t('Distance (km)'), a?.km ?? '', 'decimal')}${file ? '' : `<label>${t('Date')}<input type="date" class="txt" id="act-d" value="${localDay(d)}" max="${localDay()}"></label><label>${t('nav:Start')}<input type="time" class="txt" id="act-at" value="${hm}"></label>`}
        ${file ? '' : n('act-h', t('Hours'), sec ? Math.floor(sec / 3600) : '') + n('act-m', t('Minutes'), sec ? Math.round(sec % 3600 / 6) / 10 : '', 'decimal') + n('act-up', t('Climbed (m)'), a?.up ?? '')}</div>
        <label class="field">${t('Name (optional)')}<input type="text" class="txt" id="act-n" maxlength="80" value="${esc(a?.name || '')}"></label>
        <div class="actions stack"><button class="btn" data-action="act-save">${t('Save')}</button><button class="btn ghost" data-action="close-sheet">${t('Cancel')}</button></div>`;
    },
  };

  const val = (id) => document.getElementById(id)?.value.trim();
  const dec = (id) => { const s = (val(id) || '').replace(',', '.'); return s === '' ? 0 : +s; };
  const actions = {
    act: (v) => { view.scrolls = [window.scrollY]; view.detail = { type: 'act', id: v }; window.scrollTo(0, 0); more(v); },
    'strava-sync': () => { sync_(true); },
    'strava-paste': async () => {
      let text = ''; try { text = await navigator.clipboard.readText(); } catch (_) { toast(t('The phone did not allow it. Paste into the text box instead.')); return; }
      await connect(text);
    },
    'strava-read': async () => { await connect(val('strava-text')); },
    'strava-off': () => confirmSheet(t('Disconnect Strava?'), t('Activities that came by themselves disappear from this phone. Those from files or written by hand stay.'), t('Disconnect'), async () => {
      const gone = api.revoke().catch(() => {}); await Promise.race([gone, new Promise(r => setTimeout(r, 4000))]);
      await saveStrava('strava', null); await saveStrava('stravaActs', S.EMPTY()); sync.err = ''; view.detail = null; toast(t('Disconnected.'));
    }, true),
    'act-type': (v) => { view.actType = v; },
    'act-all': () => { view.actAll = true; },
    'act-add': () => { view.sheet = { type: 'act-add' }; },
    'act-new': () => { view.sheet = { type: 'act-form' }; },
    'act-edit': (v) => { view.sheet = { type: 'act-form', id: v }; },
    'act-map': async () => { state.settings.mapTiles = !state.settings.mapTiles; await saveMeta(); },
    'act-save': async () => {
      const old = view.sheet.id ? find(view.sheet.id) : null; let next;
      if (old && old.src !== 'hand') next = O.clean({ ...old, type: val('act-t'), name: val('act-n') });
      else {
        const nums = ['act-km', 'act-h', 'act-m', 'act-up'].map(dec); const [km, h, m, up] = nums; const date = new Date(`${val('act-d') || localDay()}T${val('act-at') || '12:00'}`);
        next = nums.some(n => !(n >= 0)) || date > Date.now() + 60000 ? null : O.clean({ id: old?.id, src: 'hand', date, type: val('act-t'), name: val('act-n'), km: km || undefined, sec: Math.round(h * 3600 + m * 60) || undefined, up: up || undefined });
        if (!next || km && !next.km || (h || m) && !next.sec) { toast(t('Fill in a distance or a time, and a day that is not in the future.')); return; }
      }
      view.actLast = next.type; view.sheet = null;
      await saveActs(O.cleanList([...state.acts.filter(a => a.id !== next.id), next])); toast(t('Saved.'));
    },
    'act-del': (v) => confirmSheet(t('Delete this activity?'), t('This removes it from this phone. It stays in Strava or wherever it came from.'), t('Delete'), async () => { view.detail = null; await saveActs(state.acts.filter(a => a.id !== v)); }, true),
  };

  async function pickFiles(el) {
    const files = [...el.files]; if (!files.length) return; const sheet = view.sheet; const say = (x) => { const p = document.getElementById('act-progress'); if (p) p.textContent = x; };
    say(t('Reading… {n} %', { n: 0 }));
    try {
      const res = await (await trackImport()).readFiles(files, (n) => say(t('Reading… {n} %', { n: Math.round(n * 100) })));
      if (view.sheet !== sheet) return; // closed while reading = cancelled
      const m = O.merge(state.acts, res.list); const bad = res.bad ? ' ' + t('{n} files could not be read.', { n: res.bad }) : '';
      if (!res.list.length) { alert(t('No activity found in it. Choose a GPX, TCX or FIT file, or the .zip from Strava.')); return; }
      if (!m.added) { view.sheet = null; render(); toast(t('Everything in it is already saved.') + bad); return; }
      const save = async () => { const r = O.merge(state.acts, res.list); await saveActs(r.list); };
      if (m.added === 1) { const old = new Set(state.acts.map(a => a.id)); await save(); view.sheet = null; view.tab = 'out'; view.scrolls = []; view.detail = { type: 'act', id: state.acts.find(a => !old.has(a.id)).id }; window.scrollTo(0, 0); render(); toast(t('Added.') + bad); return; }
      const fresh = m.list.filter(a => !state.acts.includes(a)); const day = (a) => fmtDate(a.date, { day: 'numeric', month: 'short', year: 'numeric' });
      const kinds = Object.keys(O.TYPES).map(k => [k, fresh.filter(a => a.type === k).length]).filter(([, n]) => n).map(([k, n]) => `${O.TYPE_ICON[k]} ${t(O.TYPES[k])}: ${n}`).join(' · ');
      confirmSheet(t('Add {n} activities?', { n: m.added }), `${day(fresh[fresh.length - 1])} – ${day(fresh[0])}. ${kinds}.${m.skipped ? ' ' + t('{n} are already here and stay as they are.', { n: m.skipped }) : ''}${bad}`, t('Add'), async () => { await save(); toast(t('Added.')); });
    } catch (_) { alert(t('The files could not be read. Nothing was changed.')); }
    finally { say(''); el.value = ''; }
  }
  return { page, sheets, actions, pickFiles, todayCard, sync: () => sync_(false) };
}
