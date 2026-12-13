// Stylised front/back anatomy map. Primary muscles = strong colour, secondary = soft colour.
// Left-side shapes are drawn once and mirrored for the right side.

export const MUSCLE_NAMES = {
  chest: 'Chest', front_delt: 'Front shoulders', side_delt: 'Side shoulders', rear_delt: 'Rear shoulders',
  biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Obliques',
  lats: 'Lats', traps: 'Traps', upper_back: 'Upper back', lower_back: 'Lower back', glutes: 'Glutes',
  quads: 'Quads', hamstrings: 'Hamstrings', adductors: 'Inner thighs', abductors: 'Outer hips', calves: 'Calves',
};

// body silhouette (left half + centre), coordinates for a figure centred at x=100
const bodyLeft = `
  <ellipse cx="62" cy="100" rx="11" ry="29"/><ellipse cx="54" cy="150" rx="8.5" ry="26"/><circle cx="50" cy="183" r="7"/>
  <ellipse cx="86" cy="236" rx="15.5" ry="43"/><ellipse cx="86" cy="318" rx="10.5" ry="38"/><ellipse cx="86" cy="362" rx="11" ry="5"/>`;
const bodyCentre = `
  <circle cx="100" cy="30" r="17"/><rect x="93" y="44" width="14" height="14" rx="3"/>
  <path d="M73,60 Q100,53 127,60 L133,96 Q128,132 124,170 L76,170 Q72,132 67,96 Z"/>
  <path d="M76,166 L124,166 L129,198 L100,206 L71,198 Z"/>`;

const front = {
  left: {
    traps: '<path d="M93,55 L79,62 L93,64 Z"/>',
    front_delt: '<ellipse cx="75" cy="70" rx="9" ry="10.5"/>',
    side_delt: '<ellipse cx="64.5" cy="75" rx="6" ry="10.5"/>',
    chest: '<path d="M99,64 L81,66 Q71,80 78,95 Q90,101 99,97 Z"/>',
    biceps: '<ellipse cx="62" cy="105" rx="7.5" ry="17"/>',
    forearms: '<ellipse cx="54" cy="148" rx="6" ry="20"/>',
    obliques: '<path d="M87,103 L78,101 Q73,133 80,165 L87,165 Z"/>',
    quads: '<ellipse cx="85" cy="236" rx="11.5" ry="36"/>',
    adductors: '<ellipse cx="96" cy="216" rx="4" ry="18"/>',
    abductors: '<ellipse cx="73.5" cy="204" rx="4" ry="12"/>',
    calves: '<ellipse cx="81" cy="312" rx="4.5" ry="20"/>',
  },
  centre: { abs: '<rect x="89" y="101" width="22" height="64" rx="7"/>' },
};
const back = {
  left: {
    rear_delt: '<ellipse cx="75" cy="71" rx="9.5" ry="10"/>',
    side_delt: '<ellipse cx="64.5" cy="76" rx="6" ry="10"/>',
    upper_back: '<path d="M96,70 L81,74 L83,100 L96,104 Z"/>',
    lats: '<path d="M81,100 L72,92 Q69,122 84,150 L96,142 L96,108 Z"/>',
    triceps: '<ellipse cx="62" cy="104" rx="7.5" ry="17"/>',
    forearms: '<ellipse cx="54" cy="148" rx="6" ry="20"/>',
    abductors: '<ellipse cx="75" cy="178" rx="5.5" ry="8"/>',
    glutes: '<ellipse cx="88" cy="190" rx="13.5" ry="14"/>',
    hamstrings: '<ellipse cx="86" cy="244" rx="11.5" ry="32"/>',
    calves: '<ellipse cx="86" cy="310" rx="9" ry="22"/>',
  },
  centre: {
    traps: '<path d="M100,48 L80,63 L100,100 L120,63 Z"/>',
    lower_back: '<rect x="91" y="140" width="18" height="30" rx="5"/>',
  },
};

function cls(m, p, s) { return p.includes(m) ? 'm p' : s.includes(m) ? 'm s' : 'm'; }

function figure(def, dx, p, s, label) {
  const left = Object.entries(def.left).map(([m, sh]) => `<g class="${cls(m, p, s)}"><title>${MUSCLE_NAMES[m]}</title>${sh}</g>`).join('');
  const centre = Object.entries(def.centre).map(([m, sh]) => `<g class="${cls(m, p, s)}"><title>${MUSCLE_NAMES[m]}</title>${sh}</g>`).join('');
  return `<g transform="translate(${dx},0)">
      <g class="body">${bodyCentre}${bodyLeft}<g transform="translate(200,0) scale(-1,1)">${bodyLeft}</g></g>
      ${left}<g transform="translate(200,0) scale(-1,1)">${left}</g>${centre}
      <text x="100" y="392" text-anchor="middle" class="mm-label">${label}</text>
    </g>`;
}

export function muscleMap(primary = [], secondary = []) {
  return `<svg class="musclemap" viewBox="0 0 400 400" role="img" aria-label="Muscles worked">
    ${figure(front, 0, primary, secondary, 'Front')}${figure(back, 200, primary, secondary, 'Back')}
  </svg>`;
}

export function muscleLegend(primary = [], secondary = []) {
  const chip = (m, c) => `<span class="chip ${c}">${MUSCLE_NAMES[m] || m}</span>`;
  return `<div class="legend">${primary.map(m => chip(m, 'p')).join('')}${secondary.map(m => chip(m, 's')).join('')}</div>`;
}
