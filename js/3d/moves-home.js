// 3D movements for training at home: body weight, dumbbells on the floor, and cardio on the spot. See moves.js for the format.
import { lerp as L, THREE, dumbbell, bench, box, dark, tube, frameMat, mat } from './figure.js';
import { rad, pair, onBall, alt, part, hipFrom, HIPS } from './kit.js';

const sin = (a) => Math.sin(a * rad), cos = (a) => Math.cos(a * rad), TAU = 2 * Math.PI;
const none = () => () => {};
const onMat = (z = 0, len = 1.85, w) => (g) => { mat(g, z, len, w); return () => {}; };
const across = (g, x, z, len) => { const m = new THREE.Group(); mat(m, 0, len); m.rotation.y = Math.PI / 2; m.position.set(x, 0, z); g.add(m); };
const one = (g) => { const d = dumbbell(); g.add(d); return (f) => { d.position.copy(f.handles[0].p); d.quaternion.copy(f.handles[0].q); }; };
/** A steady rail at hand height. */
const rail = (g, z, h, w) => { const m = frameMat(); g.add(tube([-w, h, z], [w, h, z], .045, m), ...[-w, w].flatMap((x) => [tube([x, .03, z], [x, h, z], .05, m), tube([x, .03, z - .22], [x, .03, z + .22], .06, m)])); };
const BACK = { hip: [0, .078, 0], tilt: -88, flex: -5, head: -97 }; // lying on the back, on the mat
const SOLE = { at: [.13, .101, .4], yaw: 4, pole: [.06, 1, .3] }; // knee bent, foot flat on the mat
const CLASP = { inChest: true, at: [.018, .43, .25], axis: [.1, -1, .2], pole: [1, -.75, -.1] };
const TOP = { pitch: 172, toe: 0 }; // top of the foot on the mat

/**
 * Push-up: a straight board that turns around the balls of the feet. The hands stay where they are.
 * y: height of the surface, heel: how far the heels are raised, p: 0 arms straight, 1 chest just above the surface.
 */
function pushUp(p, y, heel, z = -.8) {
  const b = onBall(.1, z, heel), [, ay, az] = b.at, R = 1.25, D = 1.334, w = Math.asin((y + .08 - ay) / R), up = Math.acos((D * D + R * R - .505 ** 2) / (2 * D * R)), low = Math.asin(.155 / R);
  const a = w + L(up, low, p), t = 90 - a / rad, hz = az + R * Math.cos(w) + .07; // wrists a little behind the shoulders
  return { hip: hipFrom(ay + .874 * Math.sin(a), az + .874 * Math.cos(a), t), tilt: t, flex: 0, head: t - 4, arm: { at: [L(.245, .25, p), y - .002, hz], fingers: [0, 0, 1], axis: [1, 0, 0], pole: [.8, .35, -1], curl: .02 }, leg: { ...b, pole: [0, -.3, 1] } };
}
/** Hands and knees: p arms/legs reach out. */
const QUAD = { hip: hipFrom(.505, -.17, 80), tilt: 80, flex: 4, head: 76 };
const PALM = (x, z, o) => ({ at: [x, .002, z], fingers: [0, 0, 1], axis: [1, 0, 0], pole: [.25, .1, -1], curl: .02, ...o });

