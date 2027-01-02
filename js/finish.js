// The Finish screen: numbers of the workout you just saved (finishStats) and its pages, each drawn with its own shapes.
// Every page fits on one screen: nothing here scrolls down. Nothing here changes saved data.
import { EX } from './data/exercises.js';
import * as E from './engine.js';
import * as B from './body.js';
import * as P from './progress.js';
import { bodyMap } from './musclemap.js';
import { barChart } from './chart.js';
import { t, tDyn, locale } from './i18n.js';
import { PLANS } from './data/extras.js';
import { allTimed, movesDone, isSteady } from './extrasview.js';

// Things to compare the weight you moved today with (kg), and calories per piece of food.
const HEAVY = [['a golden retriever', 30, '🐕'], ['a washing machine', 70, '🧺'], ['a motorbike', 200, '🏍️'], ['a grand piano', 400, '🎹'], ['a small car', 1200, '🚗'], ['a hippo', 1500, '🦛'], ['an elephant', 5000, '🐘'], ['a city bus', 12000, '🚌']];
const FOODS = [['a banana', 105, '🍌'], ['a slice of pizza', 285, '🍕'], ['a doughnut', 250, '🍩'], ['a chocolate bar', 230, '🍫'], ['a glass of cola', 140, '🥤']];
// Everything you ever lifted, in tonnes: the next thing on the road (rounded real weights).
const ROAD = [[5, 'an elephant', '🐘'], [12, 'a city bus', '🚌'], [30, 'a humpback whale', '🐋'], [90, 'a locomotive', '🚂'], [150, 'a blue whale', '🐳'], [204, 'the Statue of Liberty', '🗽'], [420, 'the space station', '🛰️'], [2900, 'a moon rocket', '🚀'], [10100, 'the Eiffel Tower', '🗼']];
const GOALS = [10, 25, 50, 75, 100, 150, 200, 300, 500, 750, 1000];
const BLOCKS = [['main', 'Main'], ['core', 'Core'], ['finisher', 'Finisher']]; // extra (focus area) has the place and colour of core
const TIMED = [['cardio', 'Cardio'], ['stretch', 'Stretch'], ['mobility', 'Warm-up moves']]; // yoga, recovery and cardio plans
const blockOf = (it) => (TIMED.some(([b]) => b === it.block) ? it.block : it.block === 'extra' ? 'core' : it.block === 'finisher' || it.block === 'core' ? it.block : 'main');

