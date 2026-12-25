// 3D movements: legs. See moves.js for the format.
import { THREE, V, lerp as L, dumbbell, bench, box, tube, cyl, pad, steel, dark, frameMat, rack, grips, backPad, seat, rotX, onTrunk } from './figure.js';
import { rad, pair, onBall, SEAT, FEET, legPress, hipFrom, jointOf, follow, part } from './kit.js';
import { stationAt } from './figure.js';

const HACK = { a: 35, foot: [.32, .56], pitch: -22 }; // hack squat: lean of the rails, ankles, slope of the platform
const PRONE = { y: .752, knee: [.692, -.394] }; // lying leg curl
const THRUST = [.43, -.38]; // hip thrust: the bench edge under the shoulder blades
const CALF = [.6, .98], calfLever = (knee) => Math.atan2(knee + .067 - CALF[0], .52); // seated calf: axle of the lever, its angle for a knee height
const roller = (w, r = .05) => { const c = cyl(r, w, pad()); c.rotation.z = Math.PI / 2; return c; };

/** Machine that opens or closes the legs. side 1: pads outside the knees, -1: inside. */
function thighMachine(g, side, range) {
  const m = frameMat(), at = seat(g, SEAT, -8), r = rack(g, -.5, 1.5), hold = grips(g, .13), [jy, jz] = jointOf(SEAT, -8), arms = [1, -1].map((s) => {
    const a = new THREE.Group(), p = box(.05, .17, .26, pad(), .022), x = s * side * .105, foot = box(.12, .025, .27, dark(), .008); a.position.set(s * .11, 0, jz); p.position.set(x, jy, .34); foot.position.set(s * .035, .1, .56);
    const o = x + s * side * .045; a.add(p, foot, tube([o, jy, .36], [o, .33, .36], .035, m), tube([o, .33, .36], [0, .33, .1], .035, m), tube([o, .33, .36], [s * .03, .085, .52], .03, m), tube([0, .33, .1], [0, .33, 0], .04, m)); const hub = cyl(.035, .1, dark()); hub.position.set(0, .33, 0); a.add(hub); g.add(a); return a;
  });
  g.add(tube([-.11, .28, jz], [.11, .28, jz], .05, m), tube([0, .03, .2], [0, .03, -.5], .07, m), tube(at(.45, .01), [0, 1, -.5], .045, m)); for (const x of [.27, -.27]) g.add(tube([x, .4, -.02], [x * .5, .4, .06], .03, m), tube([x, .4, -.02], [x, .53, -.02], .025, m), tube([x, .53, -.02], [x, .53, .03], .025, m));
  return (f) => { const a = f.legAngle; arms[0].rotation.y = a * rad; arms[1].rotation.y = -a * rad; hold(f); r.lift(Math.abs(a - range[0]) / Math.abs(range[1] - range[0]) * .26); };
}
const thighs = (range) => (p) => { const a = L(...range, p), [jy, jz] = jointOf(SEAT, -8), s = Math.sin(a * rad), c = Math.cos(a * rad); return { legAngle: a, hip: SEAT, tilt: -8, flex: 0, head: 0, arm: { at: [.27, .55, .06], axis: [0, 0, -1], pole: [.5, 0, -1] }, leg: { at: [.11 + s * .47 + c * .02, .2, jz + c * .47], yaw: a, pole: [s, 1.2, c] } }; };
const OPEN = [6, 36], CLOSE = [34, 5];

