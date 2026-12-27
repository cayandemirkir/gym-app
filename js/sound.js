// Sounds for timers, made with the Web Audio API (no sound files to download).
// iPhone only allows sound after a tap, so unlock() is called from the Start buttons.
// Sounds must never stop the music you play in another app (Spotify…). On iPhone (Safari 16.4+) the "ambient"
// audio session mixes with other audio instead of pausing it. Side effect: the phone's silent switch mutes these sounds.
// The spoken countdown (speechSynthesis) is no longer used: speaking pauses other audio on iPhone.
let ctx = null;
let on = true;
/** Settings → Sounds on / off. Off = no sound at all (timers still vibrate where the phone can). */
export function setEnabled(v) { on = v !== false; if (!on) cancelCountdown(); }
export const enabled = () => on;
function mix() { try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (_) {} }

export function unlock() {
  if (!on) return;
  try {
    mix();
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
    const src = ctx.createBufferSource(); src.buffer = ctx.createBuffer(1, 1, 22050); src.connect(ctx.destination); src.start(0);
  } catch (_) { /* no audio on this device */ }
}
const ready = () => { if (!on || !ctx) return false; mix(); if (ctx.state !== 'running') ctx.resume(); return true; };
function out(vol) { const g = ctx.createGain(); g.gain.value = vol; g.connect(ctx.destination); return g; }

/** One tone: quick attack, then fades out over `decay` seconds. */
function tone(dest, freq, t0, peak, decay, type = 'sine', hold = 0) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
  if (hold) g.gain.setValueAtTime(peak, t0 + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + hold + decay);
  o.connect(g).connect(dest); o.start(t0); o.stop(t0 + hold + decay + 0.05);
  if (ctx._made) ctx._made.push(o);
}

/** Short beep for the 3-2-1 countdown. */
export function beep(high = false) {
  if (!ready()) return;
  tone(out(0.3), high ? 1320 : 880, ctx.currentTime + 0.01, 0.6, 0.16);
}

// End-of-timer sounds. 'beeps' is the classic interval-timer ending, 'bell' a boxing-ring bell (one strike), 'chime' a soft rising ding.
// `once` plays a single strike: used when a rest ends, after the three countdown beeps.
export const END_SOUNDS = ['beeps', 'bell', 'chime'];
export function end(kind = 'beeps', once = false) {
  if (!ready()) return;
  const t0 = ctx.currentTime + 0.02;
  if (kind === 'bell') {
    const d = out(0.55);
    [[1, 0.5, 1.8], [2.76, 0.22, 1.1], [5.4, 0.1, 0.5], [8.9, 0.05, 0.3]].forEach(([m, a, dec]) => tone(d, 1180 * m, t0, a, dec));
  } else if (kind === 'chime') {
    const d = out(0.5);
    (once ? [1568] : [1046.5, 1318.5, 1568]).forEach((f, i) => { tone(d, f, t0 + i * 0.16, 0.5, 1.2); tone(d, f * 2, t0 + i * 0.16, 0.12, 0.5); });
  } else {
    const d = out(0.22);
    for (let i = 0; i < 3; i++) tone(d, 1000, t0 + i * 0.22, 0.7, 0.05, 'square', 0.08);
    tone(d, 1000, t0 + 0.7, 0.7, 0.15, 'square', 0.55);
  }
}

/**
 * Countdown at the end of a rest: three short beeps at 3, 2 and 1 seconds left, then a different, longer sound at 0.
 * All four are put on the audio clock at once, so the rhythm stays exact even when the page's timers lag.
 * `msLeft` = time until the rest ends. Call again after +15 s; cancelCountdown() when the rest is skipped.
 */
let planned = [];
export function cancelCountdown() { planned.forEach(o => { try { o.stop(); } catch (_) {} }); planned = []; }
export function countdown(msLeft, kind = 'bell') {
  cancelCountdown();
  if (!ready()) return;
  const end = ctx.currentTime + msLeft / 1000;
  const keep = (fn) => { const before = ctx._made = []; fn(); planned.push(...before); ctx._made = null; };
  keep(() => {
    const d = out(0.3);
    for (const k of [3, 2, 1]) { const t0 = end - k; if (t0 > ctx.currentTime - 0.05) tone(d, 880, Math.max(ctx.currentTime + 0.01, t0), 0.6, 0.16); }
    finale(kind, end);
  });
}
/** The "rest is over" sound: clearly not a beep of the countdown. */
function finale(kind, t0) {
  if (kind === 'chime') { const d = out(0.5); [1046.5, 1568].forEach((f, i) => { tone(d, f, t0 + i * 0.14, 0.5, 1.1); tone(d, f * 2, t0 + i * 0.14, 0.12, 0.5); }); return; }
  if (kind === 'beeps') { const d = out(0.25); tone(d, 1320, t0, 0.7, 0.2, 'square', 0.5); return; }
  const d = out(0.55); // bell: one strike of a boxing-ring bell
  [[1, 0.5, 1.8], [2.76, 0.22, 1.1], [5.4, 0.1, 0.5], [8.9, 0.05, 0.3]].forEach(([m, a, dec]) => tone(d, 1180 * m, t0, a, dec));
}
