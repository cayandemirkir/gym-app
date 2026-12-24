// Minimal SVG line chart. points: [{date, value}] oldest → newest.
export function lineChart(points, { unit = 'kg', height = 150, loc = 'en-GB' } = {}) {
  if (points.length === 0) return '<p class="muted">No data yet. Log this exercise to see your progress.</p>';
  const W = 340, H = height, pl = 34, pr = 10, pt = 12, pb = 22;
  const vals = points.map(p => p.value);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.1; min -= pad; max += pad;
  const x = i => pl + (points.length === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (points.length - 1));
  const y = v => pt + (1 - (v - min) / (max - min)) * (H - pt - pb);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const fmt = v => (Math.round(v * 10) / 10).toString();
  const dateLbl = iso => new Date(iso).toLocaleDateString(loc, { day: 'numeric', month: 'short' });
  const area = `${d} L${x(points.length - 1).toFixed(1)},${H - pb} L${x(0).toFixed(1)},${H - pb} Z`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">
    <line x1="${pl}" y1="${H - pb}" x2="${W - pr}" y2="${H - pb}" class="axis"/>
    <text x="${pl - 4}" y="${y(max - pad) + 4}" text-anchor="end" class="tick">${fmt(max - pad)}</text>
    <text x="${pl - 4}" y="${y(min + pad) + 4}" text-anchor="end" class="tick">${fmt(min + pad)}</text>
    <path d="${area}" class="area"/><path d="${d}" class="line"/>
    ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.value)}" r="3.5" class="dot"><title>${dateLbl(p.date)}: ${fmt(p.value)} ${unit}</title></circle>`).join('')}
    <text x="${pl}" y="${H - 6}" class="tick">${dateLbl(points[0].date)}</text>
    <text x="${W - pr}" y="${H - 6}" text-anchor="end" class="tick">${dateLbl(points[points.length - 1].date)}</text>
  </svg>`;
}
