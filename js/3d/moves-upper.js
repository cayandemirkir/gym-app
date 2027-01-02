// 3D movements: chest, back, shoulders and arms. See moves.js for the format.
import { THREE, V, lerp as L, dumbbell, bench, box, tube, cyl, cable, pad, steel, dark, frameMat, rack, station, stationAt, ropeEnds, grips, dHandles, bar, lever, backPad, seat, onTrunk } from './figure.js';
import { rad, pair, onBall, SEAT, FEET, pulldown, hipFrom, HIPS } from './kit.js';

const sin = (a) => Math.sin(a * rad), cos = (a) => Math.cos(a * rad);
const one = (g) => { const d = dumbbell(); g.add(d); return (f) => { d.position.copy(f.handles[0].p); d.quaternion.copy(f.handles[0].q); }; };
/** Hand at distance r from the shoulder o: az 0 = to the side, 90 = forward; el = up. */
const arc = (o, az, el, r) => [o[0] + r * cos(el) * cos(az), o[1] + r * sin(el), o[2] + r * cos(el) * sin(az)];
const STAND = { at: [.14, .085, 0], yaw: 8 }, SPLIT = { leg: { at: [.13, .085, .26], yaw: 5 }, legR: { ...onBall(.13, -.18, 26), yaw: 8 } };
const HANG = { u: [.16, -1, 0], f: [.06, -1, .16], axis: [0, 0, -1], pole: [0, 0, -1], curl: .45 };
const BAR = [2.24, .1]; // pull-up bar: height and depth
/** Two cable stations, left and right. */
const twin = (g, x, z, turn, y) => { const s = [stationAt(g, x, z, turn, y), stationAt(g, -x, z, -turn, y)], h = dHandles(g); return (rest) => (f) => s.forEach((k, i) => k.pull(h(f, i, k.at), rest)); };
const INC = [1.652, -.417], IR = .774; // incline press: axle and length of the lever
const ROW = [1.76, .4], RR = .86; // chest-supported row: the same
const REAR = [.2, 1.01, .095], REAR_R = .612; // reverse pec deck: axle over the shoulder, distance to the handle
/** Curl or extension with the upper arm on a pad: lever around the elbows, handles at the end. sync(f, extra) with the elbow taken from the figure. */
function elbowMachine(g, z, cross) {
  const m = frameMat(), arms = new THREE.Group(), r = rack(g, z, 1.5);
  for (const s of [1, -1]) { const c = cyl(.045, .06, dark()); c.rotation.z = Math.PI / 2; c.position.x = s * .35; arms.add(c, tube([s * .35, 0, 0], [s * .35, 0, .345], .04, m)); if (cross) arms.add(tube([s * .35, 0, .345], [s * .35, .085, .345], .032, m)); }
  if (cross) arms.add(tube([-.35, .085, .345], [.35, .085, .345], .032, m)); g.add(arms);
  return (f, y, hz, range) => { const e = f.pw['fore1.L'], a = Math.atan2(hz - e.z, e.y - y) / rad; arms.position.set(0, e.y, e.z); arms.rotation.x = (90 - a) * rad; r.lift((a - range[0]) / (range[1] - range[0]) * .3); };
}

