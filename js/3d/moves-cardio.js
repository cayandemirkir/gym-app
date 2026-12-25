// 3D movements: warm-up machines. All of them loop: p goes 0 → 1 once per cycle. See moves.js for the format.
import { THREE, V, lerp as L, box, tube, cyl, pad, steel, dark, frameMat, grips, seat, cable } from './figure.js';
import { rad, onBall, gait, track, hipFrom, jointOf, part } from './kit.js';

const TAU = 2 * Math.PI, sin = (a) => Math.sin(a * rad), cos = (a) => Math.cos(a * rad);
const screen = (g, y, z, tilt = -25) => { const s = box(.3, .2, .04, dark(), .015), f = box(.24, .14, .01, pad(), .004), o = new THREE.Group(); f.position.z = -.022; o.add(s, f); o.position.set(0, y, z); o.rotation.x = -tilt * rad; g.add(o); };
/** Crank with two pedals around [y, z]. sync(f) reads the turn and the slope of the feet from the pose. */
function crank(g, [y, z], r, x) {
  const m = steel(), arms = [1, -1].map((s) => { const a = new THREE.Group(), p = box(.11, .02, .1, dark(), .006); a.position.set(s * .055, y, z); a.add(tube([0, 0, 0], [0, r, 0], .026, m)); const ax = cyl(.008, x - .05, m); ax.rotation.z = Math.PI / 2; ax.position.set(s * (x - .055) / 2, r, 0); a.add(ax, p); p.position.set(s * (x - .055), r, 0); g.add(a); return [a, p]; }), hub = cyl(.035, .13, dark()); hub.rotation.z = Math.PI / 2; hub.position.set(0, y, z); g.add(hub);
  return (p, tilt) => arms.forEach(([a, q], i) => { const t = p * TAU + i * Math.PI; a.rotation.x = t; q.rotation.x = -t + tilt[i] * rad; });
}
/** Foot on a pedal of that crank: t = 0 at the top, turning forward. */
const pedal = ([y, z], r, x, t, deg) => ({ ...onBall(x, z + r * Math.sin(t), deg, y + r * Math.cos(t) + .012), toe: 0, yaw: 2 });
const BIKE = [.32, .27], REC = [.47, .43], CR = .165, PX = .125;
const upFoot = (t) => 12 - 9 * Math.cos(t - .5), recFoot = (t) => -52 - 8 * Math.cos(t - 1.9);
const EL = { c: [.44, .84], r: .19, len: 1.3, rail: .17, at: .56 }; // elliptical: crank in front, beams that roll on a rail behind, foot plates in between
const beam = (t) => { const pin = [EL.c[0] + EL.r * Math.cos(t), EL.c[1] + EL.r * Math.sin(t)], back = [EL.rail, pin[1] - Math.sqrt(EL.len ** 2 - (pin[0] - EL.rail) ** 2)]; return { pin, back, y: L(pin[0], back[0], EL.at), z: L(pin[1], back[1], EL.at) }; };
const STEP = { rise: .2, run: .27, y: .36, z: .34 }; // stair machine: size of a step; where the front foot lands
const climb = (q) => { // one leg: on a step that sinks back, then up over two steps
  q = ((q % 1) + 1) % 1; const { rise, run, y, z } = STEP, on = (t) => [y + .087 - 2 * rise * t, z - .085 - 2 * run * t], off = .6;
  if (q < off) { const [a, b] = on(q), h = 30 * part(q, .44, .6); if (!h) return { at: [.11, a, b], yaw: 4, pitch: 0 }; return { ...onBall(.11, b + .143, h, a - .087), yaw: 4 }; }
  const w = (q - off) / (1 - off), a = onBall(.11, on(off)[1] + .143, 30, on(off)[0] - .087).at, b = on(1).map((v, i) => v + 2 * (i ? run : rise)), u = Math.sin(w * Math.PI / 2) ** 1.4, v = part(w, .12, 1);
  return { at: [.11, L(a[1], b[0], u) + .07 * Math.sin(Math.PI * w), L(a[2], b[1], v)], pitch: 30 * (1 - part(w, 0, .5)), toe: 30 * (1 - part(w, 0, .3)), yaw: 4 };
};

