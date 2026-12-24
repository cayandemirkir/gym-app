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

// Spoken countdown ("3, 2, 1") with the phone's built-in voice. iPhone needs one tap first: prime() is called on a tap.
export function prime() {
  try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (_) {}
}
export function say(text, lang = 'en') {
  try {
    if (!window.speechSynthesis) { beep(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = lang === 'tr' ? 'tr-TR' : 'en-GB'; u.rate = 1.1; u.volume = 1;
    speechSynthesis.speak(u);
  } catch (_) { beep(); }
}