export const UPPER = {
  pull_up: {
    cam: [32, 5, 5.3, 1.3], back: 180, side: 90, tempo: [1.5, .5, 2.4, .5], phases: ['Pull your chin over the bar', 'Lower it slowly'],
    build(g) {
      const m = frameMat(), [y, z] = BAR, b = cyl(.016, 1.3, steel()); b.rotation.z = Math.PI / 2; b.position.set(0, y, z); g.add(b, tube([-.62, y, -.62], [.62, y, -.62], .055, m), tube([-.62, .03, -.62], [.62, .03, -.62], .06, m));
      for (const x of [-.62, .62]) g.add(tube([x, .03, -.62], [x, y + .03, -.62], .065, m), tube([x, y, -.62], [x, y, z + .03], .055, m), tube([x, y - .42, -.62], [x, y - .02, -.2], .04, m), tube([x, .03, -1], [x, .03, .3], .065, m));
      return () => {};
    },
    // palms away, hands a little wider than the shoulders; shoulders down first, elbows to the sides, body straight, ankles crossed
    pose: (p) => ({ hip: [0, L(1.108, 1.685, p), L(.02, -.045, p) - .14 * p * (1 - p)], tilt: L(0, -8, p), flex: L(0, -6, p), head: L(0, -8, p), arm: { up: L(16, -3, p), at: [.27, ...BAR], axis: [1, 0, 0], pole: [1, L(-.3, -1, p), L(.2, .1, p)] }, leg: { hip: 0, knee: 54, in: -19, ankle: 30 }, legR: { hip: 2, knee: 76, in: -19, ankle: 30 } }),
  },
  // ── chest ──
  cable_chest_press: {
    cam: [40, 8, 4.3, 1.02, 0], side: 64, tempo: [1.3, .4, 2.2, .3], phases: ['Press forward', 'Return slowly'],
    build: (g) => twin(g, .8, -.75, 180, 1.27)(.86),
    // cables at mid-chest height, split stance, wrists straight; the hands start beside the chest, not behind it
    pose: (p) => ({ hip: [0, .915, .03], tilt: 6, flex: 0, head: 0, arm: { fwd: L(-4, 10, p), at: [L(.315, .1, p), L(1.235, 1.29, p), L(.29, .785, p)], axis: [L(.35, .5, p), -1, 0], pole: [L(.9, .7, p), -.75, -.4] }, ...SPLIT }),
  },
  incline_chest_press_machine: {
    cam: [52, 8, 3.9, .95], tempo: [1.3, .4, 2.2, .3], phases: ['Press up and forward', 'Return slowly'],
    build(g) {
      const m = frameMat(), at = seat(g, SEAT, -28), r = rack(g, -.72, 2.05), hold = grips(g, .15), turn = lever(g, INC, IR, { back: -.72 }); g.add(tube(at(.5, .01), [0, 1.05, -.72], .045, m), tube([0, .03, .2], [0, .03, -.72], .07, m));
      return (f) => { const h = f.handles[0].p; hold(f); turn(h.y, h.z); r.lift((h.y - 1.05) * 1.1); };
    },
    // the back rest leans back 28°, so the press goes up and forward; the handles start at the upper chest
    pose: (p) => { const y = L(1.05, 1.402, p), z = INC[1] + Math.sqrt(IR * IR - (INC[0] - y) ** 2), n = [(y - INC[0]) / IR, (z - INC[1]) / IR]; return { hip: SEAT, tilt: -28, flex: 0, head: -8, arm: { at: [L(.27, .205, p), y, z], axis: [0, ...n], pole: [L(.8, .6, p), -.8, L(0, -.1, p)] }, leg: FEET }; },
  },
  cable_fly: {
    cam: [30, 8, 4.7, 1.12], side: 58, tempo: [1.5, .8, 2.3, .3], phases: ['Bring your hands down and together', 'Open slowly'],
    build: (g) => twin(g, 1.12, -.12, 90, 1.95)(.5),
    // like hugging a big tree: the elbows keep the same soft bend and the hands never go behind the shoulders
    pose: (p) => { const a = L(24, 107, p), e = L(6, -27, p); return { hip: [0, .915, .03], tilt: 7, flex: 0, head: 2, arm: { fwd: L(-6, 12, p), at: arc([.205, 1.37, .16], a, e, L(.592, .636, p)), axis: [L(0, .5, p), -1, L(.2, .3, p)], pole: [sin(a), L(-.15, .3, p), -cos(a)] }, ...SPLIT }; },
  },
  low_cable_fly: {
    cam: [30, 8, 4.7, 1.12], side: 58, tempo: [1.5, .8, 2.3, .3], phases: ['Bring your hands up and together', 'Lower it slowly'],
    build: (g) => twin(g, 1.12, -.12, 90, .42)(.66),
    // palms up, soft elbows; the hands meet at chin height in front of the body
    pose: (p) => { const a = L(38, 108, p), e = L(-48, 12, p); return { hip: [0, .915, .03], tilt: 5, flex: 0, head: 0, arm: { fwd: L(-6, 12, p), at: arc([.205, 1.375, .145], a, e, L(.596, .637, p)), axis: [L(-.7, -1, p), L(0, -.35, p), L(-.6, 0, p)], pole: [sin(a), L(-.3, -.9, p), -cos(a)] }, ...SPLIT }; },
  },
  // ── back ──
  lat_pulldown_underhand: {
    cam: [148, 12, 3.75, 1.2], front: 35, tempo: [1.1, .45, 1.8, .3], phases: ['Pull to your chest', 'Let it up slowly'],
    build(g) { const pull = pulldown(g), b = bar(g, { len: .95 }), eye = cyl(.018, .05, steel()); g.add(eye); return (f) => { const c = b(f); eye.position.copy(c).add(V(0, .03, 0)); pull(c.add(V(0, .05, 0)), f.handles[0].p.y); }; },
    // palms towards you, shoulder-width grip; the elbows travel down and back beside the ribs
    pose: (p) => ({ hip: [0, .6, -.05], tilt: L(-3, -14, p), flex: L(2, -8, p), head: L(-14, -12, p), arm: { up: L(16, -4, p), at: [.2, L(1.718, 1.13, p), L(.12, .165, p) + .22 * p * (1 - p)], axis: [-1, 0, 0], pole: [L(.4, .25, p), L(-.4, -1, p), L(.5, -.7, p)] }, leg: { at: [.17, .085, .38], yaw: 8, pole: [.1, 1, .6] } }),
  },
  one_arm_cable_row: {
    cam: [58, 8, 4.2, 1, .3], front: 24, tempo: [1.2, .6, 2, .3], phases: ['Pull your elbow back', 'Reach forward slowly'],
    build(g) { const s = station(g, 1.3, 1.12), h = dHandles(g, [0]); return (f) => s.pull(h(f, 0, s.at), .165); },
    // split stance, chest square to the machine; the elbow brushes the ribs and the trunk does not turn
    pose: (p) => ({ hip: [0, .9, -.1], tilt: 8, flex: 0, head: 0, arm: { fwd: L(14, -10, p), at: [L(.17, .215, p), L(1.2, 1.12, p), L(.685, .135, p)], axis: [0, -1, L(-.1, .1, p)], pole: [.25, -1, L(-.2, -.6, p)] }, armR: HIPS, leg: { ...onBall(.13, -.3, 24), yaw: 6 }, legR: { at: [.13, .085, .14], yaw: 5 } }),
  },
  db_shrug: {
    cam: [30, 7, 3.6, 1], side: 90, tempo: [1.1, .8, 1.8, .3], phases: ['Lift your shoulders straight up', 'Lower it slowly'],
    build: pair,
    // straight up and down: the arms hang long like ropes, the shoulders do not roll and the neck stays tall
    pose: (p) => ({ hip: [0, .95, 0], tilt: 2, flex: 0, head: 0, arm: { up: L(-3, 22, p), u: [.19, -1, .01], f: [.08, -1, .07], axis: [0, 0, -1], pole: [0, 0, -1] }, leg: { at: [.14, .085, 0], yaw: 8 } }),
  },
  one_arm_pulldown: {
    cam: [142, 12, 3.75, 1.2], front: 35, tempo: [1.1, .5, 1.9, .3], phases: ['Pull your elbow down', 'Let it up slowly'],
    build(g) { const pull = pulldown(g), h = dHandles(g, [0]), top = V(0, 2.08, .02); return (f) => pull(h(f, 0, top), f.handles[0].p.y); },
    // one side at a time: the elbow goes down to the side, the chest keeps facing forward
    pose: (p) => ({ hip: [0, .6, -.05], tilt: L(-2, -8, p), flex: L(2, -5, p), side: L(3, -7, p), head: L(-10, -6, p), arm: { up: L(17, -4, p), at: [L(.13, .24, p), L(1.728, 1.06, p), L(.11, .23, p) + .2 * p * (1 - p)], axis: [L(0, .1, p), L(.1, .2, p), 1], pole: [L(.7, .45, p), L(-.4, -1, p), L(.5, -.7, p)] }, armR: { at: [.17, .74, .27], axis: [1, 0, .15], pole: [.6, -1, -.8], curl: .2 }, leg: { at: [.17, .085, .38], yaw: 8, pole: [.1, 1, .6] } }),
  },
  row_machine: {
    cam: [62, 8, 3.9, .95, .15], front: 24, tempo: [1.2, 1, 2, .3], phases: ['Pull your elbows back', 'Reach forward slowly'],
    build(g) {
      const m = frameMat(), s = box(.38, .07, .4, pad(), .03), r = rack(g, .98, 1.95), hold = grips(g, .15), turn = lever(g, ROW, RR, { back: .98 }), at = backPad(g, SEAT, 4, { mid: .33, len: .34, w: .26, z: .2, t: .07 }); s.position.set(0, .427, .06);
      g.add(s, tube([0, .4, .05], [0, .03, .05], .07, m), tube([0, .03, -.15], [0, .03, .98], .07, m), tube([-.22, .03, -.15], [.22, .03, -.15], .06, m), tube(at(.33, .01), [0, .9, .98], .05, m), tube([-.26, .12, .62], [.26, .12, .62], .035, m), tube([0, .12, .62], [0, .03, .62], .05, m));
      return (f) => { const h = f.handles[0].p; hold(f); turn(h.y, h.z); r.lift((.762 - h.z) * .69); };
    },
    // the chest stays on the pad; the shoulder blades reach forward, then squeeze together
    pose: (p) => { const z = L(.762, .265, p); return { hip: SEAT, tilt: 4, flex: 0, head: 0, arm: { fwd: L(13, -12, p), at: [L(.215, .235, p), ROW[0] - Math.sqrt(RR * RR - (z - ROW[1]) ** 2), z], axis: [0, -1, 0], pole: [L(.4, .35, p), -1, L(-.3, -.6, p)] }, leg: { at: [.2, .085, .45], yaw: 10, pole: [.16, 1, .5] } }; },
  },
  reverse_pec_deck: {
    cam: [150, 14, 3.9, 1.0, .1], front: 24, tempo: [1.4, .8, 2.3, .3], phases: ['Open your arms', 'Return slowly'],
    build(g) {
      const m = frameMat(), r = rack(g, .86), hold = grips(g, .15), s = box(.36, .07, .4, pad(), .03), at = backPad(g, SEAT, 3, { mid: .34, len: .46, w: .26, z: .2, t: .08 }), [ax, ay, az] = REAR; s.position.set(0, .427, .05);
      const arms = [1, -1].map((s) => { const a = new THREE.Group(), hub = cyl(.05, .08, dark()); a.position.set(s * ax, 1.75, az); a.add(hub, tube([0, 0, 0], [REAR_R, 0, 0], .045, m), tube([REAR_R, .02, 0], [REAR_R, ay - 1.75 + .08, 0], .032, m)); g.add(a, tube([s * ax, 1.81, az], [s * ax, 1.81, .86], .055, m)); return a; });
      g.add(s, tube([0, .4, .05], [0, .03, .05], .07, m), tube([-.22, .03, -.1], [.22, .03, -.1], .06, m), tube([0, .03, -.1], [0, .03, .86], .07, m), tube(at(.34, .01), [0, .9, .86], .05, m));
      return (f) => { const h = f.handles[0].p, a = Math.atan2(h.z - az, h.x - ax); hold(f); arms[0].rotation.y = -a; arms[1].rotation.y = Math.PI + a; r.lift((96 - a / rad) / 96 * .3); };
    },
    // chest on the pad, arms level with the shoulders; stop when the arms are in line with the body
    pose: (p) => { const a = L(94, -1, p), [ax, ay, az] = REAR; return { hip: SEAT, tilt: 3, flex: 0, head: 0, arm: { fwd: L(4, -6, p), at: [ax + cos(a) * REAR_R, ay, az + sin(a) * REAR_R], axis: [0, -1, 0], pole: [sin(a), -.35, -cos(a)] }, leg: { at: [.22, .085, .42], yaw: 12, pole: [.18, 1, .5] } }; },
  },
  back_extension: {
    cam: [70, 8, 4, .8, .1], back: 140, front: 24, tempo: [1.5, .5, 2.4, .2], phases: ['Rise to a straight line', 'Lower slowly'],
    build(g) {
      const m = frameMat(), k = (d, n) => [0, .3 + d * .707 - n * .707, -.56 + d * .707 + n * .707], q = (o, d, n, x = 0) => { o.position.set(x, ...k(d, n).slice(1)); o.quaternion.setFromAxisAngle(V(1, 0, 0), Math.PI / 4); g.add(o); return o; };
      for (const x of [-.12, .12]) q(box(.17, .25, .09, pad(), .035), .70, .172, x); q(box(.44, .025, .32, dark(), .008), -.1, .06); const c = cyl(.05, .42, pad()); c.rotation.z = Math.PI / 2; c.position.set(0, ...k(.1, -.105).slice(1)); g.add(c);
      g.add(tube(k(-.12, .2), k(.66, .23), .06, m), tube(k(.6, .21), [0, .03, .3], .06, m), tube(k(-.1, .1), [0, .03, -.52], .06, m), tube([0, .03, -.75], [0, .03, .42], .07, m), tube([-.26, .03, -.75], [.26, .03, -.75], .06, m), tube([-.26, .03, .42], [.26, .03, .42], .06, m), tube(k(-.1, -.12), k(.1, -.17), .035, m), tube(k(.1, -.17), k(.1, -.12), .03, m)); return () => {};
    },
    // the pad ends at the hip crease, so the body hinges at the hips; the back stays flat and never arches at the top
    pose: (p) => { const t = L(108, 45, p); return { hip: hipFrom(.915, .055, t), tilt: t, flex: 0, head: t - 6, arm: { inChest: true, at: [-.115, .53, .155], axis: [-.35, -1, 0], pole: [.5, -1, .3], curl: .1 }, armR: { inChest: true, at: [-.115, .475, .175], axis: [-.35, -1, 0], pole: [.5, -1, .3], curl: .1 }, leg: { at: [.12, .3, -.56], yaw: 4, pitch: 45, pole: [.05, -.7, .7] } }; },
  },
  // ── shoulders ──
  landmine_press: {
    cam: [52, 8, 4.7, .74, .5], front: 20, tempo: [1.3, .4, 2.2, .3], phases: ['Press up and forward', 'Lower it slowly'],
    build(g) {
      const b = new THREE.Group(), P = [.06, 1.62], base = box(.3, .03, .26, dark(), .008), post = cyl(.035, .06, dark()), w = cyl(.13, .045, dark()), rod = cyl(.0145, 1.42, steel()), sleeve = cyl(.025, .4, steel()), col = cyl(.036, .02, steel()); base.position.set(.16, .015, P[1]); post.position.set(.16, .045, P[1]);
      rod.position.y = .71; sleeve.position.y = 1.56; w.position.y = 1.45; col.position.y = 1.41; b.add(rod, sleeve, w, col); b.position.set(.16, ...P); g.add(b, base, post); mat2(g);
      return (f) => { const h = f.handles[0].p; b.quaternion.setFromUnitVectors(V(0, 1, 0), h.clone().sub(b.position).normalize()); };
    },
    // the pressing arm is on the side of the kneeling leg; ribs down, no leaning back, the arm goes forward and up
    pose: (p) => { const y = L(.985, 1.39, p), z = 1.62 - Math.sqrt(1.66 ** 2 - (y - .06) ** 2); return { hip: [0, .5, -.02], tilt: L(3, 9, p), flex: 0, head: 0, arm: { up: L(0, 9, p), fwd: L(0, 12, p), at: [L(.24, .16, p), y, z], axis: [0, .06 - y, 1.62 - z], pole: [L(.45, .7, p), -1, -.3] }, armR: HIPS, leg: { ...onBall(.12, -.37, 62), yaw: 2, pole: [0, -.3, 1] }, legR: { at: [.13, .085, .44], yaw: 4, pole: [.06, 1, .4] } }; },
  },
  cable_lateral: {
    cam: [16, 7, 4.3, .98], tempo: [1.3, .4, 2.3, .3], phases: ['Raise to the side', 'Lower it slowly'],
    build(g) { const st = stationAt(g, -.68, .14, -90, .16), h = dHandles(g, [0]); return (f) => st.pull(h(f, 0, st.at), .66); },
    // the pulley is beside the other leg and the cable crosses in front; soft elbow, stop at shoulder height
    pose: (p) => { const a = L(-4, 85, p), b = L(-14, 78, p), k = L(30, 16, p); return { hip: [0, .951, 0], tilt: 2, flex: 0, side: L(0, 2, p), head: 0, arm: { up: L(0, 7, p), u: [sin(a) * cos(k) + L(.1, 0, p), -cos(a), L(.12, sin(a) * sin(k), p)], f: [sin(b) * cos(k), -cos(b), L(.32, sin(b) * sin(k * 1.4), p)], pole: [0, 0, -1], axis: [L(-.2, .3, p), L(0, -.35, p), -1] }, armR: { at: [.68, 1.14, -.06], axis: [0, -1, 0], pole: [.3, -1, -.3] }, leg: STAND }; },
  },
  lateral_machine: {
    cam: [28, 8, 3.8, .98], tempo: [1.3, .6, 2.2, .3], phases: ['Raise your elbows', 'Lower it slowly'],
    build(g) {
      const m = frameMat(), at = seat(g, SEAT, -5), r = rack(g, -.6), hold = grips(g, .13), arms = [1, -1].map((s) => { const a = new THREE.Group(), p = box(.055, .17, .15, pad(), .025), hub = cyl(.045, .08, dark()); hub.rotation.x = Math.PI / 2; hub.position.z = -.3; p.position.set(s * .085, -.2, .02); a.add(p, hub, tube([0, 0, -.27], [s * .12, -.2, -.27], .04, m), tube([s * .12, -.2, -.27], [s * .12, -.2, .02], .035, m), tube([s * .12, -.2, .02], [s * .12, -.2, .22], .028, m), tube([s * .12, -.2, .22], [0, -.25, .22], .024, m)); g.add(a); return a; });
      g.add(tube([-.215, 1.045, -.34], [.215, 1.045, -.34], .05, m), tube([-.215, 1.045, -.34], [-.2, 1.045, -.6], .05, m), tube([.215, 1.045, -.34], [.2, 1.045, -.6], .05, m), tube(at(.45, .01), [0, 1, -.6], .045, m), tube([0, .03, .2], [0, .03, -.6], .07, m));
      return (f) => { const s = f.pw['arm1.L'], a = Math.atan2(f.pw['fore1.L'].x - s.x, s.y - f.pw['fore1.L'].y); arms[0].position.set(s.x, s.y, 0); arms[1].position.set(-s.x, s.y, 0); arms[0].rotation.z = a; arms[1].rotation.z = -a; hold(f); r.lift((a / rad - 14) / 74 * .3); };
    },
    // the pads lie on the outside of the upper arms; the elbows lead, the hands do no work
    pose: (p) => { const a = L(14, 86, p); return { hip: SEAT, tilt: -5, flex: 0, head: 0, arm: { up: L(0, 6, p), u: [sin(a), -cos(a), .04], f: [L(-.12, -.05, p), L(-.05, .02, p), 1], axis: [sin(a), -cos(a), 0], pole: [0, -1, -.2], curl: .7 }, leg: FEET }; },
  },
  cable_ext_rotation: {
    cam: [14, 14, 4.5, 1.05], tempo: [1.5, .7, 2.4, .3], phases: ['Turn your forearm out', 'Return slowly'],
    build(g) { const st = stationAt(g, -1.0, .2, -90, 1.12), h = dHandles(g, [0]), t = cyl(.036, .2, new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: .95 })); t.rotation.x = Math.PI / 2; g.add(t); return (f) => { const e = f.pw['fore1.L']; t.position.set(e.x - .072, e.y + .05, e.z + .01); st.pull(h(f, 0, st.at), .72); }; },
    // a rolled towel keeps the elbow at the side; only the forearm turns, the elbow stays bent at 90°
    pose: (p) => { const a = L(-52, 38, p); return { hip: [0, .951, 0], tilt: 0, flex: 0, head: 0, arm: { u: [.26, -1, .02], f: [sin(a), 0, cos(a)], axis: [0, -1, 0], pole: [.4, 0, -1] }, armR: HIPS, leg: STAND }; },
  },
  // ── arms ──
  ez_curl: {
    cam: [36, 6, 3.6, .92], tempo: [1.3, .4, 2.2, .3], phases: ['Curl up', 'Lower it slowly'],
    build: (g) => bar(g, { len: .84, ez: 24, disc: .1 }),
    // hands on the angled part of the bar; the elbows stay beside the ribs and the body does not swing
    pose: (p) => { const a = L(24, 128, p), t = 24; return { hip: [0, .951, 0], tilt: L(1, -1, p), flex: 0, head: 0, arm: { u: [-.02, -1, L(.2, .13, p)], f: [-.3, -cos(a), sin(a)], pole: [.1, 0, -1], axis: [-cos(t), -sin(t) * sin(a), -sin(t) * cos(a)] }, leg: STAND }; },
  },
  rope_hammer_curl: {
    cam: [54, 6, 4.1, .98, .15], front: 42, tempo: [1.3, .4, 2.2, .3], phases: ['Curl up', 'Lower it slowly'],
    build(g) { const st = station(g, .74, .16, .16), ends = ropeEnds(g, -1, .24); return (f) => st.pull(ends(f, st.at), .42); },
    // thumbs stay on top; only the elbows bend
    pose: (p) => { const a = L(26, 122, p); return { hip: [0, .945, -.1], tilt: L(4, 1, p), flex: 0, head: 0, arm: { u: [.06, -1, L(.19, .12, p)], f: [-.3, -cos(a), sin(a)], pole: [.1, 0, -1], axis: [L(.1, .2, p), -sin(a), -cos(a)] }, leg: { at: [.14, .085, -.06], yaw: 8 } }; },
  },
  machine_curl: {
    cam: [52, 10, 3.6, .85, .15], front: 24, tempo: [1.4, .5, 2.4, .3], phases: ['Curl up', 'Lower it slowly'],
    build(g) {
      const m = frameMat(), s = box(.36, .07, .36, pad(), .03), top = box(.52, .3, .055, pad(), .022), turn = elbowMachine(g, .98), b = bar(g, { len: .7, ez: 14, r: .015 }); s.position.set(0, .435, -.02);
      g.add(s, top, tube([0, .4, 0], [0, .03, 0], .07, m), tube([0, .03, -.15], [0, .03, .98], .07, m), tube([-.22, .03, -.15], [.22, .03, -.15], .06, m), tube([0, .74, .26], [0, .03, .42], .06, m));
      return (f) => { const A = f.pw['arm1.L'], E = f.pw['fore1.L'], u = E.clone().sub(A).setX(0).normalize(), n = V(0, u.z, -u.y); if (n.y < 0) n.negate(); const c = A.clone().lerp(E, .74).setX(0).addScaledVector(n, -.076); top.position.copy(c); top.quaternion.setFromUnitVectors(V(0, -1, 0), u);
        const h = b(f); turn(f, h.y, h.z, [64, 172]); };
    },
    // armpits over the edge of the pad, upper arms flat on it, elbows in line with the axle; the arms never snap straight
    pose: (p) => { const a = L(64, 172, p), t = 14; return { hip: [0, .57, -.02], tilt: 6, flex: 6, head: 4, arm: { fwd: 12, up: 3, u: [-.06, -.72, .72], f: [-.06, -cos(a), sin(a)], axis: [-cos(t), -sin(t) * sin(a), -sin(t) * cos(a)], pole: [0, -1, -1] }, leg: { at: [.22, .085, .38], yaw: 12, pole: [.2, 1, .5] } }; },
  },
  cable_curl: {
    cam: [54, 6, 4.1, .98, .15], front: 42, tempo: [1.3, .4, 2.2, .3], phases: ['Curl up', 'Lower it slowly'],
    build(g) { const st = station(g, .74, .16, .16), b = bar(g, { len: .5, ez: 20 }); return (f) => { const c = b(f), to = st.at.clone().sub(c).normalize(); st.pull(c.addScaledVector(to, .012), .5); }; },
    // elbows beside the ribs, body still; the cable keeps pulling, so there is no rest at the bottom
    pose: (p) => { const a = L(26, 124, p), t = 20; return { hip: [0, .945, -.1], tilt: L(3, 0, p), flex: 0, head: 0, arm: { u: [-.02, -1, L(.2, .13, p)], f: [-.3, -cos(a), sin(a)], pole: [.1, 0, -1], axis: [-cos(t), -sin(t) * sin(a), -sin(t) * cos(a)] }, leg: { at: [.14, .085, -.06], yaw: 8 } }; },
  },
  concentration_curl: {
    cam: [28, 8, 3.2, .62, .15], tempo: [1.3, .8, 2.2, .3], phases: ['Curl up', 'Lower it slowly'],
    build(g) { const b = bench(.45, 1.1); b.rotation.y = Math.PI / 2; b.position.z = -.04; g.add(b); return one(g); },
    // the elbow rests on the inner thigh and stays there; the back is flat and leans from the hips
    pose: (p) => { const a = L(6, 118, p); return { hip: [0, .54, -.02], tilt: 40, flex: 8, head: 22, arm: { u: [-.3, -1, .1], f: [L(.1, -.12, p), -cos(a), sin(a)], axis: [-1, L(0, -.3, p), L(-.4, 0, p)], pole: [.2, 0, -1] }, armR: { at: [.445, .56, .4], axis: [0, .25, -1], pole: [1, .2, -.5], curl: .25 }, leg: { at: [.33, .085, .4], yaw: 30, pole: [.42, 1, .5] } }; },
  },
  vbar_pushdown: {
    cam: [58, 6, 4.2, 1.06, .15], front: 46, tempo: [1.2, .6, 2, .3], phases: ['Push down', 'Return slowly'],
    build(g) { const st = station(g, .62, 2.05, .17), t = [0, 1].map(() => { const c = cyl(.015, 1, dark()); g.add(c); return c; }), k = cyl(.02, .05, steel()); g.add(k); return (f) => { const e = f.handles.map((h) => { const x = V(1, 0, 0).applyQuaternion(h.q); return [h.p.clone().addScaledVector(x, .06), h.p.clone().addScaledVector(x, -.09)]; }), top = e[0][1].clone().add(e[1][1]).multiplyScalar(.5); t.forEach((c, i) => { const [a] = e[i]; c.position.copy(a).add(top).multiplyScalar(.5); c.scale.y = a.distanceTo(top); c.quaternion.setFromUnitVectors(V(0, 1, 0), top.clone().sub(a).normalize()); }); const to = st.at.clone().sub(top).normalize(); k.position.copy(top).addScaledVector(to, .015); k.quaternion.setFromUnitVectors(V(0, 1, 0), to); st.pull(top.addScaledVector(to, .04), .66); }; },
    // elbows pinned to the ribs, wrists straight, the whole hand pushes; the arms finish long but not locked
    pose: (p) => { const a = L(102, 20, p), t = 48; return { hip: [0, .945, -.1], tilt: 7, flex: 0, head: 4, arm: { u: [.05, -1, L(0, .06, p)], f: [L(-.42, -.3, p), -cos(a), sin(a)], axis: [cos(t), -sin(t) * sin(a), -sin(t) * cos(a)], pole: [.1, 0, -1] }, leg: { at: [.14, .085, -.05], yaw: 8 } }; },
  },
  triceps_machine: {
    cam: [52, 10, 3.6, .88, .12], front: 24, tempo: [1.3, .6, 2.2, .3], phases: ['Straighten your arms', 'Return slowly'],
    build(g) {
      const m = frameMat(), at = seat(g, SEAT, -4), top = box(.52, .2, .055, pad(), .022), turn = elbowMachine(g, -.6, true), hold = grips(g, .14); g.add(top, tube([.32, .3, .32], [.32, .8, .32], .045, m), tube([-.32, .3, .32], [-.32, .8, .32], .045, m), tube([-.32, .3, .32], [.32, .3, .32], .045, m), tube([0, .3, .32], [0, .03, .3], .05, m), tube([0, .03, .3], [0, .03, -.6], .07, m), tube(at(.45, .01), [0, 1, -.6], .045, m));
      return (f) => { const A = f.pw['arm1.L'], E = f.pw['fore1.L'], u = E.clone().sub(A).setX(0).normalize(), n = V(0, u.z, -u.y); top.position.copy(A).lerp(E, .78).setX(0).addScaledVector(n, -.076); top.quaternion.setFromUnitVectors(V(0, -1, 0), u);
        const h = f.handles[0].p; turn(f, h.y, h.z, [158, 70]); hold(f); };
    },
    // upper arms flat on the pad, elbows in line with the axle; only the forearms move
    pose: (p) => { const a = L(158, 70, p); return { hip: SEAT, tilt: -4, flex: 0, head: 0, arm: { fwd: 12, u: [-.04, -.56, .83], f: [0, -cos(a), sin(a)], axis: [0, -sin(a), -cos(a)], pole: [.1, -1, -.6] }, leg: FEET }; },
  },
  db_kickback: {
    cam: [64, 10, 3.9, .74, .1], back: 140, tempo: [1.2, .8, 2, .3], phases: ['Straighten your arm', 'Bend slowly'],
    build(g) { const b = bench(.45, 1.15); b.position.set(-.16, 0, .22); g.add(b); return one(g); },
    // one knee and the fist on the bench, flat back; the upper arm stays level beside the ribs and only the elbow moves
    pose: (p) => { const a = L(-4, 80, p); return { hip: [0, .972, -.14], tilt: 78, flex: 0, head: 66, arm: { u: [.11, -.02, -1], f: [.02, -cos(a), -sin(a)], axis: [0, sin(a), -cos(a)], pole: [0, 1, 0] }, armR: { at: [.17, .478, .36], axis: [.3, 0, -1], pole: [.6, 0, -1], curl: 1.25 }, leg: { at: [.19, .085, -.16], yaw: 6 }, legR: { at: [.15, .505, -.54], yaw: 0, pitch: 85, pole: [0, -.4, 1] } }; },
  },
  single_arm_pushdown: {
    cam: [58, 6, 4.2, 1.06, .15], front: 46, tempo: [1.2, .6, 2, .3], phases: ['Push down', 'Return slowly'],
    build(g) { const st = station(g, .62, 2.05, .17), h = dHandles(g, [0]); return (f) => st.pull(h(f, 0, st.at), .72); },
    // the elbow stays beside the ribs; the arm finishes straight next to the hip
    pose: (p) => { const a = L(100, 16, p); return { hip: [-.09, .945, -.1], tilt: 7, flex: 0, head: 4, arm: { u: [.07, -1, L(-.02, .04, p)], f: [L(-.2, .04, p), -cos(a), sin(a)], axis: [.8, -.6 * sin(a), -.6 * cos(a)], pole: [.1, 0, -1] }, armR: HIPS, leg: { at: [.05, .085, -.05], yaw: 8 }, legR: { at: [.23, .085, -.05], yaw: 8 } }; },
  },
};
/** A folded mat under the knee. */
function mat2(g) { const b = box(.36, .03, .5, pad(), .01); b.position.set(.12, .015, -.16); g.add(b); }
