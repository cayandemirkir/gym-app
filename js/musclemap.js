// Anatomical front/back muscle map. Primary = glowing accent gradient, secondary = soft accent.
import { ANATOMY } from './data/anatomy.js';
import { t } from './i18n.js';

export const MUSCLE_NAMES = {
  chest: 'Chest', front_delt: 'Front shoulders', side_delt: 'Side shoulders', rear_delt: 'Rear shoulders',
  biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Obliques',
  lats: 'Lats', traps: 'Traps', upper_back: 'Upper back', lower_back: 'Lower back', glutes: 'Glutes',
  quads: 'Quads', hamstrings: 'Hamstrings', adductors: 'Inner thighs', abductors: 'Outer hips', calves: 'Calves',
};

let n = 0;
function figure(regions, dx, p, s, label, uid) {
  const polys = regions.map(r => {
    const cls = r.m.some(m => p.includes(m)) ? 'p' : r.m.some(m => s.includes(m)) ? 's' : r.m.length ? 'm' : 'b';
    const title = r.m.length ? `<title>${[...new Set(r.m.map(m => MUSCLE_NAMES[m]))].join(' / ')}</title>` : '';
    const fill = cls === 'p' ? `fill="url(#gp${uid})" filter="url(#glow${uid})"` : '';
    return r.p.map(pts => `<polygon class="${cls}" ${fill} points="${pts}">${title}</polygon>`).join('');
  }).join('');
  return `<g transform="translate(${dx},0)">${polys}<text x="500" y="2330" text-anchor="middle" class="mm-label">${label}</text></g>`;
}

export function muscleMap(primary = [], secondary = []) {
  const uid = ++n;
  return `<div class="mm-wrap"><div class="mm-heads"><span>${t('mm:Front')}</span><span>${t('mm:Back')}</span></div><svg class="musclemap" viewBox="-40 -30 2180 2420" role="img" aria-label="Muscles worked">
    <defs>
      <linearGradient id="gp${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--hl1)"/><stop offset="1" style="stop-color:var(--hl2)"/></linearGradient>
      <filter id="glow${uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    ${figure(ANATOMY.front, 0, primary, secondary, 'FRONT', uid)}${figure(ANATOMY.back, 1100, primary, secondary, 'BACK', uid)}
  </svg></div>`;
}

/** Whole-body map where each region gets the CSS class cls(muscle ids) gives it (the Body screen). */
export function bodyMap(cls, label) {
  const fig = (regions, dx, name) => `<g transform="translate(${dx},0)">${regions.map(r => r.p.map(pts => `<polygon class="${r.m.length ? cls(r.m) : 'b'}" points="${pts}"/>`).join('')).join('')}<text x="500" y="2330" text-anchor="middle" class="mm-label">${name}</text></g>`;
  return `<svg class="musclemap" viewBox="-40 -30 2180 2420" role="img" aria-label="${label[0]}">${fig(ANATOMY.front, 0, label[1])}${fig(ANATOMY.back, 1100, label[2])}</svg>`;
}

export function muscleLegend(primary = [], secondary = []) {
  const chip = (m, c) => `<span class="chip ${c}">${t(MUSCLE_NAMES[m] || m)}</span>`;
  return `<div class="legend">
    ${primary.length ? `<div class="lg-row"><span class="lg-key p"></span><span class="lg-t">${t('mm:Main')}</span>${primary.map(m => chip(m, 'p')).join('')}</div>` : ''}
    ${secondary.length ? `<div class="lg-row"><span class="lg-key s"></span><span class="lg-t">${t('mm:Helping')}</span>${secondary.map(m => chip(m, 's')).join('')}</div>` : ''}
  </div>`;
}
