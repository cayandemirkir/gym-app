// 3D movements: yoga poses and calm stretches for the extra plans. See moves.js for the format.
// Poses with two sides show the LEFT side (front leg, lifted leg, side that is stretched); the stage mirrors them for the right.
import { THREE, lerp as L, box, dark, mat } from './figure.js';
import { hipFrom } from './kit.js';

const breath = (p) => Math.sin(p * 2 * Math.PI), V = (a, b, k) => a.map((v, i) => L(v, b[i], k));
const onMat = (z = 0, len = 1.85, w) => (g) => { mat(g, z, len, w); return () => {}; };
const across = (x = 0, z = 0, len = 2.1) => (g) => { const m = new THREE.Group(); mat(m, 0, len); m.rotation.y = Math.PI / 2; m.position.set(x, 0, z); g.add(m); return () => {}; };
const none = () => () => {};
const HOLD = [2.2, 4.5, 2, .6], INTO = ['Ease into the pose and breathe', 'Come back slowly'];
const BACK = { hip: [0, .078, 0], tilt: -88, flex: -5, head: -97 };
const PALM = (x, z, o) => ({ at: [x, -.002, z], fingers: [0, 0, 1], axis: [1, 0, 0], pole: [.25, .1, -1], curl: .02, ...o });
const TOP = { pitch: 172, toe: 0 };
const PRAYER = { inChest: true, at: [.03, .4, .2], fingers: [-.06, 1, .12], axis: [0, 0, 1], pole: [1, -.5, -.05], curl: .02 }; // palms together in front of the chest
const SIT = .105; // height of the hips when sitting on the mat

