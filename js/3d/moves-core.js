// 3D movements: core. See moves.js for the format. Moves with `loop` take turns or are held still.
import { THREE, V, lerp as L, dumbbell, bench, box, tube, cyl, pad, dark, frameMat, rack, station, stationAt, ropeEnds, grips, dHandles, backPad, seat, mat } from './figure.js';
import { rad, onBall, SEAT, FEET, HIPS, both, alt, gait, track, jointOf } from './kit.js';

const sin = (a) => Math.sin(a * rad), cos = (a) => Math.cos(a * rad);
const onMat = (z = 0, len = 1.85) => (g) => { mat(g, z, len); return () => {}; };
const BACK = { hip: [0, .078, 0], tilt: -88, flex: -5, head: -97 }; // lying on the back, on the mat
const FISTS = { u: [.02, -1, 0], f: [-.5, .08, .87], axis: [0, -1, 0], pole: [0, 0, -1] }; // forearms on the floor
const UNDER = { at: [.1, .036, .06], axis: [1, 0, 0], pole: [1, .35, 0], curl: .05 }; // hands under the hips, palms down
const breath = (p) => Math.sin(p * 2 * Math.PI);
/** Forearm plank: the shoulders are above the elbows, tilt sets how far the body slopes. */
function plank(p, tilt, knees) {
  const ys = .318, c = cos(tilt), s = sin(tilt), hip = [0, ys - .46 * c + .075 * s, .5 - .46 * s - .075 * c], [jy, jz] = jointOf(hip, tilt), ay = jy - .874 * c, az = jz - .874 * s, kz = jz - .433 * s;
  return { hip, tilt, flex: breath(p) * .8, head: tilt - 6, arm: FISTS, leg: knees ? { ...onBall(.1, kz - .4, 64, .016), pole: [0, -.4, 1] } : { at: [.1, ay, az], pitch: 72, toe: 72, pole: [0, -.3, 1] } };
}
/** Side plank on the right forearm. a: how far the body is rolled, y: height of the hip origin. */
const sidePlank = (a, y, x, leg) => (p) => ({ hip: [x, y, 0], roll: a, side: breath(p) * .6, head: null, arm: HIPS, armR: { u: [0, -1, .02], f: [0, .09, 1], axis: [0, -1, 0], pole: [0, 0, -1] }, leg: { ...leg, out: -3.5 }, legR: { ...leg, out: -3.5 } });
/** Pallof family: the cable comes from the left at chest height. */
function pallof(g) { const st = stationAt(g, 1.0, .34, 90, 1.25), h = dHandles(g, [0], .2); return (f) => st.pull(h(f, 0, st.at, .042), .75); }
const CRUNCH = { axle: [.8, .01], turn: [-4, 42] }; // ab crunch machine: axle beside the waist, turn of the lever
const SOFT = { at: [.19, .085, 0], yaw: 8, pole: [.2, 0, 1] };

