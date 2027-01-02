// Extra plans on the screen: the cards on Today, the sheet to choose and look at a plan, and the guided flow
// (timed moves that follow each other by themselves). The plans come from extras.js.
import { PLANS, CATS, PLACES } from './data/extras.js';
import * as X from './extras.js';
import * as E from './engine.js';
import { t } from './i18n.js';

const CARD_CATS = Object.entries(CATS);

/** app: what this needs from app.js. */
export function extrasTab({ state, view, still, exName, targetText, blockName, saveMeta, begin }) {
  const minsOf = (cat) => { const m = state.settings.extraMin?.[cat]; return CATS[cat].mins.includes(m) ? m : CATS[cat].mins[1]; };
  const mins = (m) => `${m} ${t('min')}`;
  const build = (id) => X.buildExtra(id, { place: X.placeOf(state), mins: minsOf(PLANS[id].cat) }, state);

  /** Four cards below the normal workouts. */
  const todayCards = () => `<h3 class="sec-h">${t('Something different today?')}</h3>
    <div class="x-cats">${CARD_CATS.map(([k, c]) => `<button class="x-cat" data-action="x-open" data-v="${k}">${still(c.pic, 'mini')}<span><b>${t(c.name)}</b><small>${t(c.sub)}</small></span></button>`).join('')}</div>`;

  const seg = (act, list, on) => `<div class="seg sm">${list.map(([v, l]) => `<button class="${v === on ? 'on' : ''}" data-action="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
  function controls(cat) {
    const place = X.placeOf(state);
    return `${cat === 'stretch' ? '' : `<div class="x-place">${seg('x-place', PLACES.map(([k, ic, n]) => [k, `<i>${ic}</i>${t(n)}`]), place)}</div>`}
      <div class="x-min">${seg('x-min', CATS[cat].mins.map(m => [m, mins(m)]), minsOf(cat))}</div>`;
  }
  /** The plans of one kind, or the moves of the plan you tapped. */
  function sheet(sh) {
    const cat = sh.cat; const list = X.plansFor(cat, X.placeOf(state), state);
    const id = sh.id || (list.length === 1 ? list[0].id : null); if (id) return preview(cat, id, list.length > 1);
    const row = ({ id: k, plan, ready }) => { const s = ready ? build(k) : null; const pic = plan.pic || (s ? (s.items.find(i => i.block !== 'mobility') || s.items[0])?.exId : plan.gym?.first?.[0]);
      const sub = !ready ? t('Needs at least dumbbells') : plan.steady ? t(plan.sub) : plan.sub ? t(plan.sub) : s.items.filter(i => !E.isStretch(i)).slice(0, 3).map(i => exName(i.exId).split(' (')[0]).join(', ');
      return `<button class="card row link x-plan t${plan.kind}" data-action="x-plan" data-v="${k}" ${ready ? '' : 'disabled'}>${still(plan.steady ? s.warmup.exId : pic || 'plank')}<span class="ex-title"><b class="ex-name">${t(plan.name)}</b><span class="ex-sub">${sub}</span></span>${ready ? '<span class="chev">›</span>' : ''}</button>`; };
    return `<h2>${t(CATS[cat].name)}</h2>${controls(cat)}${list.map(row).join('')}`;
  }
  function preview(cat, id, back) {
    const plan = PLANS[id]; const s = build(id); const place = X.placeOf(state);
    const head = `<div class="x-head">${back ? `<button class="btn ghost sm" data-action="x-open" data-v="${cat}">‹ ${t('nav:Back')}</button>` : ''}<h2>${t(plan.name)}</h2></div>${controls(cat)}`;
    if (!s.items.length && !plan.steady || plan.places && !plan.places.includes(place)) return `${head}<p class="muted center">${t('There is no good version of this plan here. Choose another place or plan.')}</p>`;
    const li = (exId, sub, block) => `<li data-action="info" data-v="${exId}" role="button" tabindex="0">${still(exId, 'mini')}<div class="ex-title"><div class="ex-name">${exName(exId)}</div><div class="ex-sub">${block ? `<span class="blk stretch">${block}</span> ` : ''}${sub}</div></div><span class="chev">›</span></li>`;
    const note = plan[place]?.note || (s.circuit ? (plan.places ? t('{w} s fast, {e} s easy, {n} times.', { w: plan.work, e: plan.easy, n: s.items[0].sets.length }) : t('One set of each move, then the next round.')) : s.flow ? t('The poses follow each other by themselves. Just look and listen.') : plan.steady ? t('Warm up slowly for 2 minutes, then a pace at which you can still talk.') : '');
    return `${head}${note ? `<p class="muted small x-note">${t(note)}</p>` : ''}
      <ul class="plan">${s.noWarm ? '' : li(s.warmup.exId, mins(s.warmup.plan), plan.steady ? '' : t('Warm-up'))}
        ${s.items.map(it => li(it.exId, targetText(it) + (+it.target.w ? ` · ${it.target.w} kg` : ''), plan.cat === 'stretch' || !E.isStretch(it) || it.block === 'cardio' ? '' : blockName(it.block))).join('')}</ul>
      <div class="x-go"><button class="btn big" data-action="x-start" data-v="${id}">▶ ${t('Start')}</button></div>`;
  }
  const actions = {
    'x-open': (v) => { view.sheet = { type: 'extras', cat: v }; },
    'x-plan': (v) => { view.sheet = { type: 'extras', cat: PLANS[v].cat, id: v }; },
    'x-place': async (v) => { state.settings.place = v; await saveMeta(); },
    'x-min': async (v) => { state.settings.extraMin = { ...state.settings.extraMin, [view.sheet.cat]: +v }; await saveMeta(); },
    'x-start': async (v) => { const s = build(v); view.sheet = null; await begin(s); },
  };
  return { todayCards, sheets: { extras: sheet }, actions };
}

/** Only timed moves (yoga, recovery, cardio): then moves are counted, not sets. */
export const allTimed = (s) => s.items.length > 0 && s.items.every(E.isStretch);
export const movesDone = (s) => s.items.filter(i => i.sets.some(x => x.done)).length + +(isSteady(s) && !!s.warmup.done); // steady cardio: the machine is a move too
/** "3/12" for the top of a timed workout: rounds in a circuit, moves otherwise. */
export function timedCount(s) {
  const c = s.circuit ? s.items.filter(i => i.block === 'cardio') : [];
  if (c.length) return t('round {a}/{b}', { b: Math.max(...c.map(i => i.sets.length)), a: Math.min(Math.max(...c.map(i => i.sets.length)), Math.min(...c.map(i => i.sets.filter(x => x.done).length)) + 1) });
  return t('{a}/{b} moves', { a: s.items.filter(i => i.sets.every(x => x.done)).length + +(isSteady(s) && !!s.warmup.done), b: s.items.length + +isSteady(s) });
}
/** Name of an extra plan's colour in the calendar. */
export const kindName = (id) => t({ S: 'Stretch', K: 'Cardio', X: 'Extra workout' }[PLANS[id].kind]);
export const isSteady = (s) => !!PLANS[s.template]?.steady;
export const planName = (id) => PLANS[id]?.name;
export const planKind = (id) => PLANS[id]?.kind;
