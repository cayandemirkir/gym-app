// 3D movements: warm-up mobility and stretches. See moves.js for the format.
// A stretch with a right and a left side shows the LEFT side being stretched; the stage mirrors it for the right side.
import { THREE, lerp as L, box, tube, frameMat, dark, mat } from './figure.js';
import { rad, onBall, HIPS, alt, part, hipFrom } from './kit.js';

const sin = (a) => Math.sin(a * rad), cos = (a) => Math.cos(a * rad);
const breath = (p) => Math.sin(p * 2 * Math.PI);
const onMat = (z = 0, len = 1.85, w) => (g) => { mat(g, z, len, w); return () => {}; };
const none = () => () => {};
/** Mat across the room, for moves that lie on the side. */
const across = (g, x, z, len) => { const m = new THREE.Group(); mat(m, 0, len); m.rotation.y = Math.PI / 2; m.position.set(x, 0, z); g.add(m); };
/** The upright of a gym rack: something steady to hold or lean on. */
const post = (g, x, z, h = 1.95) => { const m = frameMat(); g.add(tube([x, .03, z], [x, h, z], .06, m), tube([x, .03, z - .3], [x, .03, z + .3], .07, m), tube([x - .16, .03, z], [x + .16, .03, z], .06, m)); };
const HOLD = [2, 4, 1.8, .6], INTO = ['Ease into the stretch and breathe', 'Come back slowly'];
const STAND = { at: [.12, .085, 0], yaw: 6 };
const HANG = { u: [.16, -1, 0], f: [.06, -1, .16], axis: [0, 0, -1], pole: [0, 0, -1], curl: .45 };
const BACK = { hip: [0, .078, 0], tilt: -88, flex: -5, head: -97 }; // lying on the back, on the mat
const SOLE = { at: [.11, .101, .4], yaw: 3, pole: [.04, 1, .3] }; // knee bent, foot flat on the mat
const PALM = (x, z, o) => ({ at: [x, -.004, z], fingers: [0, 0, 1], axis: [1, 0, 0], pole: [.25, .1, -1], curl: .02, ...o }); // open hand flat on the mat
const CLASP = { inChest: true, at: [.018, .43, .25], axis: [.1, -1, .2], pole: [1, -.75, -.1] }; // hands together in front of the chest
const WRAP = { fingers: [-.75, .1, .65], axis: [0, -1, 0], pole: [1, -.5, -.3], curl: .75 }; // hand around the back of a raised thigh
const TOP = { pitch: 172, toe: 0 }; // top of the foot on the mat, toes point back