export const CARDIO = {
  treadmill: {
    cam: [62, 8, 4.3, .98, .1], front: 30, loop: 1.12, phases: ['Walk tall, light steps'],
    build(g) {
      const m = frameMat(), deck = box(.66, .1, 1.7, m, .02), belt = box(.5, .012, 1.62, dark(), .003), t = track(g, 2 * .3 / .6, { y: .168, w: .46, z0: -.74, z1: .72 }), hood = box(.66, .14, .3, m, .04); deck.position.set(0, .1, 0); belt.position.set(0, .16, 0); hood.position.set(0, .16, .95); g.add(deck, belt, hood); screen(g, 1.24, .86);
      for (const x of [-.36, .36]) g.add(tube([x, .1, .9], [x, 1.12, .86], .06, m), tube([x, 1.06, .86], [x, 1.02, .3], .04, dark())); g.add(tube([-.36, 1.12, .86], [.36, 1.12, .86], .05, m)); return (f) => t(f.p);
    },
    // eyes forward, heel first, then off the toes; elbows bent about 90°, hands not on the rails
    pose: (p) => { const s = Math.cos(p * TAU), arm = (k) => { const a = -4 + 24 * k, b = a + 78; return { u: [.15, -cos(a), sin(a)], f: [-.1, -cos(b), sin(b)], axis: [0, -sin(b), -cos(b)], pole: [0, 0, -1], curl: .75 }; }; return { p, hip: [0, 1.092 + .012 * Math.cos(p * 2 * TAU + 2.4), .02], tilt: 4, turn: -4 * s, twist: 8 * s, flex: 0, head: 0, headTurn: 0, arm: arm(-s), armR: arm(s), leg: gait(p, .3, .09, .167), legR: gait(p + .5, .3, .09, .167) }; },
  },
  bike: {
    cam: [66, 8, 4.1, .92, .12], front: 30, loop: .9, phases: ['Smooth, even circles'],
    build(g) {
      const m = frameMat(), [cy, cz] = BIKE, turn = crank(g, BIKE, CR, PX), hold = grips(g, .13), s = box(.2, .06, .25, dark(), .028), nose = box(.07, .05, .16, dark(), .024), w = cyl(.2, .05, dark()), hub = cyl(.06, .07, pad()); s.position.set(0, 1.027, -.085); nose.position.set(0, 1.027, .085); w.rotation.z = hub.rotation.z = Math.PI / 2; w.position.set(0, .32, .72); hub.position.copy(w.position); g.add(s, nose, w, hub); screen(g, 1.36, .78);
      g.add(tube([0, 1.0, -.07], [0, cy, cz - .05], .05, m), tube([0, cy, cz], [0, .1, .1], .06, m), tube([0, cy, cz], [0, .62, .66], .07, m), tube([0, .32, .72], [0, .62, .66], .05, m), tube([0, .62, .66], [0, 1.26, .74], .06, m), tube([0, 1.24, .74], [0, 1.25, .66], .04, dark()), tube([-.24, 1.25, .66], [.24, 1.25, .66], .03, dark()), tube([0, .06, -.4], [0, .06, .95], .07, m), tube([0, .06, .72], [0, .32, .72], .05, m), tube([-.26, .03, -.4], [.26, .03, -.4], .06, m), tube([-.26, .03, .95], [.26, .03, .95], .06, m), tube([0, .06, .1], [0, .12, .1], .06, m));
      return (f) => { hold(f); turn(f.p, [upFoot(f.p * TAU), upFoot(f.p * TAU + Math.PI)]); };
    },
    // saddle at hip height: the knee is almost straight, never locked, at the bottom; soft elbows, hips still
    pose: (p) => { const t = p * TAU, leg = (a) => ({ ...pedal(BIKE, CR, PX, a, upFoot(a)), pole: [.02, .6, 1] }); return { p, hip: hipFrom(1.138, .012, 17), tilt: 17, flex: 4, head: 2, arm: { at: [.2, 1.25, .66], axis: [1, 0, -.12], pole: [.5, -1, -.2], curl: .9 }, leg: leg(t), legR: leg(t + Math.PI) }; },
  },
  recumbent_bike: {
    cam: [62, 10, 4.1, .72, .05], front: 30, loop: 1.1, phases: ['Smooth, even circles'],
    build(g) {
      const m = frameMat(), hip = [0, .57, -.4], turn = crank(g, REC, CR, PX), hold = grips(g, .13), at = seat(g, hip, -24, { len: .66, mid: .3, w: .36 }), h = box(.12, .42, .5, m, .06), w = cyl(.2, .14, dark()); h.position.set(0, .4, .62); w.rotation.z = Math.PI / 2; w.position.set(0, .36, .68); g.add(h, w); screen(g, 1.02, .66, -10);
      g.add(tube([0, .6, .62], [0, 1.0, .68], .05, m), tube([0, .08, -.6], [0, .08, .95], .08, m), tube([-.26, .03, -.6], [.26, .03, -.6], .06, m), tube([-.26, .03, .95], [.26, .03, .95], .06, m), tube(REC.reduce((a, v) => [...a, v], [0]), [0, .42, .6], .05, m), tube([-.28, .43, -.28], [.28, .43, -.28], .035, m)); for (const x of [-.28, .28]) g.add(tube([x, .43, -.28], [x, .6, -.24], .03, m), tube([x, .6, -.24], [x, .6, -.14], .028, m));
      return (f) => { hold(f); turn(f.p, [recFoot(f.p * TAU), recFoot(f.p * TAU + Math.PI)]); };
    },
    // the back rests on the seat; the knee keeps a small bend when the leg is long
    pose: (p) => { const t = p * TAU, leg = (a) => ({ ...pedal(REC, CR, PX, a, recFoot(a)), pole: [.03, 1, .2] }); return { p, hip: [0, .57, -.4], tilt: -24, flex: 0, head: -2, arm: { at: [.28, .615, -.17], axis: [0, 0, -1], pole: [.5, 0, -1] }, leg: leg(t), legR: leg(t + Math.PI) }; },
  },
  rower: {
    cam: [66, 10, 5, .62, .42], front: 34, tempo: [.95, .15, 1.75, .1], phases: ['Push: legs, back, arms', 'Return: arms, back, legs'],
    build(g) {
      const m = frameMat(), s = box(.28, .05, .24, dark(), .022), hold = cyl(.014, .5, dark()), c = cable(), rail = tube([0, .29, -.55], [0, .25, 1.05], .06, steel()), w = cyl(.27, .12, dark()), hub = cyl(.1, .13, pad()); hold.rotation.z = Math.PI / 2; w.rotation.z = hub.rotation.z = Math.PI / 2; w.position.set(0, .4, 1.38); hub.position.copy(w.position); g.add(s, hold, c, rail, w, hub); screen(g, .98, 1.22);
      for (const x of [-.13, .13]) { const f = box(.13, .025, .34, dark(), .008); f.position.set(x, .272, .735); f.rotation.x = -42 * rad; g.add(f); } g.add(tube([-.18, .24, .74], [.18, .24, .74], .04, m), tube([0, .28, -.5], [0, .03, -.5], .05, m), tube([-.24, .03, -.5], [.24, .03, -.5], .05, m), tube([0, .25, 1.0], [0, .03, 1.2], .06, m), tube([-.26, .03, 1.2], [.26, .03, 1.2], .05, m), tube([0, .55, 1.3], [0, .9, 1.22], .045, m), tube([0, .3, 1.02], [0, .6, 1.28], .05, m));
      return (f) => { const h = f.handles[0].p; s.position.set(0, .335, f.pw.hips.z + .06); hold.position.set(0, h.y, h.z); c.userData.link(V(0, h.y, h.z), V(0, .6, 1.24)); };
    },
    // shins upright at the front; first the legs push, then the back swings, then the arms pull to below the ribs. Back in the reverse order
    pose: (p) => { const a = part(p, 0, .62), b = part(p, .32, .86), c = part(p, .58, 1), t = L(24, -20, b), d = L(-20, -42, a), hip = hipFrom(.455, L(.262, -.215, a), t), sy = hip[1] + .46 * cos(t) - .075 * sin(t), sz = hip[2] + .46 * sin(t) + .075 * cos(t); return { hip, tilt: t, flex: L(8, 2, b), head: L(6, -4, b), arm: { fwd: L(10, -8, c), at: [L(.17, .19, c), L(.735, .7, c), L(sz + Math.sqrt(.625 ** 2 - (sy - .735) ** 2), hip[2] + .225, c)], axis: [1, 0, 0], pole: [L(.3, .45, c), -1, L(-.2, -.6, c)] }, leg: { ...onBall(.13, .76, d, .3), toe: d + 42, yaw: 3, pole: [.05, 1, .3] } }; },
  },
  cross_trainer: {
    cam: [58, 8, 4.5, .98, .15], front: 32, loop: 1.35, phases: ['Glide, heels stay low'],
    build(g) {
      const m = frameMat(), sides = [1, -1].map((s) => { const o = { b: tube([0, 0, 0], [0, 1, 0], .045, m), p: box(.15, .03, .36, dark(), .01), w: cyl(.045, .04, dark()), a: tube([0, 0, 0], [0, 1, 0], .035, steel()), h: tube([0, 0, 0], [0, 1, 0], .036, m), k: cyl(.017, .2, dark()) }; o.w.rotation.z = Math.PI / 2; g.add(...Object.values(o)); const rail = tube([s * .13, .11, -.85], [s * .13, .11, -.2], .05, steel()); g.add(rail); return o; }), wheel = cyl(.26, .08, dark()), hub = cyl(.05, .3, steel()); wheel.rotation.z = hub.rotation.z = Math.PI / 2; wheel.position.set(0, ...EL.c); hub.position.copy(wheel.position); const link = (o, a, b) => { const A = V(...a), B = V(...b); o.position.copy(A).add(B).multiplyScalar(.5); o.scale.y = A.distanceTo(B); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); };
      screen(g, 1.5, .8); g.add(wheel, hub, tube([0, .06, -.85], [0, .06, 1.1], .07, m), tube([-.28, .03, -.85], [.28, .03, -.85], .06, m), tube([-.28, .03, 1.1], [.28, .03, 1.1], .06, m), tube([0, .06, 1.02], [0, .44, .84], .06, m), tube([0, .06, 1.02], [0, .85, .84], .06, m), tube([0, .85, .84], [0, 1.45, .82], .055, m), tube([-.27, .85, .84], [.27, .85, .84], .045, m), tube([-.13, .11, -.8], [.13, .11, -.8], .04, m));
      return (f) => sides.forEach((o, i) => { const s = i ? -1 : 1, t = f.p * TAU + i * Math.PI, { pin, back, y, z } = beam(t), h = f.handles[i], x = s * .13; link(o.b, [x, ...pin], [x, ...back]); link(o.a, [x, ...EL.c], [x, ...pin]); o.w.position.set(x, back[0] - .01, back[1]); o.p.position.set(x, y + .04, z); link(o.h, [s * .27, .85, .84], [s * .27, h.p.y - .09, h.p.z + .012]); o.k.position.copy(h.p); o.k.quaternion.copy(h.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); });
    },
    // upright, whole foot on the plate, soft knees; each hand moves with the opposite leg
    pose: (p) => { const leg = (t) => { const { y, z } = beam(t), h = 7 - 8 * Math.sin(t); return { ...onBall(.13, z + .085, h, y + .055), toe: h, yaw: 2 }; }, arm = (t) => { const q = -.13 * Math.sin(t); return { fwd: q * 60, at: [.27, 1.36 - q * .25, .52 + q], axis: [0, -1, L(.4, .1, (q + .13) / .26)], pole: [.5, -1, -.2], curl: .9 }; }, t = p * TAU; return { p, hip: [0, 1.2, .03], tilt: 5, turn: 3 * Math.sin(t), twist: -7 * Math.sin(t), flex: 0, head: 0, headTurn: 0, arm: arm(t), armR: arm(t + Math.PI), leg: leg(t), legR: leg(t + Math.PI) }; },
  },
  stair_climber: {
    cam: [60, 8, 4.8, 1.18, .1], front: 145, loop: 1.9, phases: ['Whole foot on the step'],
    build(g) {
      const m = frameMat(), { rise, run, y, z } = STEP, steps = [...Array(7)].map((_, i) => { const o = box(.5, 1, run + .02, i % 2 ? dark() : pad(), .008); g.add(o); return o; }), front = box(.62, .95, .3, m, .03); front.position.set(0, .475, 1.02); g.add(front); screen(g, 1.72, .9);
      for (const x of [-.32, .32]) g.add(tube([x, .03, -.55], [x, .03, 1.15], .07, m), tube([x, .03, -.4], [x, 1.18, -.12], .045, m), tube([x, 1.18, -.12], [x, 1.42, .82], .04, dark()), tube([x, .9, .95], [x, 1.62, .88], .05, m)); g.add(tube([-.32, 1.6, .88], [.32, 1.6, .88], .05, m), tube([-.32, .03, -.55], [.32, .03, -.55], .07, m));
      return (f) => steps.forEach((o, i) => { const j = i - 2, t = Math.min(.93, y + rise * (j - 2 * f.p)), h = Math.max(.002, t); o.visible = t > .012 && z + run * (j - 2 * f.p) < .93; o.scale.y = h; o.position.set(0, h / 2, z + run * (j - 2 * f.p)); });
    },
    // slight lean from the hips, the whole foot on the step, fingertips on the rails without hanging on them
    pose: (p) => { const s = Math.cos(p * TAU); return { p, hip: [.012 * Math.sin(p * TAU), 1.095 + .012 * Math.cos(p * 2 * TAU), .03], tilt: 10, turn: -3 * s, twist: 4 * s, flex: 0, head: 2, headTurn: 0, arm: { at: [.32, 1.335, .37], axis: [.25, .2, -1], pole: [.6, -1, -.6], curl: .45 }, leg: climb(p), legR: climb(p + .5) }; },
  },
};