export const LEGS = {
  hack_squat: {
    cam: [66, 8, 4.2, .8, .1], front: 24, tempo: [2.2, .3, 1.4, .3], phases: ['Lower slowly', 'Push back up'],
    build(g) {
      const m = frameMat(), { a, foot: [fy, fz], pitch } = HACK, n = [Math.cos(a * rad), -Math.sin(a * rad)], car = new THREE.Group(), hold = grips(g, .13), q = pitch * rad, plate = box(.72, .04, .5, dark(), .01);
      plate.position.set(0, fy - .125 * Math.cos(q) + .04 * Math.sin(-q), fz + .105 * Math.sin(-q) * -1 + .04); plate.rotation.x = q; g.add(plate, car, tube([0, .03, -1.05], [0, .03, .75], .07, m), tube([-.4, .03, -1.05], [.4, .03, -1.05], .07, m), tube([-.4, .03, .72], [.4, .03, .72], .07, m), tube([0, fy - .14, fz + .1], [0, .03, fz + .15], .07, m));
      const b0 = [.28, .22]; for (const x of [-.33, .33]) { const A = V(x, b0[0], b0[1]), B = V(x, b0[0] + n[0] * 1.75, b0[1] + n[1] * 1.75), rail = cyl(.02, 1.75, steel()); rail.position.copy(A).add(B).multiplyScalar(.5); rail.quaternion.copy(rotX(-a)); g.add(rail, tube([x, .03, -1.05], [x, B.y, B.z], .06, m), tube([x, .03, b0[1] + .1], [x, b0[0] + .02, b0[1] - .01], .06, m)); }
      const back = box(.36, .84, .07, pad(), .03); back.position.set(0, .3, -.1); car.add(back, tube([-.33, .42, -.16], [.33, .42, -.16], .05, m), tube([-.33, .02, -.16], [.33, .02, -.16], .05, m), tube([-.33, .02, -.16], [-.33, .42, -.16], .05, m), tube([.33, .02, -.16], [.33, .42, -.16], .05, m));
      for (const x of [-.17, .17]) { const s = box(.1, .07, .24, pad(), .03); s.position.set(x, .575, .05); car.add(s, tube([x, .6, -.1], [x, .6, .1], .03, m), tube([x * 1.5, .6, .1], [x, .6, .1], .025, m), tube([x * 1.5, .6, .1], [x * 1.5, .5, .15], .025, m)); }
      for (const x of [-.41, .41]) { const w = cyl(.15, .05, dark()); w.rotation.z = Math.PI / 2; w.position.set(x, .2, -.16); car.add(w); }
      return (f) => { car.position.copy(f.pw.hips); car.quaternion.copy(rotX(-a)); hold(f); };
    },
    // the whole back stays on the pad; heels stay down, the knees follow the toes until the thighs are level with the platform
    pose: (p) => { const { a, foot: [fy, fz], pitch } = HACK, s = L(0, .37, p), j = [fy + .714 - s * Math.cos(a * rad), fz - .498 + s * Math.sin(a * rad)]; return { hip: hipFrom(j[0], j[1], -a), tilt: -a, flex: 0, head: -a + 22, arm: { inChest: true, at: [.255, .6, .16], axis: [0, -1, .45], pole: [.5, -1, -.1] }, leg: { at: [.15, fy, fz], yaw: 8, pitch, pole: [.16, 1, 1] } }; },
  },
  step_up_db: {
    cam: [62, 8, 4.1, .98, .05], tempo: [1.5, .4, 1.9, .4], phases: ['Step up', 'Step down slowly'],
    build(g) { const b = box(.62, .4, .46, dark(), .02), t = box(.58, .012, .42, pad(), .005); b.position.set(0, .2, .24); t.position.set(0, .402, .24); g.add(b, t); return pair(g); },
    // the whole front foot is on the box; that leg does the work, the back foot only follows
    pose: (p) => { const u = part(p, 0, .92), w = part(p, .1, .8), z = part(p, .5, 1), h = 12 + 36 * part(p, 0, .3), back = onBall(.12, -.12, h); return { hip: [0, L(.925, 1.374, u), L(-.13, .15, part(p, 0, .75))], tilt: L(16, 2, part(p, .25, 1)), flex: 0, head: L(5, 0, p), arm: { u: [.2, -1, -.02], f: [.1, -1, .08], axis: [0, 0, -1], pole: [0, 0, -1] }, leg: { at: [.13, .493, .17], yaw: 5 }, legR: { at: [.13, L(back.at[1], .493, w) + .05 * Math.sin(Math.PI * z), L(back.at[2], .17, z)], yaw: 5, pitch: L(h, 0, w), toe: L(h, 0, w) } }; },
  },
  lying_leg_curl: {
    cam: [58, 14, 4.1, .62, -.05], front: 128, tempo: [1.4, .8, 2.4, .3], phases: ['Bend your knees', 'Return slowly'],
    build(g) {
      const m = frameMat(), top = box(.46, .08, 1.12, pad(), .03), [ky, kz] = PRONE.knee, arm = new THREE.Group(), r = rack(g, -1.35, 1.5), hold = grips(g, .13), hub = cyl(.05, .05, dark()), roll = roller(.4); top.position.set(0, .555, .165); hub.rotation.z = Math.PI / 2; hub.position.x = .27; roll.position.set(0, -.345, -.105); arm.position.set(0, ky, kz);
      arm.add(hub, tube([.27, 0, 0], [.27, -.345, -.105], .045, m), tube([.27, -.345, -.105], [.18, -.345, -.105], .03, m), roll);
      g.add(top, arm, tube([.27, ky, kz], [.24, .5, kz + .08], .045, m), tube([.24, .5, kz + .08], [0, .49, kz + .08], .045, m), tube([0, .49, -.38], [0, .49, .7], .06, m), tube([0, .5, -.3], [0, .03, -.3], .07, m), tube([0, .5, .6], [0, .03, .6], .07, m), tube([0, .03, .7], [0, .03, -1.35], .07, m), tube([-.28, .03, .6], [.28, .03, .6], .06, m), tube([-.27, .47, .64], [.27, .47, .64], .035, m));
      for (const x of [-.27, .27]) g.add(tube([x, .47, .64], [x, .47, .56], .025, m));
      return (f) => { arm.rotation.x = -f.legAngle * rad; hold(f); r.lift((-100 - f.legAngle) / 96 * .3); };
    },
    // the hips stay on the pad; the roller sits just above the heel; the knees never snap straight
    pose: (p) => { const a = L(-100, -196, p), [ky, kz] = PRONE.knee; return { legAngle: a, hip: [0, PRONE.y, .035], tilt: 90, flex: -4, head: 76, arm: { at: [.27, .47, .6], axis: [0, 0, -1], pole: [1, .1, -.3] }, leg: { at: [.11, ky - Math.cos(a * rad) * .4455, kz + Math.sin(a * rad) * .4455], yaw: 0, pitch: -a - 8, pole: [0, -1, 0] } }; },
  },
  hip_thrust_machine: {
    cam: [62, 10, 3.7, .45, .05], front: 32, tempo: [1.3, 1.6, 1.9, .3], phases: ['Drive your hips up', 'Lower slowly'],
    build(g) {
      const b = bench(.45, 1.1), d = dumbbell(1.35), cushion = box(.34, .05, .16, dark(), .022); b.rotation.y = Math.PI / 2; b.position.z = THRUST[1] - .12; d.scale.set(1.3, 1, 1); g.add(b, d, cushion);
      return (f) => { const q = f.rw.hips; cushion.quaternion.copy(q); cushion.position.set(0, .06, .185).applyQuaternion(q).add(f.pw.hips); cushion.quaternion.multiply(rotX(90)); d.quaternion.copy(q); d.position.set(0, .06, .27).applyQuaternion(q).add(f.pw.hips); };
    },
    // the shoulder blades roll on the bench edge; at the top the trunk is level, the shins upright, the ribs down
    pose: (p) => { const t = L(-52, -89, p), c = Math.cos(t * rad), s = Math.sin(t * rad), [by, bz] = THRUST; return { hip: [0, by - (.35 * c + .075 * s), bz - (.35 * s - .075 * c)], tilt: t, flex: 0, head: L(-8, -44, p), arm: { inHips: true, at: [.175, .183, .21], axis: [.2, -1, 0], pole: [1, .3, -.4], curl: .55 }, leg: { at: [.15, .085, .42], yaw: 8, pole: [.16, 1, .3] } }; },
  },
  cable_kickback: {
    cam: [64, 6, 4.1, .9, .1], front: 140, tempo: [1.3, .8, 2, .3], phases: ['Push your leg back', 'Return slowly'],
    build(g) { const st = stationAt(g, 0, .82, 0, .16), strap = new THREE.Mesh(new THREE.CylinderGeometry(.052, .05, .05, 24), dark()), hold = tube([-.3, 1.08, .76], [.3, 1.08, .76], .032, dark()); strap.castShadow = true; g.add(strap, hold, tube([-.2, 1.08, .82], [-.2, 1.08, .76], .03, frameMat()), tube([.2, 1.08, .82], [.2, 1.08, .76], .03, frameMat())); return (f) => { follow(f, 'foot.L', strap, V(0, .045, -.012)); strap.quaternion.copy(f.rw['shin.L']); st.pull(strap.position.clone().add(V(0, -.01, .05)), .5); }; },
    // the trunk leans forward and stays still; the leg moves only from the hip, so the lower back does not arch
    pose: (p) => { const t = L(33, 36, p), h = L(52, -8, p); return { hip: [0, .925, -.02], tilt: t, flex: 0, head: 22, arm: { at: [.21, 1.08, .76], axis: [1, 0, 0], pole: [.7, -1, -.2] }, leg: { hip: h, knee: L(64, 12, p), out: 2, ankle: L(-22, 4, p) }, legR: { at: [.1, .085, -.02], yaw: 6 } }; },
  },
  hip_abduction: {
    cam: [28, 16, 3.8, .74, .1], front: 14, tempo: [1.3, 1, 2, .3], phases: ['Push your knees out', 'Return slowly'],
    build: (g) => thighMachine(g, 1, OPEN), pose: thighs(OPEN),
  },
  hip_adduction: {
    cam: [28, 16, 3.8, .74, .1], front: 14, tempo: [1.3, .8, 2.2, .3], phases: ['Bring your knees together', 'Open slowly'],
    build: (g) => thighMachine(g, -1, CLOSE), pose: thighs(CLOSE),
  },
  seated_calf: {
    cam: [58, 8, 3.7, .66, .2], tempo: [1.2, .8, 2, .5], phases: ['Rise onto your toes', 'Lower your heels'],
    build(g) {
      const m = frameMat(), s = box(.36, .08, .36, pad(), .03), arm = new THREE.Group(), hold = grips(g, .13), step = box(.5, .1, .14, dark(), .012), P = CALF, w = cyl(.13, .05, dark()); s.position.set(0, .425, -.02); step.position.set(0, .05, .5); w.rotation.z = Math.PI / 2; w.position.set(.1, .05, -.18); arm.position.set(0, ...P);
      const post = tube([0, .02, -.36], [0, .22, -.36], .04, m), top = tube([-.17, .22, -.36], [.17, .22, -.36], .028, dark()), p1 = box(.44, .07, .15, pad(), .03); p1.position.set(0, .035, -.52); arm.add(tube([0, .02, 0], [0, .06, -.36], .05, m), tube([0, .06, -.36], [0, .055, -.52], .05, m), post, top, p1, w); const hub = cyl(.04, .1, dark()); hub.rotation.z = Math.PI / 2; arm.add(hub);
      g.add(s, arm, step, tube([0, .4, 0], [0, .03, 0], .07, m), tube([0, .03, -.15], [0, .03, 1.02], .07, m), tube([0, .03, 1], [0, .6, .98], .06, m), tube([-.24, .03, -.12], [.24, .03, -.12], .06, m), tube([-.24, .03, 1], [.24, .03, 1], .06, m));
      return (f) => { const k = f.pw['shin.L']; arm.rotation.x = calfLever(k.y); hold(f); };
    },
    // knees over the balls of the feet; only the ankles move, from a deep stretch to high on the toes
    pose: (p) => { const foot = onBall(.13, .52, L(-18, 34, p), .1), a = calfLever(foot.at[1] + .43), c = Math.cos(a), q = Math.sin(a); return { hip: [0, .565, 0], tilt: 3, flex: 0, head: 0, arm: { at: [.12, CALF[0] + .22 * c + .36 * q, CALF[1] + .22 * q - .36 * c], axis: [1, 0, 0], pole: [.5, -1, -.2] }, leg: { ...foot, yaw: 3, pole: [.05, 1, .1] } }; },
  },
  leg_press_calf: {
    cam: [62, 10, 4, .74, .22], front: 35, tempo: [1.2, .8, 2, .4], phases: ['Push with your toes', 'Let your heels come back'],
    build: (g) => legPress(g, (f) => f.plate),
    // knees soft and fixed; the balls of the feet stay on the lower edge of the plate, only the ankles move
    pose: (p) => { const a = L(-16, 36, p), s = Math.sin(a * rad), c = Math.cos(a * rad), [jy, jz] = jointOf([0, .52, -.25], -45), y = .625 + .045 * s - .143 * c, z = jz + Math.sqrt(.858 ** 2 - (y - jy) ** 2); return { plate: z + .042 + .045 * c + .143 * s + .018, hip: [0, .52, -.25], tilt: -45, flex: 0, head: -30, arm: { at: [.27, .46, -.12], axis: [0, 0, -1], pole: [.6, 0, -1] }, leg: { at: [.13, y, z], yaw: 3, pitch: -90 + a, toe: a, pole: [.05, 1, .2] } }; },
  },
};