export const STRETCH = {
  // ── warm-up: moving, never held at the end ──
  arm_circles: {
    cam: [34, 8, 4, 1.05], side: 90, loop: 9, phases: ['Circles forward', 'Circles backward'], build: none,
    // arms long at shoulder height, palms down; the ribs stay quiet
    pose(p) { const q = p < .5 ? p * 2 : 2 - p * 2, a = part(q, 0, 1) * 1080, r = .3 * Math.min(1, q * 6), d = [1, r * cos(a) + .02, r * sin(a) + .06]; return { hip: [0, .95, 0], tilt: 0, flex: 0, head: 0, arm: { up: 6 + 5 * r * cos(a), fwd: 6 * r * sin(a), u: d, f: d, axis: [0, 0, -1], pole: [0, -.3, -1], curl: .12 }, leg: { at: [.16, .085, 0], yaw: 8 } }; },
  },
  leg_swings: {
    cam: [62, 6, 4.1, .92], front: 20, loop: 2.4, phases: ['Swing forward', 'Swing back'], build(g) { post(g, -.46, .12); return () => {}; },
    // the trunk stays tall and the leg swings from the hip; the other hand holds on to something steady
    pose: (p) => { const h = 14 - 32 * Math.cos(p * 2 * Math.PI); return { hip: [-.05, .953, 0], tilt: L(4, -3, (h + 18) / 64), flex: 0, head: 0, arm: HIPS, armR: { at: [.46, 1.16, .175], axis: [0, -1, 0], pole: [.4, -1, -.5] }, leg: { hip: h, knee: 8 + Math.max(0, -h) * .5, out: 3, ankle: 4 }, legR: { at: [.1, .085, 0], yaw: 4 } }; },
  },
  squat_bw: {
    cam: [48, 8, 3.7, .84], tempo: [2, .3, 1.4, .4], phases: ['Lower slowly', 'Stand up'], build: none,
    // hips back and down, knees over the toes, heels stay on the floor; the arms reach forward for balance
    pose: (p) => { const a = L(10, 84, p); return { hip: [0, L(.949, .49, p), L(-.01, -.235, p)], tilt: L(1, 36, p), flex: L(0, -5, p), head: L(0, 8, p), arm: { fwd: L(0, 8, p), u: [L(.14, .02, p), -cos(a), sin(a)], f: [L(.05, 0, p), -cos(a + 5), sin(a + 5)], axis: [L(0, -.4, p), L(0, -1, p), L(-1, 0, p)], pole: [L(0, 1, p), L(0, -.6, p), -1], curl: .25 }, leg: { at: [.2, .085, 0], yaw: 14, pole: [L(.27, .34, p), 0, 1] } }; },
  },
  lunge_twist: {
    cam: [50, 9, 4.2, .82, .25], front: 14, loop: 11, phases: ['Step, lower and turn', 'Step back', 'Other side', 'Step back'], build: none,
    // step, drop straight down, then turn the ribs towards the front leg; everything in reverse on the way back
    pose(p) {
      const s = p % 1 < .5 ? 1 : -1, t = (p % .5) * 2, w = Math.min(1, Math.min(t, 1 - t) / .43), a = part(w, 0, .42), d = part(w, .3, .75), r = part(w, .68, 1);
      const front = { at: [.12, .085 + .07 * Math.sin(Math.PI * Math.min(1, w / .42)) * (w < .42 ? 1 : 0), L(0, .68, a)], yaw: 3, pole: [0, .3, 1] }, h = L(0, 34, a) + 22 * d, b = onBall(.12, .143, h), rear = { ...b, yaw: L(4, 0, a), pole: [0, -.4 * d, 1] };
      return { hip: [0, L(L(.95, .875, a), .57, d), L(0, .3, a)], tilt: L(1, 5, d), flex: 0, twist: s * 38 * r, head: 0, headTurn: s * 26 * r, arm: CLASP, armR: { ...CLASP, at: [-.012, .385, .262] }, leg: s > 0 ? front : rear, legR: s > 0 ? rear : front };
    },
  },
  open_book: {
    cam: [20, 26, 3.9, .22, 0], front: 0, side: 90, tempo: [2.4, 1.2, 2.4, .5], phases: ['Open your arm and chest', 'Close slowly'],
    build(g) { across(g, -.05, .1, 1.9); const c = box(.3, .1, .3, dark(), .04); c.position.set(-.72, .066, .02); g.add(c); return () => {}; },
    // knees stacked and still; the top arm draws a half circle, the ribs and the eyes follow it
    pose: (p) => { const a = L(-10, 164, p), k = L(-16, 172, p), l = { hip: 90, knee: 90, ankle: 10 }; return { hip: [0, .21, 0], roll: 86, twist: L(0, 52, p), side: L(-2, 1, p), flex: 0, head: null, arm: { fwd: L(14, -8, p), u: [-.06, sin(a), cos(a)], f: [-.03, sin(k), cos(k)], axis: [1, L(0, .2, p), 0], pole: [1, 0, 0], curl: .15 }, armR: { up: 8, fwd: 26, u: [.1, L(-.07, -.3, p), 1], f: [.02, L(-.04, -.12, p), 1], axis: [-1, 0, 0], pole: [-1, 0, 0], curl: .12 }, leg: { ...l, in: 13 }, legR: { ...l, in: 1 } }; },
  },
  cat_cow: {
    cam: [66, 12, 3.7, .38, .2], front: 28, tempo: [2.6, .8, 2.6, .8], phases: ['Round your back up', 'Let your belly sink'], build: onMat(.15, 1.7),
    // hands under the shoulders, knees under the hips; the movement runs through the whole spine
    pose: (p) => ({ hip: hipFrom(.505, -.17, L(110, 42, p)), tilt: L(110, 42, p), flex: L(-36, 54, p), head: L(60, 122, p), arm: PALM(.19, .36), leg: { ...TOP, at: [.115, .07, -.6], pole: [0, -1, .4] } }),
  },
  // ── stretches: ease in, hold, breathe ──
  chest_wall: {
    cam: [-28, 9, 4.1, 1.05], front: 10, side: 60, tempo: HOLD, phases: ['Step through and breathe', 'Come back slowly'], build(g) { post(g, .47, .09); return () => {}; },
    // forearm on the upright, elbow level with the shoulder; the body moves forward and turns away a little
    pose: (p) => ({ hip: [L(.03, .02, p), L(.94, .925, p), L(-.02, .13, p)], tilt: 2, turn: L(0, -16, p), twist: L(0, -10, p), flex: 0, head: 0, headTurn: L(0, -14, p), arm: { up: 6, fwd: L(0, -10, p), at: [.47, 1.7, .0], fingers: [0, 1, 0], axis: [1, 0, 0], pole: [.6, -1, -.2], curl: .1 }, armR: HANG, leg: { ...onBall(.12, .02, L(2, 24, p)), yaw: 4 }, legR: { at: [.12, .085, .3], yaw: 4 } }),
  },
  shoulder_cross: {
    cam: [18, 7, 3.4, 1.16], side: 70, tempo: HOLD, phases: INTO, build: none,
    // the arm crosses the chest just below shoulder height; the other hand holds it above the elbow, never on the joint
    pose: (p) => ({ hip: [0, .95, 0], tilt: 0, flex: 0, head: 0, arm: { fwd: L(16, 30, p), up: 2, u: [L(-.25, -.72, p), -.1, L(1, .72, p)], f: [L(-.45, -.92, p), -.06, L(.9, .4, p)], axis: [0, -1, 0], pole: [.2, -1, 0], curl: .3 }, armR: { fwd: 8, at: [L(-.02, .06, p), 1.375, L(.42, .335, p)], axis: [.2, -1, .1], pole: [1, -.8, .2], curl: .55 }, leg: { at: [.15, .085, 0], yaw: 8 } }),
  },
  triceps_overhead: {
    cam: [152, 10, 3.5, 1.2], front: 24, side: 90, tempo: HOLD, phases: INTO, build: none,
    // elbow points up, hand between the shoulder blades; the other hand guides the upper arm, the ribs stay down
    pose: (p) => ({ hip: [0, .95, 0], tilt: 1, flex: 0, head: 8, arm: { up: 16, u: [L(.42, .1, p), 1, L(.18, -.02, p)], f: [L(-.42, -.32, p), -1, L(-.42, -.32, p)], axis: [-1, L(.3, .2, p), 0], pole: [0, 1, 0], curl: .12 }, armR: { up: 14, at: [L(-.25, -.19, p), L(1.72, 1.74, p), L(.075, .03, p)], axis: [0, .8, .6], pole: [1, .5, .1], curl: .7 }, leg: { at: [.14, .085, 0], yaw: 8 } }),
  },
  side_stretch: {
    cam: [12, 7, 4.2, 1.08], side: 90, tempo: HOLD, phases: INTO, build: none,
    // a long bow from the foot to the hand, straight to the side: no leaning forward, no twist
    pose: (p) => { const a = L(4, 40, p); return { hip: [L(0, .045, p), .945, 0], tilt: 0, flex: 0, side: L(0, 30, p), head: null, arm: { up: L(16, 20, p), u: [L(.1, -sin(a), p), 1.15 * cos(a), .04], f: [L(-.12, -sin(a + 14), p), cos(a + 14), .04], axis: [0, 0, 1], pole: [1, 0, 0], curl: .15 }, armR: HIPS, leg: { at: [.17, .085, 0], yaw: 8 } }; },
  },
  quad_stand: {
    cam: [64, 7, 4, .92], front: 24, back: 150, tempo: HOLD, phases: INTO, build(g) { post(g, -.46, .14); return () => {}; },
    // knees side by side, pelvis tucked, standing tall; the hand brings the heel towards the seat
    pose: (p) => ({ hip: [-.05, .952, 0], tilt: 0, flex: 0, head: 0, arm: { fwd: -8, inHips: true, at: [.115, L(-.2, .02, p), L(-.36, -.2, p)], axis: [1, .1, .1], pole: [.6, .2, -1], curl: .9 }, armR: { at: [.46, 1.16, .195], axis: [0, -1, 0], pole: [.4, -1, -.5] }, leg: { hip: L(8, -5, p), knee: L(112, 147, p), out: 0, ankle: 34 }, legR: { at: [.095, .085, 0], yaw: 4 } }),
  },
  calf_wall: {
    cam: [68, 6, 4.2, .92, .1], front: 30, tempo: HOLD, phases: INTO, build(g) { post(g, .22, .62); post(g, -.22, .62); return () => {}; },
    // back knee straight, heel down, toes forward; the hips move towards the hands in one line with the body
    pose: (p) => ({ hip: [0, L(.915, .872, p), L(-.05, .105, p)], tilt: L(4, 15, p), flex: 0, head: L(0, 4, p), arm: { at: [.22, 1.3, .575], axis: [0, -1, 0], pole: [.8, -1, -.2] }, leg: { at: [.1, .085, -.33], yaw: 0, pole: [0, 0, 1] }, legR: { at: [.1, .085, .24], yaw: 2, pole: [0, .2, 1] } }),
  },
  hip_flexor_kneel: {
    cam: [-66, 8, 4, .7, .1], front: -24, tempo: HOLD, phases: ['Glute tight, shift forward', 'Come back slowly'], build: onMat(-.05, 1.6),
    // back glute tight, pelvis tucked: the whole body moves forward, the lower back does not arch
    pose: (p) => { const z = L(.0, .15, p), y = .068 + Math.sqrt(.433 ** 2 - z ** 2); return { hip: hipFrom(y, z, L(0, -5, p)), tilt: L(0, -5, p), flex: L(0, 5, p), head: 0, arm: { fwd: 14, at: [-.06, L(.63, .62, p), L(.36, .39, p)], axis: [.8, 0, .55], pole: [1, -.4, -.4], curl: .25 }, armR: { fwd: 8, at: [.14, L(.63, .62, p), L(.33, .36, p)], axis: [1, 0, .1], pole: [1, -.2, -.6], curl: .25 }, leg: { ...onBall(.1, -.4, 64, .016), pole: [0, -.3, 1] }, legR: { at: [.12, .101, .46], yaw: 3, pole: [.04, .4, 1] } }; },
  },
  knee_to_chest: {
    cam: [64, 14, 3.7, .28, .05], front: 32, tempo: HOLD, phases: INTO, build: onMat(-.05, 1.8),
    // both hands hold the shin just below the knee; the head and the lower back stay down
    pose: (p) => ({ ...BACK, arm: { fwd: 10, at: [.18, L(.5, .435, p), L(-.09, -.21, p)], axis: [1, .1, -.2], pole: [1, -.6, -.2], curl: .6 }, armR: { fwd: 14, at: [-.08, L(.5, .435, p), L(-.09, -.21, p)], axis: [1, .1, -.2], pole: [1, -.6, -.2], curl: .6 }, leg: { hip: L(96, 124, p), knee: L(104, 128, p), out: 0, ankle: 10 }, legR: SOLE }),
  },
  hamstring_lying: {
    cam: [66, 12, 4, .42, .05], front: 32, tempo: HOLD, phases: ['Straighten your knee and breathe', 'Bend your knee slowly'], build: onMat(-.05, 1.8),
    // hands behind the thigh, not behind the knee; the back stays flat and the knee straightens as far as it is comfortable
    pose: (p) => ({ ...BACK, arm: { fwd: 8, ...WRAP, at: [.16, .335, L(.14, .085, p)] }, armR: { fwd: 18, ...WRAP, at: [-.055, .3, L(.16, .105, p)] }, leg: { hip: L(88, 98, p), knee: L(80, 14, p), out: 0, ankle: L(0, -4, p) }, legR: SOLE }),
  },
  figure_four: {
    cam: [56, 30, 3.7, .3, .05], front: 30, side: 90, tempo: HOLD, phases: INTO, build: onMat(-.05, 1.8),
    // the ankle rests above the other knee; both hands pull that thigh in, the tailbone stays on the mat
    pose: (p) => { const h = L(82, 104, p), k = [.082 + .433 * sin(h), .05 - .433 * cos(h)]; return { ...BACK, arm: { fwd: 16, ...WRAP, at: [-.045, k[0] - .19, k[1] / 2 + L(.13, .06, p)] }, armR: { fwd: 8, ...WRAP, at: [.185, k[0] - .22, k[1] / 2 + L(.135, .065, p)] }, leg: { at: [-.13, k[0] - .02, k[1] - .115], yaw: -70, pitch: -10, pole: [1, .12, .1] }, legR: { hip: h, knee: 88, out: 1, ankle: 0 } }; },
  },
  lying_twist: {
    cam: [30, 28, 4, .2, .02], front: 0, side: 90, tempo: HOLD, phases: ['Let your knees sink to the side', 'Come back slowly'], build: onMat(-.05, 1.9, .9),
    // shoulders stay on the mat; the knees go only as far as that allows
    pose: (p) => { const r = L(0, 62, p); return { chestAt: [0, L(.1, .13, p), -.215], tilt: -88, roll: r, twist: r * .92, flex: -4, head: null, arm: { u: [1, -.06, .12], f: [1, -.02, .06], axis: [0, 0, 1], pole: [0, 0, 1], curl: .1 }, leg: { hip: L(52, 74, p), knee: L(98, 92, p), out: L(1, -9, p), ankle: 12 }, legR: { hip: L(52, 74, p), knee: L(98, 92, p), out: L(1, 3, p), ankle: 12 } }; },
  },
  childs_pose: {
    cam: [66, 14, 3.8, .28, .15], front: 28, tempo: [2.6, 4.5, 2.4, .5], phases: ['Sit back and reach long', 'Come back slowly'], build: onMat(.12, 1.9, .8),
    // hips sink towards the heels, forehead towards the mat, arms long; the knees are apart to make room for the ribs
    pose: (p) => ({ hip: hipFrom(L(.505, .27, p), L(-.155, -.52, p), L(86, 90, p)), tilt: L(86, 90, p), flex: L(-6, 8, p), head: L(76, 100, p), arm: PALM(.19, L(.42, .59, p), { up: L(0, 14, p), pole: [.5, L(.1, 1, p), L(-1, -.1, p)] }), leg: { ...TOP, at: [L(.115, .08, p), .07, -.6], pole: [L(0, .5, p), L(-1, .35, p), L(.4, 1, p)] } }),
  },
  sphinx: {
    cam: [64, 12, 4, .26, -.05], front: 28, loop: 5, phases: ['Hold and keep breathing'], build: onMat(-.05, 2),
    // elbows under the shoulders, hips on the mat: a small, comfortable arch that is lifted by the upper back
    pose: (p) => ({ hip: [0, .22, -.02], tilt: 88, flex: -29 - breath(p) * 1.5, head: 14, arm: { fwd: 4, u: [.02, -1, .1], f: [-.12, -.07, 1], fingers: [-.1, 0, 1], axis: [1, 0, 0], pole: [0, 0, -1], curl: .03 }, leg: { hip: 6, knee: 1, out: 2, ankle: 72 } }),
  },
  down_dog: {
    cam: [66, 10, 4.3, .5, .05], front: 28, tempo: [2.4, 4, 2.4, .6], phases: ['Lift your hips up and back', 'Lower your knees slowly'], build: onMat(.02, 2.05),
    // long back first, then straight knees; soft knees and lifted heels are fine
    pose: (p) => ({ hip: hipFrom(L(.505, .86, p), L(-.2, -.16, p), L(86, 134, p)), tilt: L(86, 134, p), flex: L(-6, -6, p), head: L(76, 150, p), arm: PALM(.19, L(.4, .5, p), { up: L(0, 14, p), pole: [.7, .3, L(-1, .2, p)] }), leg: { ...onBall(.12, -.55, L(72, 16, p), .016), pole: [0, L(-1, 0, p), L(.4, 1, p)] } }),
  },
};
