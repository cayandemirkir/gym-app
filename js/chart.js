// Small SVG charts. Touch or drag a chart to read a value (see readChart at the bottom).
const W = 340;
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f1 = (n) => n.toFixed(1);
/** Round steps for the scale: at most 5 lines between lo and hi. */
function ticks(lo, hi) {
  const raw = (hi - lo) / 4; const p = 10 ** Math.floor(Math.log10(raw)); const step = [1, 2, 2.5, 5, 10].find(m => m * p >= raw) * p;
  const out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.round(v * 100) / 100 || 0);
  return out;
}
const svg = (H, label, marks, body) => `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" data-marks="${esc(JSON.stringify(marks))}">${body}<g class="tip"></g></svg>`;

/**
 * Line chart. points: [{ date, value, tip?, best? }] oldest → newest. The distance between points is the real time between them.
 * tip = text shown when you touch the point; best = marked with a ring.
 */
export function lineChart(points, { unit = 'kg', height = 150, loc = 'en-GB', label = '' } = {}) {
  if (points.length === 0) return '';
  const H = height, pr = 12, pt = 12, pb = 22;
  const num = (v) => v.toLocaleString(loc, { maximumFractionDigits: 1 });
  const vals = points.map(p => p.value); let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1e-9) { const d = Math.max(1, Math.abs(hi) * 0.05); lo -= d; hi += d; }
  const pad = (hi - lo) * 0.12; const grid = ticks(lo - pad, hi + pad); lo -= pad; hi += pad;
  const pl = 10 + Math.max(...grid.map(v => num(v).length)) * 6;
  const time = points.map(p => new Date(p.date).getTime()); const t0 = time[0], t1 = time[time.length - 1];
  const x = (i) => (t1 > t0 ? pl + (time[i] - t0) / (t1 - t0) * (W - pl - pr) : (pl + W - pr) / 2);
  const y = (v) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const long = t1 - t0 > 300 * 86400000;
  const day = (iso) => new Date(iso).toLocaleDateString(loc, long ? { day: 'numeric', month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' });
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${f1(x(i))},${f1(y(p.value))}`).join(' '); const n = points.length - 1;
  const marks = points.map((p, i) => [+f1(x(i)), +f1(y(p.value)), p.tip || `${num(p.value)} ${unit}`.trim(), day(p.date)]);
  return svg(H, `${label ? label + ': ' : ''}${day(points[0].date)} ${num(vals[0])} ${unit}, ${day(points[n].date)} ${num(vals[n])} ${unit}`, marks,
    `${grid.map(v => `<line x1="${pl}" x2="${W - pr}" y1="${f1(y(v))}" y2="${f1(y(v))}" class="axis"/><text x="${pl - 6}" y="${f1(y(v) + 3.5)}" text-anchor="end" class="tick">${num(v)}</text>`).join('')}
    ${n ? `<path d="${d} L${f1(x(n))},${H - pb} L${f1(x(0))},${H - pb} Z" class="area"/><path d="${d}" class="line"/>` : ''}
    ${n < 26 ? points.map((p, i) => (i < n ? `<circle cx="${f1(x(i))}" cy="${f1(y(p.value))}" r="2.5" class="pt"/>` : '')).join('') : ''}
    ${points.map((p, i) => (p.best ? `<circle cx="${f1(x(i))}" cy="${f1(y(p.value))}" r="7" class="best"/>` : '')).join('')}
    <circle cx="${f1(x(n))}" cy="${f1(y(vals[n]))}" r="4.5" class="dot"/>
    ${n && t1 > t0 ? `<text x="${pl}" y="${H - 5}" class="tick">${day(points[0].date)}</text>` : ''}<text x="${n && t1 > t0 ? W - pr : f1(x(0))}" y="${H - 5}" text-anchor="${n && t1 > t0 ? 'end' : 'middle'}" class="tick">${day(points[n].date)}</text>`);
}

/** Only the line, for a list of exercises. The width follows the box. */
export function miniLine(points) {
  const H = 46; const vals = points.map(p => p.value); const lo = Math.min(...vals), hi = Math.max(...vals);
  const time = points.map(p => new Date(p.date).getTime()); const t0 = time[0], t1 = time[time.length - 1];
  const x = (i) => (t1 > t0 ? 6 + (time[i] - t0) / (t1 - t0) * (W - 12) : 6 + i / (points.length - 1) * (W - 12)); const y = (v) => (hi - lo < 1e-9 ? H / 2 : H - 7 - (v - lo) / (hi - lo) * (H - 14));
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${f1(x(i))},${f1(y(p.value))}`).join(' '); const n = points.length - 1;
  return `<svg class="chart mini" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d} L${f1(x(n))},${H} L${f1(x(0))},${H} Z" class="area"/><path d="${d}" class="line"/><circle cx="${f1(x(n))}" cy="${f1(y(vals[n]))}" r="4.5" class="dot"/></svg>`;
}