export const HOME = {
  // ── strength ──
  push_up: {
    cam: [62, 12, 4.3, .36, .05], back: 140, tempo: [2, .4, 1.3, .3], phases: ['Lower slowly', 'Press up'], build: onMat(.05, 2.1),
    // one straight line from head to heels; the elbows point back and out, about 45° from the body
    pose: (p) => pushUp(p, .016, 72),
  },
  incline_push_up: {
    cam: [66, 8, 4.3, .58, .05], back: 140, tempo: [2, .4, 1.3, .3], phases: ['Lower slowly', 'Press up'],
    build(g) { const b = bench(.45, 1.2); b.rotation.y = Math.PI / 2; b.position.z = .4; g.add(b); return () => {}; },
    pose: (p) => pushUp(p, .45, 52),
  },
  db_floor_press: {
    cam: [58, 18, 3.5, .34, -.05], front: 26, tempo: [1.3, .4, 2.2, .5], phases: ['Press up', 'Lower it slowly'],
    build(g) { mat(g, -.1, 1.8, .7); return pair(g); },
    // the backs of the upper arms touch the floor at the bottom: that is the safe end of the movement
    pose: (p) => { const e = L(-3, 80, p) * rad, c = Math.cos(e), o = 45 * rad; return { ...BACK, arm: { u: [c * Math.sin(o), Math.sin(e), c * Math.cos(o)], f: [L(0, -.1, p), 1, L(0, -.02, p)], axis: [L(.25, 0, p), 0, 1], pole: [.7, 0, .7] }, leg: SOLE }; },
  },
  db_row: {
    cam: [60, 8, 4, .76, .1], back: 140, tempo: [1.2, .6, 2, .3], phases: ['Pull your elbow back', 'Lower it slowly'],
    build(g) { const b = bench(.45, 1.1); b.rotation.y = Math.PI / 2; b.position.z = .5; g.add(b); return one(g); },
    // flat back, one hand on something steady; the weight travels to the hip and the trunk does not turn
    pose: (p) => ({ hip: [0, .86, -.13], tilt: 66, flex: 0, head: 52, arm: { fwd: L(12, -10, p), at: [L(.22, .24, p), L(.47, .76, p), L(.34, .03, p)], axis: [0, 0, -1], pole: [.25, .4, -1] }, armR: { at: [.17, .478, .46], axis: [.3, 0, -1], pole: [.6, 0, -1], curl: 1.25 }, leg: { ...onBall(.15, -.22, 22), yaw: 4, pole: [.05, 0, 1] }, legR: { at: [.15, .085, .1], yaw: 4, pole: [.05, 0, 1] } }),
  },
  db_curl: {
    cam: [34, 6, 3.6, .92], tempo: [1.3, .4, 2.4, .3], phases: ['Curl up', 'Lower it slowly'], build: pair,
    // palms face forward; the elbows stay beside the ribs and the trunk does not swing
    pose: (p) => { const a = L(8, 130, p); return { hip: [0, .951, 0], tilt: 0, flex: 0, head: 0, arm: { u: [.14, -1, L(-.02, .05, p)], f: [L(.12, .04, p), -cos(a), sin(a)], pole: [0, 0, -1], axis: [-1, 0, 0] }, leg: { at: [.15, .085, 0], yaw: 9 } }; },
  },
  db_triceps_lying: {
    cam: [64, 16, 3.5, .34, -.2], front: 26, tempo: [2.2, .4, 1.3, .3], phases: ['Lower beside your head', 'Straighten your arms'],
    build(g) { mat(g, -.1, 1.8, .7); return pair(g); },
    // the upper arms stay still, tipped a little towards the head; only the elbows bend, palms facing each other
    pose: (p) => { const a = L(8, 112, p); return { ...BACK, arm: { u: [-.02, 1, -.14], f: [0, cos(a), -sin(a)], axis: [0, sin(a), cos(a)], pole: [0, 0, 1] }, leg: SOLE }; },
  },
  superman: {
    cam: [64, 14, 4.4, .24, .05], front: 30, tempo: [1.5, 1.6, 1.8, .6], phases: ['Lift arms, chest and legs', 'Lower slowly'], build: onMat(.05, 2.2),
    // only a few centimetres: long neck, eyes on the floor
    pose: (p) => ({ hip: [0, .125, -.05], tilt: 90, flex: L(-3, -22, p), head: L(88, 74, p), arm: { up: 14, u: [.25, L(.0, .22, p), 1], f: [.05, L(-.06, .18, p), 1], axis: [1, 0, 0], pole: [1, 0, 0], curl: .05 }, leg: { hip: L(-1, -10, p), knee: 3, out: 3, ankle: 70 } }),
  },
  bird_dog: {
    cam: [64, 12, 4.3, .48, .1], front: 28, loop: 10, phases: ['Reach long', 'Come back', 'Other side', 'Come back'], build: onMat(.1, 1.8),
    // opposite arm and leg; hips stay level, nothing goes higher than the trunk
    pose(p) {
      const { side, k } = alt(p), e = part(k, 0, 1), mx = (a, b) => a.map((v, i) => L(v, b[i], e));
      const arm = PALM(.19, .36), out = { up: 10 * e, at: mx([.19, .0, .36], [.2, .66, .93]), fingers: [0, 0, 1], axis: mx([1, 0, 0], [.15, 1, 0]), pole: mx([.25, .1, -1], [1, 0, 0]), curl: .05 };
      const knee = { at: [.115, .07, -.6], ...TOP, pole: [0, -1, .4] }, leg = { at: mx([.115, .07, -.6], [.11, .49, -1.01]), pitch: L(172, 98, e), toe: 0, pole: mx([0, -1, .4], [0, -1, .1]) };
      return { ...QUAD, arm: side ? arm : out, armR: side ? out : arm, leg: side ? leg : knee, legR: side ? knee : leg };
    },
  },
  glute_bridge: {
    cam: [64, 10, 3.7, .3, -.02], front: 30, tempo: [1.4, 1.6, 2, .3], phases: ['Lift your hips', 'Lower slowly'], build: onMat(-.05, 1.8),
    // shoulder blades stay down; at the top knees, hips and shoulders make one line, no arch in the lower back
    pose: (p) => { const t = L(-88, -122, p); return { chestAt: [0, L(.095, .22, p), L(-.215, -.24, p)], tilt: t, flex: L(-5, -3, p), head: L(-97, -86, p), arm: { u: [.3, -.12, 1], f: [.05, -.04, 1], axis: [1, 0, 0], pole: [1, 0, 0], curl: .05 }, leg: { at: [.12, .101, .37], yaw: 4, pole: [.04, 1, .3] } }; },
  },
  clamshell: {
    cam: [24, 20, 3.8, .2, 0], front: 0, side: 90, tempo: [1.3, .8, 2, .3], phases: ['Lift your top knee', 'Lower slowly'],
    build(g) { across(g, -.05, .1, 1.9); const c = box(.3, .1, .3, dark(), .04); c.position.set(-.72, .066, .06); g.add(c); return () => {}; },
    // the heels stay together and the hips stay stacked: only the top knee turns up
    pose: (p) => { const l = { hip: 48, knee: 84, ankle: 8 }; return { hip: [0, .21, 0], roll: 86, flex: 0, side: -2, head: null, arm: { fwd: 10, u: [L(.1, .1, p), -.62, 1], f: [-.55, -.62, .3], axis: [1, 0, .2], pole: [1, 0, 0], curl: .1 }, armR: { up: 8, fwd: 20, u: [-.1, -.05, 1], f: [-1, .02, .25], axis: [0, 0, -1], pole: [1, 0, .5], curl: .15 }, leg: { at: [.645, .15, .115], toes: [.85, L(0, .1, p), .5], top: [-.7, L(.1, .7, p), L(.7, .5, p)], pole: [0, L(.1, 1.15, p), L(1, .55, p)] }, legR: { ...l, in: 1 } }; },
  },
  reverse_lunge: {
    cam: [66, 7, 4, .8, -.15], front: 22, loop: 8, phases: ['Step back and lower', 'Push back up', 'Other leg', 'Push back up'], build: none,
    // the front shin stays upright; the back knee stops just above the floor
    pose(p) {
      const s = p % 1 < .5, t = (p % .5) * 2, w = Math.min(1, Math.min(t, 1 - t) / .44), a = part(w, 0, .45), d = part(w, .32, 1);
      const back = onBall(.12, L(.143, -.52, a), L(0, 40, a) + 18 * d, .06 * Math.sin(Math.PI * Math.min(1, w / .45)) * (w < .45)), front = { at: [.12, .085, 0], yaw: 3, pole: [0, .3, 1] }, rear = { ...back, pole: [0, -.4 * d, 1] };
      return { hip: [0, L(L(.95, .885, a), .56, d), L(L(0, -.24, a), -.36, d)], tilt: L(1, 9, d), flex: 0, head: L(0, 4, d), arm: HIPS, leg: s ? rear : front, legR: s ? front : rear };
    },
  },
  tempo_squat: {
    cam: [48, 8, 3.7, .84], tempo: [3, 1, 1.4, .4], phases: ['Lower for 3 seconds', 'Stand up'], build: none,
    pose: (p) => ({ hip: [0, L(.949, .5, p), L(-.01, -.235, p)], tilt: L(1, 38, p), flex: L(0, -5, p), head: L(0, 8, p), arm: CLASP, leg: { at: [.2, .085, 0], yaw: 14, pole: [L(.27, .34, p), 0, 1] } }),
  },
  calf_raise: {
    cam: [62, 6, 4, .95, .05], front: 28, tempo: [1.2, 1.2, 2.4, .3], phases: ['Rise onto your toes', 'Lower slowly'],
    build(g) { rail(g, .46, 1.02, .46); return () => {}; },
    // straight up, weight over the big toe; the hands are only for balance
    pose: (p) => { const b = onBall(.1, .143, L(0, 42, p)); return { hip: [0, .865 + b.at[1], L(-.01, .075, p)], tilt: L(0, 1, p), flex: 0, head: 0, arm: { at: [.23, 1.065, .44], axis: [1, 0, 0], pole: [.5, -1, -.5], curl: 1 }, leg: { ...b, yaw: 2, pole: [0, 0, 1] } }; },
  },
  // ── cardio on the spot ──
  jumping_jack: {
    cam: [10, 6, 4.9, 1.1], side: 90, loop: 1.3, phases: ['Jump out', 'Jump in'], build: none,
    // soft knees on every landing; the arms go out to the sides and up
    pose(p) {
      const o = (1 - Math.cos(p * TAU)) / 2, air = Math.abs(Math.sin(p * TAU)), a = L(12, 158, o), x = L(.09, .36, o), h = 24 * (.35 + .65 * air), f = onBall(x, .143, h, .055 * air), y = Math.sqrt(.845 ** 2 - (x - .1) ** 2) + f.at[1] + .005;
      return { hip: [0, y, 0], tilt: 3, flex: 0, head: 0, arm: { up: L(0, 24, o), u: [sin(a), -cos(a), .05], f: [sin(a + 6), -cos(a + 6), .1], axis: [0, 0, -1], pole: [0, 0, -1], curl: .25 }, leg: { ...f, yaw: L(4, 12, o), pole: [L(.05, .3, o), 0, 1] } };
    },
  },
  step_jack: {
    cam: [10, 6, 4.9, 1.1], side: 90, loop: 3.2, phases: ['Step out', 'Step in', 'Other side', 'Step in'], build: none,
    // the same arms as a jumping jack, but one foot always stays on the floor
    pose(p) {
      const { side, k } = alt(p), o = part(k, 0, 1), a = L(12, 158, o), lift = .05 * Math.sin(Math.PI * o), s = side ? -1 : 1, x = L(.1, .52, o), still = { at: [.1, .085, 0], yaw: 6, pole: [.08, 0, 1] }, step = { at: [x, .085 + lift, 0], yaw: L(6, 14, o), pole: [L(.08, .2, o), 0, 1] };
      const m = s * L(0, .2, o), y = .085 + Math.sqrt(.862 ** 2 - ((.52 - .1) / 2 * o) ** 2);
      return { hip: [m, y, 0], tilt: 2, flex: 0, head: 0, arm: { up: L(0, 24, o), u: [sin(a), -cos(a), .05], f: [sin(a + 6), -cos(a + 6), .1], axis: [0, 0, -1], pole: [0, 0, -1], curl: .25 }, leg: side ? still : step, legR: side ? step : still };
    },
  },
  high_knees: {
    cam: [58, 6, 4.3, .98, .05], front: 24, loop: .95, phases: ['Knees up to hip height'], build: none,
    // tall trunk, landing on the ball of the foot; the opposite arm swings along
    pose(p) {
      const leg = (q) => { q = ((q % 1) + 1) % 1; const u = Math.max(0, Math.sin(q * TAU)), e = Math.pow(u, .8); return u > 0 ? { hip: L(20, 88, e), knee: L(44, 100, e), out: L(0, 2, e), ankle: L(-4, 6, e) } : null; };
      const sup = (q) => { const c = Math.max(0, -Math.sin(q * TAU)); return onBall(.1, .143, 20 - 8 * c, .03 * (1 - c) ** 2); };
      const s1 = Math.sin(p * TAU), c = Math.abs(s1), y = .955 + .02 * (1 - c), swing = (v) => { const a = 38 * v; return { u: [.12, -cos(a), sin(a)], f: [-.1, sin(a + 6), cos(a + 6)], axis: [0, -cos(a + 6), sin(a + 6)], pole: [.2, 0, -1], curl: .7 }; };
      return { hip: [0, y, 0], tilt: 3, flex: 0, twist: s1 * 5, head: 0, arm: swing(-s1), armR: swing(s1), leg: leg(p) || { ...sup(p), pole: [0, 0, 1] }, legR: leg(p + .5) || { ...sup(p + .5), pole: [0, 0, 1] } };
    },
  },
  skater: {
    cam: [14, 8, 5, .9], side: 90, loop: 2.6, phases: ['Jump to one side, land softly', 'Jump to the other side'], build: none,
    // hips back, knee over the foot; the free foot goes behind without carrying weight
    pose(p) {
      const q = p * TAU, x = Math.cos(q), m = Math.abs(x) ** .55 * Math.sign(x), air = 1 - Math.min(1, Math.abs(x) * 2.2), X = .42 * m, land = Math.abs(m), right = x < 0, y = L(.9, .72, land) + .07 * air;
      // m = 1: standing on the left leg, at x = +.42
      const stand = { at: [0, .085 + .09 * air, 0], yaw: 4 }, t = 26 * land + 8, s = right ? -1 : 1;
      const on = { ...stand, at: [s * X + .02, .085 + .09 * air, .02], pole: [.05, 0, 1] }, free = { at: [-s * X - L(.16, .05, land) + L(.25, .0, land), L(.16, .2, land) + .05 * air, L(-.05, -.42, land)], pitch: L(10, 55, land), yaw: 0, pole: [0, -.1, 1] };
      const fw = { u: [-.1, -.75, .6], f: [-.55, -.25, .7], axis: [0, -1, .3], pole: [.6, -1, 0], curl: .5 }, bk = { u: [.45, -.8, -.55], f: [.3, -1, .1], axis: [0, 0, -1], pole: [0, 0, -1], curl: .5 }, mix = (a, b, k) => Object.fromEntries(Object.entries(a).map(([n, v]) => [n, Array.isArray(v) ? v.map((w, i) => L(w, b[n][i], k)) : v])), k = (m + 1) / 2;
      return { hip: [X * .86, y, -.12 * land], tilt: t, flex: 4, side: -s * 4 * land, head: t * .35, arm: mix(fw, bk, k), armR: mix(bk, fw, k), leg: right ? free : on, legR: right ? on : free };
    },
  },
  shadow_box: {
    cam: [34, 6, 4.1, 1.02, .1], front: 10, loop: 2.8, phases: ['Straight punch', 'Other hand'], build: none,
    // fists come back to the chin after every punch; hips and ribs turn with it and the elbow never locks
    pose(p) {
      const hit = (q) => { q = ((q % 1) + 1) % 1; return part(q, .04, .16) * (1 - part(q, .2, .36)); }, j = hit(p), c = hit(p - .5), punch = (k, x) => ({ fwd: 16 * k, inChest: false, at: [L(.115, x, k), L(1.48, 1.46, k), L(.35, .85, k)], axis: [L(.2, 1, k), L(-.35, .0, k), L(-1, .1, k)], pole: [.55, -1, 0] });
      const tw = -14 * j + 34 * c, heel = L(14, 52, c);
      return { hip: [0, .9, L(0, .035, c)], tilt: 5, turn: -16 + 24 * c, twist: tw * .45 - 8, flex: 3, head: 0, headTurn: 0, arm: punch(j, .02), armR: punch(c, .02), leg: { at: [.15, .085, .2], yaw: -6, pole: [.02, 0, 1] }, legR: { ...onBall(.17, -.16, heel), yaw: L(38, 12, c), pole: [L(.3, .05, c), 0, 1] } };
    },
  },
  mountain_climber: {
    cam: [64, 10, 4.3, .44, .05], back: 140, loop: 1.5, phases: ['One knee towards your chest', 'Other knee'], build: onMat(.05, 2.1),
    // the trunk stays a straight board, hands under the shoulders; only the legs run
    pose(p) {
      const P = pushUp(0, .016, 72), t = P.tilt + 6, c = Math.cos(p * TAU), k = (1 + c) / 2, e = (v) => part(v, .08, .92);
      // the knee swings out a little on the way, so that it clears the floor
      const leg = (v) => (v < .02 ? { ...onBall(.1, -.8, 72), pole: [0, -.3, 1] } : { hip: L(t - 64, 124, v), knee: L(6, 136, v) + 32 * Math.sin(Math.PI * v), out: 20 * Math.sin(Math.PI * v), ankle: L(4, 8, v) });
      return { ...P, hip: [0, P.hip[1] + .045, P.hip[2] - .005], tilt: t, flex: -2, leg: leg(e(k)), legR: leg(e(1 - k)) };
    },
  },
};
