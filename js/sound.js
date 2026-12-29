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
/**
 * Called on every tap while a workout runs: brings the sound back after the iPhone paused it (call, Siri, locked screen,
 * other app). If the audio clock says "running" but stands still, a new one is made.
 */
let seen = { audio: -1, at: 0 };
export function keepAlive() {
  if (!on) return;
  const now = Date.now();
  if (ctx && ctx.state === 'running') {
    if (now - seen.at < 500) return;
    const stuck = ctx.currentTime === seen.audio; seen = { audio: ctx.currentTime, at: now };
    if (!stuck) return;
    cancelCountdown(); try { ctx.close(); } catch (_) {} ctx = null;
  }
  unlock();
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

const BEEP = 0.55; // loudness of the 3-2-1 beeps (0.3 until v39)
/** Short beep for the 3-2-1 countdown. */
export function beep(high = false) {
  if (!ready()) return;
  tone(out(BEEP), high ? 1320 : 880, ctx.currentTime + 0.01, 0.6, 0.16);
}

// End-of-timer sounds. 'beeps' is one long beep, 'bell' a boxing-ring bell (one strike), 'chime' a soft rising ding.
export const END_SOUNDS = ['beeps', 'bell', 'chime'];

/**
 * The end of every timer (rest, timed exercise, timed warm-up): three short beeps at 3, 2 and 1 seconds left,
 * then a different, longer sound at 0. All four are put on the audio clock at once, so the rhythm stays exact even
 * when the page's timers lag. `msLeft` = time until the end; 0 = only the end sound.
 * Each timer has its own channel `ch`, so skipping a rest never cuts off the sound of another timer.
 */
const planned = {}; const turn = {};
export function cancelCountdown(ch) {
  for (const c of ch ? [ch] : Object.keys(turn)) { turn[c] = (turn[c] || 0) + 1; (planned[c] || []).forEach(o => { try { o.stop(); } catch (_) {} }); planned[c] = []; }
}
export function countdown(msLeft, kind = 'bell', ch = 'rest') {
  cancelCountdown(ch);
  if (!ready()) return;
  const endAt = Date.now() + msLeft; const mine = turn[ch];
  const plan = () => {
    const now = ctx.currentTime; const left = (endAt - Date.now()) / 1000;
    if (turn[ch] !== mine || left < -2) return; // skipped meanwhile, or much too late
    ctx._made = planned[ch] = [];
    const d = out(BEEP);
    for (const k of [3, 2, 1]) if (left - k > -0.1) tone(d, 880, now + Math.max(0.01, left - k), 0.6, 0.16);
    finale(kind, now + Math.max(0.01, left));
    ctx._made = null;
  };
  // After a call, Siri or a locked screen the iPhone pauses the audio clock: wait until it runs, or everything comes too late.
  if (ctx.state === 'running') plan(); else ctx.resume().then(plan, () => {});
}
/** The "time is over" sound: clearly not a beep of the countdown. */
function finale(kind, t0) {
  if (kind === 'chime') { const d = out(0.5); [1046.5, 1568].forEach((f, i) => { tone(d, f, t0 + i * 0.14, 0.5, 1.1); tone(d, f * 2, t0 + i * 0.14, 0.12, 0.5); }); return; }
  if (kind === 'beeps') { const d = out(0.25); tone(d, 1320, t0, 0.7, 0.2, 'square', 0.5); return; }
  const d = out(0.55); // bell: one strike of a boxing-ring bell
  [[1, 0.5, 1.8], [2.76, 0.22, 1.1], [5.4, 0.1, 0.5], [8.9, 0.05, 0.3]].forEach(([m, a, dec]) => tone(d, 1180 * m, t0, a, dec));
}