export const CORE = {
  dead_bug: {
    cam: [58, 20, 4.3, .3, -.08], front: 32, loop: 9, phases: ['Reach out slowly', 'Come back', 'Other side', 'Come back'],
    build: onMat(0, 2),
    // opposite arm and leg; the lower back stays on the mat, so the leg stops before it touches the floor
    pose(p) { const { side, k } = alt(p), arm = (r) => { const b = L(0, 74, r); return { u: [.06, cos(b), -sin(b)], f: [0, cos(b), -sin(b)], axis: [0, -sin(b), -cos(b)], pole: [1, 0, 0], curl: .3 }; }, leg = (r) => ({ hip: L(90, 14, r), knee: L(90, 8, r), out: 1, ankle: -6 }), m = side ? [k, 0] : [0, k]; return { ...BACK, arm: arm(m[0]), armR: arm(m[1]), leg: leg(m[1]), legR: leg(m[0]) }; },
  },
  plank: {
    cam: [64, 12, 4.1, .3, -.1], back: 140, loop: 4, phases: ['Hold and keep breathing'], build: onMat(-.05, 1.95),
    pose: (p) => plank(p, 84),
  },
  plank_knees: {
    cam: [64, 12, 3.8, .3, .05], back: 140, loop: 4, phases: ['Hold and keep breathing'], build: onMat(.05, 1.7),
    pose: (p) => plank(p, 74, true),
  },
  side_plank: {
    cam: [24, 12, 4.1, .36], loop: 4, phases: ['Hold and keep breathing'], build(g) { const m = new THREE.Group(); mat(m, 0, 1.95); m.rotation.y = Math.PI / 2; m.position.set(.07, 0, .1); g.add(m); return () => {}; },
    // elbow under the shoulder, hips high: one straight line from head to feet
    pose: sidePlank(74, .386, -.13, { hip: 0, knee: 0 }),
  },
  side_plank_knees: {
    cam: [24, 12, 3.4, .32], loop: 4, phases: ['Hold and keep breathing'], build(g) { const m = new THREE.Group(); mat(m, 0, 1.6); m.rotation.y = Math.PI / 2; m.position.set(0, 0, .02); g.add(m); return () => {}; },
    pose: sidePlank(69, .347, 0, { hip: 0, knee: 86, ankle: 20 }),
  },
  ab_crunch_machine: {
    cam: [54, 8, 3.7, .84], tempo: [1.5, .5, 2.3, .3], phases: ['Curl your ribs down', 'Return slowly'],
    build(g) {
      const m = frameMat(), at = seat(g, SEAT, -5, { len: .5, mid: .2 }), r = rack(g, -.62, 1.85), hold = grips(g, .13), a = new THREE.Group(), roll = cyl(.05, .44, pad()), P = CRUNCH.axle; roll.rotation.z = Math.PI / 2; roll.position.set(0, .2, .585); a.position.set(0, ...P);
      for (const s of [1, -1]) { const hub = cyl(.045, .06, dark()); hub.rotation.z = Math.PI / 2; hub.position.x = s * .31; a.add(hub, tube([s * .31, 0, 0], [s * .31, .5, 0], .04, m), tube([s * .31, .5, 0], [s * .2, .5, .06], .03, m), tube([s * .2, .5, .06], [s * .165, .42, .17], .024, m)); g.add(tube([s * .31, ...P], [s * .31, .42, 0], .045, m), tube([s * .31, .42, 0], [0, .4, 0], .045, m)); }
      a.add(tube([-.31, .5, 0], [.31, .5, 0], .035, m)); g.add(a, roll, tube([0, .2, .585], [0, .03, .5], .04, m), tube([0, .03, .5], [0, .03, -.62], .07, m), tube(at(.35, .01), [0, .87, -.62], .045, m));
      return (f) => { a.rotation.x = L(...CRUNCH.turn, f.p) * rad; hold(f); r.lift(f.p * .26); };
    },
    // only the spine curls: the hips and lower back stay on the seat, the hands just hold on
    pose: (p) => { const a = L(...CRUNCH.turn, p), [y, z] = CRUNCH.axle, h = [.375, .19]; return { p, hip: SEAT, tilt: L(-5, 0, p), flex: L(0, 46, p), head: L(0, 34, p), arm: { at: [.165, y + h[0] * cos(a) - h[1] * sin(a), z + h[0] * sin(a) + h[1] * cos(a)], axis: [0, -cos(a - 24), -sin(a - 24)], pole: [.5, -1, .3], curl: .9 }, leg: FEET }; },
  },
  reverse_crunch: {
    cam: [58, 14, 3.7, .68, -.1], front: 32, tempo: [1.3, .5, 2.2, .3], phases: ['Roll your hips up', 'Lower it slowly'],
    build(g) { const b = bench(.45, 1.4); b.position.z = -.38; g.add(b); return () => {}; },
    // knees stay bent at 90°; the pelvis curls off the bench, the upper back stays down, no swinging
    pose: (p) => ({ chestAt: [0, .565, -.3], tilt: L(-88, -124, p), flex: L(-4, 34, p), head: -98, arm: { at: [.165, .425, -.86], axis: [0, 0, -1], pole: [.8, 1, -.3] }, leg: { hip: L(88, 104, p), knee: L(90, 100, p), out: 1, ankle: 8 } }),
  },
  cable_crunch: {
    cam: [62, 8, 4.3, .92, .2], back: 145, front: 38, tempo: [1.5, .5, 2.2, .3], phases: ['Curl your ribs to your hips', 'Return slowly'],
    build(g) { const st = station(g, .98, 2.05, .16), ends = ropeEnds(g, -1, .24), k = box(.5, .035, .62, pad(), .012); k.position.set(0, .0175, -.12); g.add(k); return (f) => st.pull(ends(f, st.at), .5); },
    // the hips stay where they are; the hands stay beside the head and only the spine rounds
    pose: (p) => ({ hip: [0, .52, -.13], tilt: L(16, 20, p), flex: L(0, 68, p), head: L(10, 70, p), arm: { inChest: true, at: [.115, .81, .17], axis: [-.15, .35, 1], pole: [.45, -1, .25] }, leg: { ...onBall(.12, -.42, 64, .035), yaw: 2, pole: [0, -.3, 1] } }),
  },
  captain_knee_raise: {
    cam: [52, 8, 4.2, 1.06, .05], tempo: [1.4, .5, 2.2, .3], phases: ['Raise your knees', 'Lower it slowly'],
    build(g) {
      const m = frameMat(), hip = [0, 1.13, 0], at = backPad(g, hip, 0, { mid: .22, len: .62, w: .3 }), hold = grips(g, .15);
      for (const x of [-.26, .26]) { const p = box(.12, .05, .32, pad(), .02); p.position.set(x, 1.27, .13); g.add(p, tube([x, 1.225, -.28], [x, 1.225, .34], .05, m), tube([x, 1.225, .33], [x, 1.33, .36], .028, m), tube([x, .03, -.28], [x, 1.7, -.28], .06, m), tube([x, .03, -.5], [x, .03, .42], .06, m), tube([x, .03, .3], [x, .22, .3], .04, m), box(.001, .001, .001, m)); const s = box(.14, .03, .2, dark(), .008); s.position.set(x, .22, .26); g.add(s); }
      g.add(tube([-.26, 1.7, -.28], [.26, 1.7, -.28], .06, m), tube([-.26, .03, -.5], [.26, .03, -.5], .06, m), tube([-.26, 1.35, -.28], [.26, 1.35, -.28], .05, m), tube(at(.24, .01), [0, 1.35, -.28], .05, m)); return hold;
    },
    // shoulders down, back on the pad; the thighs come up to hip height without swinging
    pose: (p) => ({ hip: [0, 1.13, 0], tilt: L(0, -7, p), flex: L(0, 7, p), head: 0, arm: { up: 2, u: [.17, -1, -.02], f: [0, .02, 1], axis: [0, -1, 0], pole: [0, 0, -1] }, leg: { hip: L(3, 86, p), knee: L(8, 92, p), out: 0, ankle: L(20, 8, p) } }),
  },
  pallof_hold: {
    cam: [14, 9, 4.5, 1.02, .1], side: -90, loop: 4, phases: ['Hold and keep breathing'], build: pallof,
    pose: (p) => ({ hip: [0, .94, 0], tilt: 3, flex: 0, head: 0, ...both([0, 1.27, .625 + breath(p) * .002], [0, -1, 0], { pole: [.8, -1, 0] }), leg: SOFT }),
  },
  pallof_press: {
    cam: [14, 9, 4.5, 1.02, .1], side: -90, tempo: [1.5, 1, 1.7, .4], phases: ['Press straight out', 'Bring it back slowly'], build: pallof,
    // the cable pulls to the side, the body does not turn: hips and shoulders keep facing forward
    pose: (p) => ({ hip: [0, .94, 0], tilt: 3, flex: 0, head: 0, ...both([0, L(1.25, 1.27, p), L(.27, .625, p)], [0, -1, 0], { pole: [.8, -1, L(-.2, 0, p)] }), leg: SOFT }),
  },
  pallof_rotation: {
    cam: [14, 12, 4.5, 1.02, .1], side: -90, tempo: [1.6, .5, 2, .3], phases: ['Turn away from the cable', 'Return slowly'], build: pallof,
    // arms stay long; the ribs turn, the hips and feet keep facing forward
    pose: (p) => { const a = L(0, 42, p); return { hip: [0, .94, 0], tilt: 3, flex: 0, turn: L(0, -5, p), twist: L(0, -36, p), head: 0, headTurn: L(0, -34, p), ...both([-sin(a) * .58, 1.27, .05 + cos(a) * .575], [0, -1, 0], { pole: [.8, -1, 0] }), leg: SOFT }; },
  },
  woodchop: {
    cam: [12, 9, 4.8, 1.04, .1], side: -90, tempo: [1.4, .4, 1.9, .3], phases: ['Pull down across your body', 'Return slowly'],
    build(g) { const st = stationAt(g, 1.12, .16, 90, 2.0), h = dHandles(g, [0], .2); return (f) => st.pull(h(f, 0, st.at, .042), .5); },
    // arms almost straight; hips and ribs turn together over the feet and the back heel comes up
    pose: (p) => { const a = L(48, -46, p), y = L(1.72, .8, p), r = L(.505, .52, p) + .09 * Math.sin(Math.PI * p), h = L(0, 34, p), tn = L(20, -24, p); return { hip: [L(.03, -.05, p), L(.92, .87, p), 0], tilt: L(0, 13, p), turn: tn, twist: L(20, -18, p), flex: 0, head: L(-6, 14, p), headTurn: L(34, -34, p), ...both([sin(a) * r, y, .06 + cos(a) * r], [L(-.35, .2, p), -1, L(.3, .5, p)], { pole: [.9, -.6, 0] }), leg: { ...onBall(.27, .1, h), yaw: L(16, -14, p), pole: [L(.25, -.1, p), 0, 1] }, legR: { at: [.25, .085, 0], yaw: 16, pole: [.3, 0, 1] } }; },
  },
  suitcase_carry: {
    cam: [40, 7, 3.9, .93], loop: 1.35, phases: ['Walk tall, without leaning'],
    build(g) { const d = dumbbell(1.2), t = track(g, 2 * .24 / .6); g.add(d); return (f) => { d.position.copy(f.handles[0].p); d.quaternion.copy(f.handles[0].q); t(f.p); }; },
    // short calm steps, shoulders level: the weight must not pull the body to the side
    pose: (p) => { const s = Math.cos(p * 2 * Math.PI); return { p, hip: [0, .93 + .009 * Math.cos(p * 4 * Math.PI + 2.4), 0], tilt: 2, turn: -3 * s, twist: 5 * s, flex: 0, head: 0, headTurn: 0, arm: { u: [.2, -1, .02 - .04 * s], f: [.08, -1, .06], axis: [0, 0, -1], pole: [0, 0, -1] }, armR: { u: [.16, -1, .02 + .24 * s], f: [.02, -1, .22 + .24 * s], axis: [0, 0, -1], pole: [0, 0, -1], curl: .5 }, leg: gait(p, .24), legR: gait(p + .5, .24) }; },
  },
  heel_taps: {
    cam: [46, 24, 3.4, .26], front: 32, loop: 3.6, phases: ['Reach to one heel', 'Reach to the other heel'], build: onMat(-.05),
    // the shoulders stay a little off the mat, the neck stays long; the ribs bend from side to side
    pose(p) { const { side, k } = alt(p), hand = (r) => ({ at: [L(.235, .19, r), L(.13, .115, r), L(.13, .27, r)], axis: [L(.5, .3, r), .6, -.2], pole: [1, .2, -.2], curl: .15 }), m = side ? [k, 0] : [0, k]; return { hip: [0, .08, 0], tilt: -86, flex: 27, side: (m[1] - m[0]) * 17, head: -58, arm: hand(m[0]), armR: hand(m[1]), leg: { at: [.15, .101, .345], yaw: 6, pole: [.06, 1, .4] } }; },
  },
  flutter_kicks: {
    cam: [62, 14, 3.9, .28, .1], front: 32, loop: .95, phases: ['Small kicks, lower back down'], build: onMat(.05, 2),
    // the legs stay straight and move from the hips, just high enough for the lower back to stay on the mat
    pose: (p) => { const s = breath(p) * 8; return { hip: [0, .104, 0], tilt: -94, flex: 0, head: -98, arm: UNDER, leg: { hip: 22 + s, knee: 4, ankle: 38 }, legR: { hip: 22 - s, knee: 4, ankle: 38 } }; },
  },
  lying_leg_raise: {
    cam: [62, 14, 3.9, .42, .1], front: 32, tempo: [1.5, .3, 3, .3], phases: ['Raise your legs', 'Lower slowly for 3 seconds'], build: onMat(.05, 2),
    // hands under the hips; the legs stop above the floor, before the lower back would lift
    pose: (p) => ({ hip: [0, .104, 0], tilt: -94, flex: 0, head: -98, arm: UNDER, leg: { hip: L(12, 90, p), knee: L(4, 7, p), ankle: L(30, 14, p) } }),
  },
  russian_twist: {
    cam: [28, 14, 3.4, .42, .1], front: 32, loop: 4.2, phases: ['Turn to one side', 'Turn to the other side'], build: onMat(.1, 1.7),
    // back long, chest tall; the ribs and shoulders turn, the knees stay still
    pose: (p) => { const a = breath(p) * 34, h = { inChest: true, pole: [1, -.7, -.1] }; return { hip: [0, .092, -.05], tilt: -34, flex: 6, twist: a, head: 0, headTurn: a * .8, arm: { ...h, at: [.02, .53, .27], axis: [.1, -1, .2] }, armR: { ...h, at: [-.005, .475, .285], axis: [.1, -1, .2] }, leg: { at: [.13, .1, .56], yaw: 5, pole: [.05, 1, .2] } }; },
  },
  bicycle_crunch: {
    cam: [52, 20, 3.7, .32, .05], front: 32, loop: 4, phases: ['Elbow to the opposite knee', 'Change sides slowly'], build: onMat(-.02, 1.9),
    // shoulders lifted, lower back down; the ribs turn, the hands only touch the head
    pose(p) { const a = breath(p), leg = (r) => ({ hip: L(22, 108, r), knee: L(8, 104, r), out: 0, ankle: 16 }), u = (1 + a) / 2, h = { inChest: true, at: [.125, .84, .035], axis: [-.25, .5, -1], pole: [1, -.1, -.05], curl: .3 }; return { hip: [0, .08, 0], tilt: -84, flex: 40, twist: a * 26, head: -46, headTurn: a * 20, arm: h, leg: leg(u), legR: leg(1 - u) }; },
  },
  db_side_bend: {
    cam: [16, 6, 3.7, .92], tempo: [1.8, .4, 1.5, .4], phases: ['Bend to the side', 'Come back up'],
    build(g) { const d = dumbbell(1.1); g.add(d); return (f) => { d.position.copy(f.handles[0].p); d.quaternion.copy(f.handles[0].q); }; },
    // straight to the side, no leaning forward and no twist; the hips stay in the middle
    pose: (p) => ({ hip: [L(0, -.02, p), .95, 0], tilt: 1, flex: 0, side: L(3, -27, p), head: 0, headTurn: 0, arm: { u: [.17, -1, 0], f: [.04, -1, .05], axis: [0, 0, -1], pole: [0, 0, -1] }, armR: HIPS, leg: { at: [.15, .085, 0], yaw: 8 } }),
  },
};
