// Appearance: colour themes and fonts. The choice is saved in settings (IndexedDB, together with your other
// settings) and mirrored in localStorage only so the app can paint the right colours before the data has loaded.

export const THEMES = [
  { id: 'ember', name: 'Ember', note: 'Dark · orange', bar: '#0f1218', swatch: ['#0f1218', '#181c25', '#ff7a45'] },
  { id: 'ocean', name: 'Ocean', note: 'Dark · blue', bar: '#0b1220', swatch: ['#0b1220', '#121c2e', '#38bdf8'] },
  { id: 'daylight', name: 'Daylight', note: 'Light · orange', bar: '#f4f5f8', swatch: ['#f4f5f8', '#ffffff', '#f2581c'] },
  { id: 'sand', name: 'Sand', note: 'Light · green', bar: '#f6f1ea', swatch: ['#f6f1ea', '#fffdf9', '#0f766e'] },
];

const FALLBACK = "-apple-system, system-ui, sans-serif";
export const FONTS = [
  { id: 'manrope', name: 'Manrope', family: `'Manrope', ${FALLBACK}` },
  { id: 'inter', name: 'Inter', family: `'Inter', ${FALLBACK}` },
  { id: 'jakarta', name: 'Plus Jakarta Sans', family: `'Plus Jakarta Sans', ${FALLBACK}` },
  { id: 'outfit', name: 'Outfit', family: `'Outfit', ${FALLBACK}` },
  { id: 'dmsans', name: 'DM Sans', family: `'DM Sans', ${FALLBACK}` },
  { id: 'grotesk', name: 'Space Grotesk', family: `'Space Grotesk', ${FALLBACK}` },
];

export const DEFAULT_LOOK = { theme: 'ember', font: 'manrope' };
const KEY = 'gym-look';

/** Applies a theme and font to the page. Unknown values fall back to the defaults. */
export function applyLook({ theme, font } = {}) {
  const t = THEMES.find(x => x.id === theme) || THEMES[0];
  const f = FONTS.find(x => x.id === font) || FONTS[0];
  const root = document.documentElement;
  root.dataset.theme = t.id;
  root.style.setProperty('--font', f.family);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bar);
  try { localStorage.setItem(KEY, JSON.stringify({ theme: t.id, font: f.id, family: f.family, bar: t.bar })); } catch (_) { /* private mode */ }
}