export const YOGA = {
  warrior_2: {
    cam: [16, 8, 4.7, .82], side: 90, tempo: HOLD, phases: INTO, build: across(-.05, 0, 2.1),
    // front knee above the ankle and in line with the foot; trunk upright between the legs, arms level, back leg straight
    pose: (p) => ({ hip: [L(-.13, .005, p), L(.735, .62, p), 0], tilt: 0, flex: 0, head: 0, headTurn: L(0, 72, p), arm: { up: 4, u: [1, .02, 0], f: [1, .0, 0], axis: [0, 0, -1], pole: [0, 0, -1], curl: .04 }, leg: { at: [.55, .101, .02], yaw: 88, pole: [1, .1, .12] }, legR: { at: [.81, .101, 0], yaw: -4, pole: [.05, 0, 1] } }),
  },
  triangle: {
    cam: [14, 8, 4.7, .8], side: 90, tempo: HOLD, phases: INTO, build: across(-.03, 0, 2.1),
    // the bend comes from the hips; both sides stay long, the lower hand rests on the shin and never on the knee
    pose: (p) => ({ hip: [L(-.12, -.19, p), L(.74, .72, p), 0], roll: L(0, -38, p), side: L(0, -27, p), tilt: 0, flex: 0, head: 0, headSide: L(0, -62, p), arm: { at: V([.72, 1.18, 0], [.44, .3, .065], p), axis: V([0, 0, -1], [0, 0, -1], p), pole: [0, .1, -1], curl: L(.05, .3, p) }, armR: { up: L(4, 10, p), u: V([1, .02, 0], [.05, 1, 0], p), f: V([1, 0, 0], [.02, 1, 0], p), axis: [0, 0, -1], pole: [0, 0, -1], curl: .04 }, leg: { at: [.555, .101, .02], yaw: 88, pole: [1, .1, .1] }, legR: { at: [.79, .101, 0], yaw: -14, pole: [-.1, 0, 1] } }),
  },
  chair_pose: {
    cam: [62, 7, 4.2, .9, .05], front: 24, tempo: HOLD, phases: INTO, build: onMat(-.05, 1.6),
    // sit back as if onto a chair, weight in the heels, arms beside the ears in line with the back
    pose: (p) => { const a = L(8, 148, p) * Math.PI / 180; return { hip: [0, L(.965, .64, p), L(-.01, -.3, p)], tilt: L(0, 31, p), flex: L(0, -2, p), head: L(0, 22, p), arm: { up: L(0, 22, p), u: [L(.16, .12, p), -Math.cos(a), Math.sin(a)], f: [L(.06, -.02, p), -Math.cos(a + .06), Math.sin(a + .06)], axis: [0, L(0, 1, p), L(-1, .3, p)], pole: [1, 0, 0], curl: .05 }, leg: { at: [.11, .101, 0], yaw: 3, pole: [.02, .2, 1] } }; },
  },
  tree_pose: {
    cam: [14, 6, 4.1, .98], side: 90, tempo: HOLD, phases: ['Find your balance and breathe', 'Foot back down slowly'], build: none,
    // the sole rests on the inside of the calf, never against the knee; the hips stay level
    pose: (p) => ({ hip: [L(-.02, -.075, p), .95, 0], tilt: 0, flex: 0, head: 0, arm: PRAYER, leg: { at: V([.1, .1, .02], [-.085, .46, .045], p), toes: V([.1, -.05, 1], [-.18, -1, .25], p), top: V([0, 1, 0], [1, -.1, .1], p), pole: V([.1, 0, 1], [1, .2, .32], p) }, legR: { at: [L(.1, .075, p), .085, 0], yaw: 5, pole: [.03, 0, 1] } }),
  },
  forward_fold: {
    cam: [64, 7, 4.2, .84, .08], front: 28, tempo: HOLD, phases: ['Fold from your hips and breathe', 'Roll up slowly'], build: none,
    // soft knees, the head hangs; the hands go to the floor, to the shins or to the opposite elbows
    pose: (p) => ({ hip: [0, L(.95, .925, p), L(0, -.115, p)], tilt: L(0, 104, p), flex: L(0, 46, p), head: L(0, 172, p), arm: { at: V([.275, .8, .11], [.19, .15, .115], p), axis: V([0, 0, -1], [.6, 0, -.8], p), pole: [L(0, 1, p), 0, L(-1, -.4, p)], curl: L(.45, .2, p) }, leg: { at: [.12, .085, 0], yaw: 4, pole: [.03, 0, 1] } }),
  },
  seated_fold: {
    cam: [62, 12, 3.9, .4, .2], front: 30, tempo: HOLD, phases: ['Fold from your hips and breathe', 'Come back slowly'], build: onMat(.25, 1.9),
    // long back, the chest moves towards the feet; a small bend in the knees is fine
    pose: (p) => ({ hip: [0, SIT, -.2], tilt: L(8, 38, p), flex: L(0, 20, p), head: L(0, 44, p), arm: { fwd: L(4, 10, p), at: V([.17, .3, .42], [.15, .175, .58], p), axis: [1, -.25, .1], pole: [1, L(-.4, -.1, p), -.3], curl: .35 }, leg: { at: [.1, .1, .695], toes: [.06, 1, .12], top: [0, .1, -1], pole: [.05, 1, .1] } }),
  },
  butterfly: {
    cam: [40, 16, 3.7, .42, .08], side: 78, front: 20, tempo: HOLD, phases: ['Sit tall, knees heavy, breathe', 'Come back slowly'], build: onMat(.05, 1.6, .9),
    // soles together, hands around the ankles; the knees sink by their own weight, nobody pushes them
    pose: (p) => ({ hip: [0, SIT, -.14], tilt: L(-2, 15, p), flex: L(4, 5, p), head: L(0, 10, p), arm: { fwd: 6, at: [.055, .135, .27], axis: [.55, 0, -1], pole: [1, L(-.2, .2, p), -.5], curl: .8 }, leg: { at: [.062, .068, .24], toes: [-.02, 0, 1], top: [1, .25, 0], pole: [1, L(.62, .22, p), .1] } }),
  },
  seated_twist: {
    cam: [-34, 14, 3.9, .46, .1], front: -8, side: 70, tempo: HOLD, phases: ['Grow tall, turn and breathe', 'Come back slowly'], build: onMat(.15, 1.9, .8),
    // the turn comes from the ribs, not from pulling with the arm; both sit bones stay down
    pose: (p) => ({ hip: [0, SIT, -.2], tilt: 0, turn: L(0, 6, p), twist: L(0, 42, p), flex: 0, head: 0, headTurn: L(0, 52, p), arm: { at: V([.24, .0, -.34], [.14, .0, -.46], p), fingers: V([.5, 0, -1], [.1, 0, -1], p), axis: V([-1, 0, -.5], [-1, 0, -.1], p), pole: [.3, 0, -1], curl: .03 }, armR: { fwd: L(4, 14, p), at: V([.02, .5, .24], [-.13, .44, .2], p), axis: [.1, 1, .1], pole: [1, -.35, .3], curl: .5 }, leg: { at: [-.16, .101, .19], yaw: -4, pole: [.18, 1, .2] }, legR: { at: [.1, .1, .695], toes: [.06, 1, .12], top: [0, .1, -1], pole: [.05, 1, .1] } }),
  },
  thread_needle: {
    cam: [62, 16, 4, .36, .1], front: 20, back: 160, tempo: HOLD, phases: ['Slide your arm through and breathe', 'Come back slowly'], build: onMat(.12, 1.8, .95),
    // hips stay above the knees; the shoulder and the side of the head rest on the mat without weight on the neck
    pose: (p) => ({ hip: hipFrom(L(.505, .49, p), L(-.17, -.19, p), L(80, 112, p)), tilt: L(80, 112, p), flex: L(4, 16, p), twist: L(0, -52, p), side: 0, head: L(76, 112, p), headTurn: L(0, -50, p), arm: { at: V([.19, 0, .36], [-.53, .03, .13], p), fingers: V([0, 0, 1], [-1, 0, -.05], p), axis: V([1, 0, 0], [0, 0, L(0, 1, p)], p), pole: V([.25, .1, -1], [0, .5, 1], p), curl: .04 }, armR: PALM(L(.19, .2, p), L(.36, .52, p), { pole: V([.25, .1, -1], [1, .5, -.3], p) }), leg: { ...TOP, at: [.115, .07, -.6], pole: [0, -1, .4] } }),
  },
  legs_up_wall: {
    cam: [114, 12, 4.1, .5, -.2], front: 138, back: 160, loop: 6, phases: ['Rest and breathe slowly'],
    build(g) { mat(g, -.35, 1.7); const w = box(1.3, 1.45, .06, new THREE.MeshStandardMaterial({ color: '#e9e0d2', roughness: .95 }), .01); w.position.set(0, .725, .27); w.castShadow = false; g.add(w); return () => {}; },
    // hips close to the wall, knees soft, arms open with the palms up; only the breath moves
    pose: (p) => ({ ...BACK, flex: -5 - breath(p), hip: [0, .082, .02], arm: { u: [.62, -.1, .8], f: [.6, -.03, .8], axis: [-.8, 0, .6], pole: [1, 0, -.6], curl: .25 }, leg: { at: [.1, .985, .165], toes: [.1, .25, -1], top: [0, -1, -.25], pole: [.05, .1, -1] } }),
  },
  savasana: {
    cam: [56, 26, 4, .16, -.02], front: 30, loop: 6, phases: ['Rest and breathe slowly'],
    build(g) { mat(g, -.02, 2, .9); const c = box(.56, .13, .17, dark(), .06); c.position.set(0, .08, .42); g.add(c); return () => {}; },
    // everything heavy: legs and arms a little apart, palms up, a pillow under the knees
    pose: (p) => ({ ...BACK, flex: -5 - breath(p), arm: { u: [.5, -.12, 1], f: [.46, -.03, 1], axis: [-1, 0, .46], pole: [1, 0, -.5], curl: .35 }, leg: { at: [.18, .09, .85], toes: [.55, 1, .35], top: [.1, .3, -1], pole: [.25, 1, .1] } }),
  },
  neck_side: {
    cam: [8, 6, 3.3, 1.2], side: 60, tempo: HOLD, phases: ['Ear towards your shoulder, breathe', 'Come back slowly'], build: none,
    // eyes straight ahead, the other shoulder stays heavy; nobody pulls on the head
    pose: (p) => ({ hip: [0, .95, 0], tilt: 0, flex: 0, head: 0, headTurn: 0, headSide: L(0, 34, p), arm: { up: L(0, -5, p), u: [.16, -1, 0], f: [.08, -1, .12], axis: [0, 0, -1], pole: [0, 0, -1], curl: .4 }, leg: { at: [.14, .085, 0], yaw: 8 } }),
  },
};