/** Height along a route. points: [[km, m]…]; tip(km, m) → the two lines shown when you touch it. */
export function heightChart(points, { label = '', loc = 'en-GB', tip } = {}) {
  const H = 120, pr = 12, pt = 10, pb = 20; const num = (v) => v.toLocaleString(loc, { maximumFractionDigits: 1 });
  let lo = Math.min(...points.map(p => p[1])), hi = Math.max(...points.map(p => p[1])); if (hi - lo < 20) { const mid = (hi + lo) / 2; lo = mid - 10; hi = mid + 10; } // a flat route looks flat
  const grid = ticks(lo, hi).filter((_, i, l) => l.length < 4 || i % 2 === 0); const pl = 10 + Math.max(...grid.map(v => num(v).length)) * 6; const km = points[points.length - 1][0] || 1;
  const x = (k) => pl + k / km * (W - pl - pr), y = (v) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb); const d = points.map((p, i) => `${i ? 'L' : 'M'}${f1(x(p[0]))},${f1(y(p[1]))}`).join(' ');
  return svg(H, label, points.map(p => [+f1(x(p[0])), +f1(y(p[1])), ...tip(p[0], p[1])]),
    `${grid.map(v => `<line x1="${pl}" x2="${W - pr}" y1="${f1(y(v))}" y2="${f1(y(v))}" class="axis"/><text x="${pl - 6}" y="${f1(y(v) + 3.5)}" text-anchor="end" class="tick">${num(v)}</text>`).join('')}
    <path d="${d} L${f1(x(km))},${H - pb} L${pl},${H - pb} Z" class="area"/><path d="${d}" class="line"/><text x="${pl}" y="${H - 5}" class="tick">0 km</text><text x="${W - pr}" y="${H - 5}" text-anchor="end" class="tick">${num(km)} km</text>`);
}

/** Bars, one per week. bars: [{ value, tip, name, tick? }]; the last one is this week. goal = dashed line. */
export function barChart(bars, { goal = 0, label = '', height = 140 } = {}) {
  const H = height, pt = 30, pb = 20; const top = Math.max(goal, ...bars.map(b => b.value), 1); const slot = W / bars.length, w = slot - 8; const base = H - pb;
  const h = (v) => v / top * (base - pt);
  const marks = bars.map((b, i) => [+f1(slot * (i + 0.5)), +f1(base - h(b.value)), b.tip, b.name]);
  return svg(H, `${label}: ${bars.map(b => b.tip).join(', ')}`, marks,
    `${goal ? `<line x1="0" x2="${W}" y1="${f1(base - h(goal))}" y2="${f1(base - h(goal))}" class="goal"/>` : ''}<line x1="0" x2="${W}" y1="${base}" y2="${base}" class="axis"/>
    ${bars.map((b, i) => { const v = h(b.value), l = f1(slot * i + 4), r = Math.min(5, v); return `${b.value ? `<path class="bar ${i === bars.length - 1 ? 'now' : ''}" d="M${l},${base} v${f1(r - v)} q0,${f1(-r)} ${f1(r)},${f1(-r)} h${f1(w - 2 * r)} q${f1(r)},0 ${f1(r)},${f1(r)} V${base} Z"/>` : ''}${b.tick ? `<text x="${l}" y="${H - 5}" class="tick">${esc(b.tick)}</text>` : ''}`; }).join('')}`);
}

/** Shows the value nearest to the finger (or mouse) in a small label. */
export function readChart(el, clientX) {
  const marks = el._marks || (el._marks = JSON.parse(el.dataset.marks || '[]')); if (!marks.length) return;
  const box = el.getBoundingClientRect(); const px = (clientX - box.left) / box.width * W;
  const [x, y, a, b] = marks.reduce((m, c) => (Math.abs(c[0] - px) < Math.abs(m[0] - px) ? c : m));
  const g = el.querySelector('.tip'); const H = el.viewBox.baseVal.height;
  g.innerHTML = `<line x1="${x}" x2="${x}" y1="6" y2="${H - 20}"/><circle cx="${x}" cy="${y}" r="5"/><rect rx="8" height="34"/><text class="a">${esc(a)}</text><text class="b">${esc(b)}</text>`;
  const [ta, tb] = g.querySelectorAll('text'); const w = Math.max(ta.getBBox().width, tb.getBBox().width) + 18;
  const left = Math.max(0, Math.min(W - w, x - w / 2)); const up = y > 52 ? 0 : H - 56; // out of the way of the point
  const r = g.querySelector('rect'); r.setAttribute('x', left); r.setAttribute('y', up); r.setAttribute('width', w);
  ta.setAttribute('x', left + 9); ta.setAttribute('y', up + 15); tb.setAttribute('x', left + 9); tb.setAttribute('y', up + 28);
}