/** All numbers of the Finish screen. Stretches never count. */
export function finishStats(sess, state, now = new Date()) {
  const timed = allTimed(sess); const items = timed ? sess.items : sess.items.filter(i => !E.isStretch(i)); const st = E.sessionStats(sess);
  let reps = 0, heavy = null;
  for (const it of items) for (const x of it.sets) {
    if (!x.done || it.unit !== 'reps') continue;
    reps += +x.r || 0; if (+x.w && (!heavy || +x.w > heavy.w)) heavy = { w: +x.w, ex: it.exId };
  }
  const parts = items.map(it => ({ block: blockOf(it), done: it.sets.filter(x => x.done).length, all: it.sets.length })).filter(p => p.all);
  if (isSteady(sess)) parts.unshift({ block: 'cardio', done: +!!sess.warmup.done, all: 1 }); // the machine itself
  const muscles = B.BODY_GROUPS.map(g => ({ name: g.name, n: B.muscleSets([sess], g.ids) })).filter(g => g.n).sort((a, b) => b.n - a.n);
  // the same workout, up to 7 times; sets instead of kg when there is no weight in it
  const same = E.done(state).filter(s => s.template === sess.template && s.date <= sess.date).slice(-7); const key = timed ? 'mins' : st.volume ? 'volume' : 'sets';
  const past = same.map(s => ({ date: s.date, value: timed ? E.sessionMinutes(s) || 0 : E.sessionStats(s)[key] })); const prev = past.length > 1 ? past[past.length - 2].value : 0;
  // each exercise with a weight against the workout before
  const changes = [...new Set(items.filter(i => i.block === 'main' || i.block === 'extra').map(i => i.exId))].map(id => {
    const { unit, list } = P.series(id, state); const at = list.findIndex(p => p.id === sess.id);
    return at > 0 && unit === 'kg' && list[at - 1].value > 0 ? { ex: id, pct: Math.round((list[at].value / list[at - 1].value - 1) * 100) } : null;
  }).filter(Boolean).sort((a, b) => b.pct - a.pct);
  const all = E.done(state); const n = all.filter(s => !E.isCoreOnly(s)).length;
  const { from } = B.weekRange(0, now); const trained = new Set(all.map(s => E.localDay(new Date(s.date))));
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i); const k = E.localDay(d); return { date: d, on: trained.has(k), today: k === E.localDay(now) }; });
  return { ...st, timed, moves: timed ? movesDone(sess) : 0, reps, heavy, parts, planned: timed ? parts.length : parts.reduce((a, p) => a + p.all, 0), muscles, key, past, pct: prev && past[past.length - 1].value ? Math.round((past[past.length - 1].value / prev - 1) * 100) : null, changes,
    mins: E.sessionMinutes(sess), kcal: E.sessionCalories(sess, state.settings.profile),
    life: all.reduce((v, s) => v + E.sessionStats(s).volume, 0), lifeMin: all.reduce((v, s) => v + (E.sessionMinutes(s) || 0), 0),
    n, goal: GOALS.find(m => m > n) || null, week: E.weekGoal(state, now), days };
}

