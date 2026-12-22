// Sounds for timers, made with the Web Audio API (no sound files to download).
// iPhone only allows sound after a tap, so unlock() is called from the Start buttons.
let ctx = null;

export function unlock() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
    const src = ctx.createBufferSource(); src.buffer = ctx.createBuffer(1, 1, 22050); src.connect(ctx.destination); src.start(0);
  } catch (_) { /* no audio on this device */ }
}
const ready = () => { if (!ctx) return false; if (ctx.state !== 'running') ctx.resume(); return true; };

function partial(out, freq, t0, peak, decay, detune = 1) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq * detune * 1.012, t0);
  o.frequency.exponentialRampToValueAtTime(freq * detune, t0 + 0.5); // a gong drops slightly in pitch after the strike
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  o.connect(g).connect(out); o.start(t0); o.stop(t0 + decay + 0.05);
}

/** Short beep for the 3-2-1 countdown. */
export function beep(high = false) {
  if (!ready()) return;
  const t0 = ctx.currentTime + 0.01; const out = ctx.createGain(); out.gain.value = 0.35; out.connect(ctx.destination);
  partial(out, high ? 1320 : 880, t0, 0.6, 0.18);
}

/** Gong: inharmonic partials with a long, slowly fading tail. */
export function gong() {
  if (!ready()) return;
  const t0 = ctx.currentTime + 0.02; const out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
  const f = 174; // around F3
  [[0.5, 0.25, 5], [1, 0.5, 4.5], [1, 0.3, 4.5, 1.004], [1.47, 0.3, 3.5], [2.09, 0.22, 3], [2.56, 0.16, 2.4], [3.14, 0.12, 2], [4.2, 0.07, 1.4]]
    .forEach(([m, a, d, det = 1]) => partial(out, f * m, t0, a, d, det));
}