const num = (v, d = 0) => v.toLocaleString(locale(), { maximumFractionDigits: d });
const pct = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`;
/** Part of a circle as a stroke: from and to are 0…1, clockwise from the top. */
const arc = (r, from, to, cls, w) => `<circle r="${r}" pathLength="100" class="${cls}" stroke-width="${w}" stroke-dasharray="${Math.max(0, (to - from) * 100).toFixed(2)} 200" transform="rotate(${(from * 360 - 90).toFixed(2)})"/>`;
const FLAME = 'M50 2C58 26 90 40 90 74C90 100 72 118 50 118C28 118 10 100 10 74C10 56 20 46 28 34C32 46 38 48 42 46C38 30 42 14 50 2Z';
const STAR = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 2 * Math.PI, r = 47 + 4 * Math.cos(a * 12); return `${(50 + r * Math.sin(a)).toFixed(1)},${(66 + r * Math.cos(a)).toFixed(1)}`; }).join(' ');
/** A number inside a shape. The text gets smaller when the number is long. */
const shape = (cls, body, big, label, y = 80) => `<svg class="fin-shape ${cls}" viewBox="-4 0 108 122" role="img" aria-label="${big} ${label}"><g class="pop">${body}<text x="50" y="${y}" style="font-size:${big.length > 5 ? 19 : big.length > 4 ? 22 : 27}px">${big}</text><text x="50" y="${y + 15}" class="l">${label}</text></g></svg>`;

/** One emoji per whole piece and a cut one for the rest: 2.5 → two and a half. */
function pieces(emoji, n) {
  const whole = Math.min(6, Math.floor(n)); const rest = n < 6 ? n - whole : 0;
  return `<div class="fin-pieces" aria-hidden="true" style="--n:${whole + (rest >= 0.1 ? 1 : 0)}">${`<i><span>${emoji}</span></i>`.repeat(whole)}${rest >= 0.1 ? `<i><span class="ghost">${emoji}</span><span style="clip-path:inset(0 ${Math.round((1 - rest) * 100)}% 0 0)">${emoji}</span></i>` : ''}</div>`;
}

/** The pages: [{ id, icon, title, html }]. h: helpers of the app { exName, tplName, fmtTime, esc }. Pages without data are left out. */
export function finishPages(sess, events, state, h) {
  const x = finishStats(sess, state); const recs = events.filter(e => e.type === 'pr'); const { esc } = h;
  const pages = [];

  // ── Today: a ring with one piece per exercise, the time in the middle, and three shapes
  const step = 1 / Math.max(1, x.parts.length); const gap = x.parts.length > 1 ? 0.008 : 0;
  const ring = x.parts.map((p, i) => { const a = i * step + gap, b = (i + 1) * step - gap; return arc(84, a, b, `k-${p.block} off`, 22) + (p.done ? arc(84, a, a + (b - a) * p.done / p.all, `k-${p.block}`, 22) : ''); }).join('');
  const mins = `${x.mins ?? '–'}`;
  pages.push({ id: 'today', icon: '⏱', title: t('Today'), html: `
    <div class="fin-big"><svg class="fin-ring" viewBox="-100 -100 200 200" role="img" aria-label="${mins} ${t('minutes')}, ${x.timed ? x.moves : x.sets}/${x.planned} ${x.timed ? t('moves') : t('sets')}"><g class="turn">${ring}</g>
      <text y="6" class="n">${mins}</text><text y="28" class="l">${t('minutes')}</text>${sess.endedAt && sess.startedAt ? `<text y="46" class="s">${h.fmtTime(sess.startedAt)} – ${h.fmtTime(sess.endedAt)}</text>` : ''}</svg></div>
    <div class="fin-key">${(x.timed ? TIMED : BLOCKS).map(([k, name]) => { const l = x.parts.filter(p => p.block === k); return l.length ? `<span><i class="k-${k}"></i>${k === 'core' && sess.items.some(i => i.block === 'extra') && !sess.items.some(i => i.block === 'core') ? t('Focus') : t(name)} <b>${x.timed ? `${l.filter(p => p.done).length}/${l.length}</b> ${t('moves')}` : `${l.reduce((a, p) => a + p.done, 0)}/${l.reduce((a, p) => a + p.all, 0)}</b> ${t('sets')}`}</span>` : ''; }).join('')}</div>
    <div class="fin-shapes">
      ${x.volume ? shape('kb', '<path d="M31 42C22 6 78 6 69 42" class="handle"/><circle cx="50" cy="76" r="42"/>', num(x.volume), 'kg', 82) : ''}
      ${x.kcal ? shape('fl', `<path d="${FLAME}"/>`, `~${num(x.kcal)}`, 'kcal', 86) : ''}
      ${x.reps ? shape('st', `<polygon points="${STAR}"/>`, num(x.reps), t('reps'), 72) : shape('st', `<polygon points="${STAR}"/>`, num(x.timed ? x.moves : x.sets), x.timed ? t('moves') : t('sets'), 72)}
    </div>` });

  // ── Muscles: the body, coloured by today's sets, and the muscles that did most
  if (x.muscles.length) {
    const lvl = (n) => (n <= 0 ? 'h0' : n < 3 ? 'h1' : n < 6 ? 'h2' : 'h3'); const max = x.muscles[0].n;
    pages.push({ id: 'muscles', icon: '💪', title: t('Muscles'), html: `
      <h3>${t('Worked most: {m}', { m: t(x.muscles[0].name) })}</h3>
      <div class="fin-map b-map">${bodyMap(m => lvl(B.muscleSets([sess], m)), [t('Muscles worked'), t('FRONT'), t('BACK')])}</div>
      <div class="fin-bars">${x.muscles.slice(0, 5).map((g, i) => `<div><span>${t(g.name)}</span><i class="grow-x ${lvl(g.n)}" style="width:${(g.n / max * 50).toFixed(1)}%;--d:${i}"></i><b>${num(g.n, 1)}</b></div>`).join('')}
        <p>${t('Sets today. A helping muscle counts half.')}</p></div>` });
  }

  else if (x.timed && PLANS[sess.template]?.cat === 'stretch' && x.moves) { // yoga and recovery: what you stretched
    const ids = sess.items.filter(i => i.sets.some(s => s.done)).flatMap(i => EX[i.exId].pm);
    pages.push({ id: 'muscles', icon: '🧘', title: t('Muscles'), html: `<h3>${t('You stretched these')}</h3><div class="fin-map b-map">${bodyMap(m => (m.some(k => ids.includes(k)) ? 'h2' : 'h0'), [t('Muscles stretched'), t('FRONT'), t('BACK')])}</div>` });
  }

  // ── Progress: this workout against the times before, every lift against last time, the heaviest lift on a bar
  const medals = [...recs.map(e => ['🏆', tDyn(e.text)]), ...events.filter(e => e.type !== 'pr').map(e => [e.type === 'level' ? '⬆️' : '🏅', tDyn(e.text)])];
  const unit = x.key === 'volume' ? 'kg' : x.key === 'mins' ? t('min') : t('sets'); const day = (d) => new Date(d).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
  const bars = x.past.map(p => ({ value: p.value, tip: `${num(p.value)} ${unit}`, name: day(p.date), tick: day(p.date) }));
  // the four biggest moves up and down, best first; the middle line is "same as last time"
  const show = x.changes.length > 4 ? [...x.changes].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, 4).sort((a, b) => b.pct - a.pct) : x.changes; const far = Math.max(5, ...show.map(c => Math.abs(c.pct)));
  const plates = x.heavy ? Math.min(4, Math.max(1, Math.ceil(x.heavy.w / 20))) : 0;
  const side = (s) => Array.from({ length: plates }, (_, i) => { const H = 62 - i * 9; return `<rect x="${s * (74 + i * 13) - 5}" y="${36 - H / 2}" width="10" height="${H}" rx="3.5" class="p${i % 2}"/>`; }).join('');
  pages.push({ id: 'progress', icon: '📈', title: t('Progress'), html: `
    ${medals.length ? `<div class="fin-medals">${medals.slice(0, 1).map(([ic, x2]) => `<span>${ic} ${esc(x2)}</span>`).join('')}${medals.length > 1 ? `<span class="n">+${medals.length - 1}</span>` : ''}</div>` : ''}
    ${bars.length > 1 ? `<div class="fin-vs">${x.pct != null ? `<b>${pct(x.pct)}</b>` : ''}<span>${x.key === 'volume' ? t('kg lifted, against the last time') : x.key === 'mins' ? t('minutes, against the last time') : t('sets, against the last time')}</span></div>
      <div class="fin-chart">${barChart(bars, { label: x.key === 'volume' ? t('kg lifted in total') : x.key === 'mins' ? t('minutes') : t('sets'), height: 150 })}</div>`
    : `<div class="fin-first"><span>🌱</span><b>${t('First time with this workout')}</b><p>${t('Next time you will see here how much you moved up.')}</p></div>`}
    ${show.length ? `<div class="fin-lifts"><h3>${t('Strength against last time')}</h3>${show.map((c, i) => `<div><span>${esc(h.exName(c.ex))}</span><em><i class="${c.pct < 0 ? 'down' : 'up'}" style="width:${(Math.abs(c.pct) / far * 46).toFixed(1)}%;--d:${i}"></i></em><b>${c.pct ? pct(c.pct) : '='}</b></div>`).join('')}</div>` : ''}
    ${x.heavy ? `<div class="fin-bell"><svg viewBox="-140 0 280 72" aria-hidden="true"><rect x="-136" y="33" width="272" height="6" rx="3" class="bar"/>${side(-1)}${side(1)}<rect x="-58" y="14" width="116" height="44" rx="22" class="mid"/><text y="44">${num(x.heavy.w, 2)} kg</text></svg><span>${t('heaviest lift')} · ${esc(h.exName(x.heavy.ex))}</span></div>` : ''}` });

  // ── Fun facts: things you could have lifted or eaten, and the road of everything you ever lifted
  const obj = HEAVY.filter(([, kg]) => kg <= x.volume).pop(); const food = x.kcal ? FOODS[(x.n + (x.kcal | 0)) % FOODS.length] : null;
  const tons = x.life / 1000; const next = ROAD.find(([w]) => w > tons); const was = ROAD.filter(([w]) => w <= tons).pop(); const at = next ? Math.min(1, tons / next[0]) : 1;
  const times = (v) => `≈ ${num(Math.max(0.1, v), 1)}×`;
  if (obj || food || x.life) pages.push({ id: 'fun', icon: '🐘', title: t('Fun'), html: `
    ${obj ? `<div class="fin-fact"><div class="bub b1">${pieces(obj[2], x.volume / obj[1])}</div><p><b>${times(x.volume / obj[1])}</b> ${t(obj[0])}<small>${t('That is how much you lifted today.')}</small></p></div>` : ''}
    ${food ? `<div class="fin-fact rev"><div class="bub b2">${pieces(food[2], x.kcal / food[1])}</div><p><b>${times(x.kcal / food[1])}</b> ${t(food[0])}<small>${t('worth of calories burned')}</small></p></div>` : ''}
    ${x.life ? `<div class="fin-road"><p><b>${num(tons, tons < 100 ? 1 : 0)} t</b> ${t('lifted since you started')}</p>
      <div class="road"><i class="grow-x" style="width:${(at * 100).toFixed(1)}%"></i><span class="me" style="left:${(at * 100).toFixed(1)}%">🏋️</span><span class="end">${(next || was)[2]}</span></div>
      <small>${next ? t('Next: {x}, {n} t', { x: t(next[1]), n: num(next[0]) }) : t('You passed {x}!', { x: t(was[1]) })}${x.lifeMin >= 60 ? ` · ${t('{h} hours of training in total', { h: num(x.lifeMin / 60, 1) })}` : ''}</small></div>` : ''}` });

  // ── Streak: the flame, the days of this week, the way to the next round number
  const { week } = x; const g = x.goal ? x.n / x.goal : 1;
  pages.push({ id: 'streak', icon: '🔥', title: t('Streak'), html: `
    <div class="fin-flame ${week.streak ? '' : 'zero'}"><svg viewBox="0 0 100 122" role="img" aria-label="${week.streak} ${t(week.streak === 1 ? 'week in a row' : 'weeks in a row')}"><g class="flick"><path d="${FLAME}"/><path d="M50 52C54 66 72 74 72 92C72 108 62 116 50 116C38 116 28 108 28 92C28 78 44 72 50 52Z" class="in"/></g><text x="50" y="102">${week.streak}</text></svg>
      <p><b>${t(week.streak === 1 ? 'week in a row' : 'weeks in a row')}</b><small>${t('A week counts when you reach your {n} workouts.', { n: week.goal })}</small></p></div>
    <div class="fin-week"><div>${x.days.map(d => `<span class="${d.on ? 'on' : ''} ${d.today ? 'now' : ''}"><i>${d.on ? '✓' : ''}</i>${d.date.toLocaleDateString(locale(), { weekday: 'short' })}</span>`).join('')}</div>
      <p><b>${week.done}/${week.goal}</b> · ${week.done >= week.goal ? t('Week goal reached! 🎉') : t('{n} more for this week', { n: week.goal - week.done })}</p></div>
    ${x.n ? `<div class="fin-gauge"><svg viewBox="-100 -92 200 104" role="img" aria-label="${x.n}. ${t('workout')}"><path d="M-80 0A80 80 0 0 1 80 0" pathLength="100" class="off"/><path d="M-80 0A80 80 0 0 1 80 0" pathLength="100" stroke-dasharray="${(g * 100).toFixed(1)} 200" class="fill"/><text y="-18" class="n">${x.n}.</text><text y="2" class="l">${t('workout')}</text></svg>
      ${x.goal ? `<p>${t('{n} more to your {m}th workout', { n: x.goal - x.n, m: x.goal })}</p>` : ''}</div>` : ''}
    <div class="fin-next"><span>${t('Next up:')}</span> <b>${esc(h.tplName(E.nextTemplate(state)))}</b> ›</div>` });
  return pages;
}
