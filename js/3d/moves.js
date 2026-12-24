// The 3D movements, by exercise id (js/data/exercises.js). An exercise without an entry here keeps its GIF.
// Phase names go through t() in js/i18n.js. p goes 0 → 1 (start → end of the lift). All lengths are metres, all angles degrees.
import { THREE, V, lerp, dumbbell, bench, tower, rack, station, ropeEnds, grips, backPad, seat, cable, tube, box, pad, steel, frameMat, dark, cyl } from './figure.js';
const rad = Math.PI / 180, L = lerp;
const pair = (g) => { const d = [dumbbell(), dumbbell()]; g.add(...d); return (f) => f.handles.forEach((h, i) => { d[i].position.copy(h.p); d[i].quaternion.copy(h.q); }); };
const KNEE = [.11, .665, .508], SHIN = [-4, 84]; // leg extension: where the knees sit, shin angle at the start and end
/** Foot on its ball: the ball stays at depth z on a floor of height y, the heel is raised by `deg`. */
const onBall = (x, z, deg, y = 0) => { const a = deg * rad, s = Math.sin(a), c = Math.cos(a); return { at: [x, y + .042 + .045 * c + .143 * s, z + .045 * s - .143 * c], pitch: deg, toe: deg }; };
const SEAT = [0, .56, 0], FEET = { at: [.17, .085, .47], yaw: 8, pole: [.12, 1, .5] }; // sitting upright, feet flat, knees at a right angle
const CURL = [82, -14]; // seated leg curl: shin angle at the start and end
const LEAN = [0, .72, -.22]; // chest-supported row: where the hips are
const PRESS = [1.85, .43], PR = .915; // chest press: height and depth of the lever's axle, length of the lever
const OVER = [1.26, -.55], OR = .75; // shoulder press: the same
const FLY = [.2, .985, .02], FR = .595; // pec deck: axle in line with the shoulder, distance to the handle
const wire = (a, b) => { const c = cable(); c.userData.link(V(...a), V(...b)); return c; };

/** Seated leg extension (front 1, roller on the shin) or leg curl (front -1, roller behind the lower calf, pad over the thighs). */
function legMachine(g, range, front) {
  const m = frameMat(), chair = box(.42, .08, .46, pad(), .03), back = box(.4, .66, .08, pad(), .03), arm = new THREE.Group(), roll = cyl(.055, .42, pad()), st = new THREE.Group(), [, ky, kz] = KNEE, rz = front > 0 ? .096 : -.1;
  chair.position.set(0, .54, .17); back.position.set(0, .93, -.12); back.rotation.x = -10 * rad;
  g.add(chair, back, tube([0, .5, .15], [0, .04, .15], .07, m), tube([0, .47, .3], [0, .47, -.5], .06, m), tube([0, .8, -.15], [0, .5, -.28], .05, m), tube([0, .03, .25], [0, .03, -.6], .07, m), tube([-.28, .03, .22], [.28, .03, .22], .06, m), tube([-.28, .03, -.55], [.28, .03, -.55], .07, m));
  for (const x of [-.2, .2]) g.add(tube([x, .03, -.55], [x, 1.35, -.55], .05, m));
  g.add(tube([-.2, 1.35, -.55], [.2, 1.35, -.55], .05, m), st);
  for (let i = 0; i < 12; i++) { const b = box(.3, .038, .1, i < 5 ? pad() : dark(), .006); b.position.set(0, .1 + (11 - i) * .043, -.55); (i < 5 ? st : g).add(b); }
  for (const x of [-.09, .09]) { const rod = cyl(.008, 1.28, steel()); rod.position.set(x, .7, -.55); g.add(rod); }
  const grips = [.29, -.29].map(x => { const h = cyl(.014, .17, dark()); g.add(h, tube([x, .555, .15], [x * .6, .48, .18], .026, m)); return h; });
  // stack → top wheel → base → lever: the cable that lifts the weights
  const lift = cable(), wheel = [[0, 1.3, -.55], [0, .09, -.44], [0, .09, .2]].map(([x, y, z]) => { const c = cyl(.045, .024, dark()); c.rotation.z = Math.PI / 2; c.position.set(x, y, z); g.add(c); return c; });
  g.add(lift, wire([0, 1.3, -.505], [0, .09, -.485]), wire([0, .135, -.44], [0, .135, .2]), wire([.045, .09, .24], [.24, ky - .04, kz - .03]));
  // the lever turns around the knees
  const hub = cyl(.05, .05, dark()); hub.rotation.z = Math.PI / 2; hub.position.x = .27; roll.rotation.z = Math.PI / 2; roll.position.set(0, -.36, rz);
  arm.position.set(0, ky, kz); arm.add(hub, tube([.27, 0, 0], [.27, -.36, rz], .045, m), tube([.27, -.36, rz], [.18, -.36, rz], .03, m), roll); g.add(arm, tube([.27, ky, kz], [.24, .47, .3], .045, m), tube([.24, .47, .3], [0, .47, .3], .045, m));
  if (front < 0) { const c = cyl(.055, .4, pad()); c.rotation.z = Math.PI / 2; c.position.set(0, .838, .4); chair.scale.z = .86; chair.position.z = .14; g.add(c, tube([.27, ky, kz], [.27, .838, .4], .04, m), tube([.27, .838, .4], [.18, .838, .4], .03, m)); }
  return (f) => { const a = f.legAngle; f.handles.forEach((h, i) => { grips[i].position.copy(h.p); grips[i].quaternion.copy(h.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); }); arm.rotation.x = -a * rad; st.position.y = (a - range[0]) / (range[1] - range[0]) * .3; lift.userData.link(V(0, 1.3, -.595), V(0, .59 + st.position.y, -.55)); };
}

export const MOVES = {
  goblet_squat: {
    cam: [38, 8, 3.0, .87], tempo: [2, .4, 1.3, .4], phases: ['Lower slowly', 'Stand up'], work: 1,
    p: ['quads', 'glutes'], s: ['adductors', 'abs'],
    build(g) { const d = dumbbell(1.35); g.add(d); return (f) => { const [a, b] = f.handles; d.position.copy(a.p).add(b.p).multiplyScalar(.5).add(V(0, -.075, 0).applyQuaternion(f.rw.chest)); d.quaternion.copy(f.rw.chest).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); }; },
    // femurs reach parallel, knees travel over the toes, elbows point down and end up inside the knees, heels stay down
    pose: (p) => ({ hip: [0, L(.949, .47, p), L(-.01, -.21, p)], tilt: L(2, 28, p), flex: L(0, -6, p), head: L(0, 6, p), arm: { inChest: true, at: [.055, .5, .235], axis: [-.6, -.4, .6], pole: [.1, -1, .1], curl: .4 }, leg: { at: [.2, .085, 0], yaw: 16, pole: [L(.29, .36, p), 0, 1] } }),
  },
  lat_pulldown_vbar: {
    cam: [148, 12, 3.75, 1.2], front: 35, tempo: [1.1, .45, 1.8, .3], phases: ['Pull to your chest', 'Let it up slowly'],
    p: ['lats'], s: ['biceps', 'upper_back', 'rear_delt'],
    build(g) {
      const t = tower(.74), m = frameMat(), seat = box(.34, .07, .36, pad(), .03), roll = cyl(.05, .5, pad()), bar = new THREE.Group(), c = cable(); seat.position.set(0, .455, -.04); roll.rotation.z = Math.PI / 2; roll.position.set(0, .706, .3);
      g.add(t, seat, tube([0, .44, -.04], [0, .03, -.04], .06, m), tube([0, .706, .3], [0, .706, .74], .04, m), tube([0, .03, -.12], [0, .03, .1], .06, m), roll, bar, c);
      const h = [cyl(.014, .13, dark()), cyl(.014, .13, dark())], y = [cable(), cable()]; h.forEach(o => g.add(o)); y.forEach(o => { o.scale.set(3, 1, 3); g.add(o); });
      return (f) => { const mid = f.handles[0].p.clone().add(f.handles[1].p).multiplyScalar(.5), top = mid.clone().add(V(0, .13, 0)); f.handles.forEach((k, i) => { h[i].position.copy(k.p); h[i].quaternion.copy(k.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); y[i].userData.link(top, k.p); }); c.userData.link(top, V(0, 2.08, .02)); t.userData.stack.position.y = Math.max(0, 1.71 - mid.y) * .75; };
    },
    pose: (p) => ({ hip: [0, .6, -.05], tilt: L(-3, -13, p), flex: L(2, -8, p), head: L(-14, -12, p), arm: { up: L(16, -4, p), at: [.055, L(1.7, 1.125, p), L(.11, .15, p) + .2 * p * (1 - p)], axis: [0, L(.25, .8, p), 1], pole: [L(.75, .5, p), L(-.4, -1, p), L(.5, -.6, p)] }, leg: { at: [.17, .085, .38], yaw: 8, pole: [.1, 1, .6] } }),
  },
  db_bench_neutral: {
    cam: [58, 18, 3.15, .52], tempo: [1.3, .4, 2.2, .4], phases: ['Press up', 'Lower it slowly'],
    p: ['chest'], s: ['front_delt', 'triceps'],
    build(g) { const b = bench(.45, 1.3); b.position.z = -.3; g.add(b); return pair(g); },
    // upper arms 45° from the body, forearms upright under the weight all the way; the elbows stop just below the shoulder joint
    pose: (p) => { const e = L(-12, 80, p) * rad, c = Math.cos(e), o = 45 * rad; return { hip: [0, .522, .06], tilt: -88, flex: -8, head: -106, arm: { u: [c * Math.sin(o), Math.sin(e), c * Math.cos(o)], f: [L(0, -.1, p), 1, L(0, -.02, p)], axis: [L(.25, 0, p), 0, 1], pole: [.7, 0, .7] }, leg: { at: [.25, .085, .47], yaw: 14, pole: [.25, 1, .5] } }; },
  },
  db_lateral: {
    cam: [24, 6, 3.75, .9], tempo: [1.3, .4, 2.2, .3], phases: ['Raise to the sides', 'Lower it slowly'],
    p: ['side_delt'], s: ['traps'], build: pair,
    // arms go up a little in front of the body (scapular plane), elbows soft and leading, stop level with the shoulders
    pose: (p) => { const a = L(13, 86, p) * rad, b = L(8, 80, p) * rad, k = 18 * rad; return { hip: [0, .953, 0], tilt: 1, flex: 0, arm: { up: L(0, 7, p), u: [Math.sin(a) * Math.cos(k), -Math.cos(a), Math.sin(a) * Math.sin(k)], f: [Math.sin(b) * Math.cos(k * 1.4), -Math.cos(b), Math.sin(b) * Math.sin(k * 1.4) + L(.12, 0, p)], pole: [0, 0, -1], axis: [L(0, .5, p), L(0, -.12, p), -1] }, leg: { at: [.14, .085, 0], yaw: 8 } }; },
  },
  leg_extension: {
    cam: [52, 8, 3.55, .76], tempo: [1.4, 1, 2.4, .3], phases: ['Straighten your legs', 'Lower it slowly'],
    p: ['quads'], s: [],
    build: (g) => legMachine(g, SHIN, 1),
    pose: (p) => { const a = L(...SHIN, p), [x, y, z] = KNEE; return { legAngle: a, hip: [0, .672, .03], tilt: -13, flex: 0, head: L(0, 2, p), arm: { at: [.29, .555, .08], axis: [0, 0, -1], pole: [.5, 0, -1] }, leg: { at: [x, y - Math.cos(a * rad) * .4455, z + Math.sin(a * rad) * .4455], yaw: 3, pitch: -a, pole: [0, 1, .5] } }; },
  },
  // ── legs ──
  leg_press: {
    cam: [62, 10, 4, .74, .22], front: 35, tempo: [1.4, .3, 2.2, .3], phases: ['Push the plate away', 'Bend your knees slowly'],
    p: ['quads', 'glutes'], s: ['hamstrings', 'adductors'],
    build(g) {
      const m = frameMat(), hip = [0, .52, -.25], at = backPad(g, hip, -45, { mid: .36, len: .86, w: .4 }), s = box(.4, .07, .32, pad(), .03), sled = new THREE.Group(), plate = box(.56, .5, .035, dark(), .01), r = rack(g, 1.22, 1.6), hold = grips(g, .15); s.position.set(0, .415, -.1); s.rotation.x = -12 * rad;
      sled.add(plate, tube([-.16, -.1, .04], [-.16, -.62, .16], .05, m), tube([.16, -.1, .04], [.16, -.62, .16], .05, m), tube([-.16, .1, .04], [.16, .1, .04], .045, m), tube([-.16, -.1, .04], [-.16, .1, .04], .045, m), tube([.16, -.1, .04], [.16, .1, .04], .045, m)); g.add(sled, s);
      for (const x of [-.16, .16]) { const rail = cyl(.02, 1.1, steel()); rail.rotation.x = Math.PI / 2; rail.position.set(x, .2, .65); g.add(rail, tube([x, .03, .12], [x, .2, .12], .05, m), tube([x, .03, 1.18], [x, .2, 1.18], .05, m)); }
      g.add(tube([0, .03, -.75], [0, .03, 1.2], .07, m), tube([-.25, .03, -.75], [.25, .03, -.75], .07, m), tube([0, .37, -.12], [0, .03, -.12], .07, m), tube(at(.6), [0, .03, -.72], .05, m), tube(at(.62, .01), at(-.02, .01), .05, m), tube([-.3, .4, -.12], [.3, .4, -.12], .035, m));
      return (f) => { const z = f.pw['foot.L'].z + .104; sled.position.set(0, .82, z); hold(f); r.lift((z - .43) * 1.1); };
    },
    // lying back at 45°: the knees stop at 90° with the pelvis still on the pad; the legs never lock
    pose: (p) => ({ hip: [0, .52, -.25], tilt: -45, flex: 0, head: -30, arm: { at: [.27, .46, -.12], axis: [0, 0, -1], pole: [.6, 0, -1] }, leg: { at: [.14, .827, L(.332, .612, p)], yaw: 6, pitch: -90, pole: [.12, 1, 0] } }),
  },
  seated_leg_curl: {
    cam: [52, 8, 3.7, .76, .15], tempo: [1.4, 1, 2.4, .3], phases: ['Bend your knees', 'Return slowly'],
    p: ['hamstrings'], s: ['calves'],
    build: (g) => legMachine(g, CURL, -1),
    pose: (p) => { const a = L(...CURL, p), [x, y, z] = KNEE; return { legAngle: a, hip: [0, .672, .03], tilt: -13, flex: 0, head: 0, arm: { at: [.29, .555, .08], axis: [0, 0, -1], pole: [.5, 0, -1] }, leg: { at: [x, y - Math.cos(a * rad) * .4455, z + Math.sin(a * rad) * .4455], yaw: 3, pitch: -a, pole: [0, 1, .5] } }; },
  },
  db_rdl: {
    cam: [66, 6, 3.6, .84], tempo: [2.2, .4, 1.4, .3], phases: ['Push your hips back', 'Hips forward, stand tall'], work: 1,
    p: ['hamstrings', 'glutes'], s: ['lower_back'], build: pair,
    // the hips travel back, the shins stay upright, the back stays flat and the neck follows it
    pose: (p) => ({ hip: [0, L(.947, .925, p), L(-.02, -.25, p)], tilt: L(1, 68, p), flex: 0, head: L(0, 48, p), arm: { u: [L(.17, .15, p), -1, L(0, -.12, p)], f: [.1, -1, L(.1, -.02, p)], axis: [0, 0, -1], pole: [0, 0, -1] }, leg: { at: [.14, .085, 0], yaw: 6 } }),
  },
  split_squat_db: {
    cam: [66, 6, 3.6, .8], tempo: [2, .3, 1.3, .4], phases: ['Lower slowly', 'Stand up'], work: 1,
    p: ['quads', 'glutes'], s: ['hamstrings', 'adductors'], build: pair,
    // long stance: the front shin stays upright and the back knee drops straight down, stopping just above the floor
    pose: (p) => { const y = L(.848, .54, p); return { hip: [0, y, -.045], tilt: L(3, 9, p), flex: 0, head: L(0, 3, p), arm: { u: [.2, -1, -.02], f: [.1, -1, .08], axis: [0, 0, -1], pole: [0, 0, -1] }, leg: { at: [.13, .085, .41], yaw: 3, pole: [0, .3, 1] }, legR: { ...onBall(.13, -.47, L(42, 58, p)), yaw: 0, pole: [0, -.5, 1] } }; },
  },
  standing_calf: {
    cam: [58, 6, 4.2, 1.02, .2], front: 42, tempo: [1.2, .7, 2, .5], phases: ['Rise onto your toes', 'Lower your heels'],
    p: ['calves'], s: [],
    build(g) {
      const m = frameMat(), car = new THREE.Group(), r = rack(g, .72, 2.05), hold = grips(g, .14), step = box(.6, .12, .42, dark(), .012); step.position.set(0, .06, .28); g.add(step, car);
      for (const x of [-.27, .27]) { const rail = cyl(.018, 1.9, steel()); rail.position.set(x, 1, .6); g.add(rail, tube([x, .03, .6], [x, .03, .74], .05, m), tube([x, 1.95, .6], [x * .74, 1.95, .72], .05, m), tube([x, .03, .1], [x, .03, .6], .05, m)); }
      for (const x of [-.155, .155]) { const s = box(.125, .075, .26, pad(), .03); s.position.set(x, 0, .02); car.add(s, tube([x, .045, -.04], [x, .045, .4], .04, m), tube([x, .045, .4], [x * 1.74, .045, .6], .04, m), tube([x * 1.1, .045, .345], [x * 1.1, -.17, .33], .022, m), tube([x * 1.1, -.17, .33], [x * 1.1, -.17, .33 + .03], .022, m)); }
      car.add(tube([-.27, .045, .6], [.27, .045, .6], .05, m));
      return (f) => { const y = f.pw['arm1.L'].y; car.position.set(0, y + .105, .03); hold(f); r.lift(y - 1.385); };
    },
    // only the ankles move: heels well below the step, then high on the balls of the feet, knees straight but not locked
    pose: (p) => { const foot = onBall(.11, .105, L(-17, 38, p), .12), y = foot.at[1] + .87; return { hip: [0, y, L(-.015, .02, p)], tilt: 0, flex: 0, head: 0, arm: { at: [.17, y + .37, L(.345, .38, p)], axis: [0, -1, -.1], pole: [.5, -1, -.4] }, leg: { ...foot, yaw: 3 } }; },
  },
  // ── chest ──
  chest_press_machine: {
    cam: [48, 8, 3.75, .95], tempo: [1.3, .4, 2.2, .3], phases: ['Press forward', 'Return slowly'],
    p: ['chest'], s: ['front_delt', 'triceps'],
    build(g) {
      const m = frameMat(), r = rack(g, -.5), hold = grips(g, .16), at = seat(g, SEAT, -8), arms = [1, -1].map(s => { const a = new THREE.Group(); a.position.set(0, ...PRESS); a.add(tube([s * .42, 0, 0], [s * .42, -PR + .1, 0], .045, m), tube([s * .42, -PR + .1, 0], [s * .19, -PR + .1, 0], .035, m)); const hub = cyl(.05, .07, dark()); hub.rotation.z = Math.PI / 2; hub.position.x = s * .42; a.add(hub); g.add(a, tube([s * .42, PRESS[0], PRESS[1]], [s * .42, PRESS[0], -.5], .055, m)); return a; });
      g.add(tube([-.42, PRESS[0], -.5], [.42, PRESS[0], -.5], .055, m), tube(at(.45, .01), [0, 1, -.5], .045, m), tube([0, .03, .2], [0, .03, -.5], .07, m));
      return (f) => { const z = f.handles[0].p.z; hold(f); arms.forEach(a => { a.rotation.x = -Math.asin((z - PRESS[1]) / PR); }); r.lift((z - .255) * .9); };
    },
    // handles level with the mid-chest; the hands start in line with the chest, elbows about 45° from the body
    pose: (p) => { const z = L(.255, .62, p); return { hip: SEAT, tilt: -8, flex: 0, head: 0, arm: { at: [L(.26, .2, p), PRESS[0] - Math.sqrt(PR * PR - (z - PRESS[1]) ** 2), z], axis: [0, -1, 0], pole: [L(.75, .6, p), -.75, -.3] }, leg: FEET }; },
  },
  incline_db_press_neutral: {
    cam: [56, 14, 3.4, .72], tempo: [1.3, .4, 2.2, .4], phases: ['Press up', 'Lower it slowly'],
    p: ['chest'], s: ['front_delt', 'triceps'],
    build(g) { const m = frameMat(), at = backPad(g, [0, .545, 0], -60, { mid: .4, len: .86, w: .3 }), s = box(.32, .07, .36, pad(), .03); s.position.set(0, .425, .13); s.rotation.x = -8 * rad; g.add(s, tube([0, .37, .13], [0, .03, .16], .06, m), tube([0, .03, .3], [0, .03, -.75], .06, m), tube([-.24, .03, .3], [.24, .03, .3], .06, m), tube([-.24, .03, -.75], [.24, .03, -.75], .06, m), tube(at(.72, .01), at(.02, .01), .05, m), tube(at(.6, .02), [0, .03, -.6], .05, m)); return pair(g); },
    // bench at 30°; upper arms 45° from the body at the bottom, forearms upright under the weight the whole way
    pose: (p) => { const e = L(-10, 80, p) * rad, c = Math.cos(e), q = Math.sin(e), k = 45 * rad, n = [L(.866, 1, p), L(.5, .02, p)]; return { hip: [0, .545, 0], tilt: -60, flex: 0, head: -56, arm: { u: [c * Math.sin(k), q * n[0] - c * Math.cos(k) * .5, q * n[1] + c * Math.cos(k) * .866], f: [L(0, -.1, p), 1, 0], axis: [L(.2, 0, p), 0, 1], pole: [.7, -.4, .7] }, leg: { at: [.22, .085, .47], yaw: 12, pole: [.2, 1, .5] } }; },
  },
  pec_deck: {
    cam: [36, 12, 3.75, .98], tempo: [1.4, 1, 2.2, .3], phases: ['Bring your hands together', 'Open slowly'],
    p: ['chest'], s: ['front_delt'],
    build(g) {
      const m = frameMat(), r = rack(g, -.5), hold = grips(g, .17), at = seat(g, SEAT, -5), [ax, ay, az] = FLY, arms = [1, -1].map(s => { const a = new THREE.Group(), hub = cyl(.05, .08, dark()); a.position.set(s * ax, 1.75, az); a.add(hub, tube([0, 0, 0], [FR, 0, 0], .045, m), tube([FR, .02, 0], [FR, ay - 1.75 + .08, 0], .032, m)); g.add(a, tube([s * ax, 1.81, az], [s * ax, 1.81, -.5], .055, m)); return a; });
      g.add(tube(at(.45, .01), [0, 1, -.5], .045, m), tube([0, .03, .2], [0, .03, -.5], .07, m));
      return (f) => { const h = f.handles[0].p, a = Math.atan2(h.z - az, h.x - ax); hold(f); arms[0].rotation.y = -a; arms[1].rotation.y = Math.PI + a; r.lift((a * 180 / Math.PI - 16) / 88 * .34); };
    },
    // the hands start in line with the chest (never behind the shoulders); the elbows keep the same soft bend
    pose: (p) => { const a = L(16, 104, p) * rad, [ax, ay, az] = FLY; return { hip: SEAT, tilt: -5, flex: 0, head: 0, arm: { at: [ax + Math.cos(a) * FR, ay, az + Math.sin(a) * FR], axis: [0, -1, 0], pole: [Math.sin(a), -.45, -Math.cos(a)] }, leg: FEET }; },
  },
  // ── back ──
  seated_cable_row: {
    cam: [58, 8, 4.1, .74, .4], front: 24, tempo: [1.2, .7, 2, .3], phases: ['Pull to your belly', 'Reach forward slowly'],
    p: ['upper_back', 'lats'], s: ['biceps', 'rear_delt'],
    build(g) {
      const m = frameMat(), st = station(g, 1.42, .66, .14), hold = grips(g, .12), y = [cable(), cable()], s = box(.36, .07, .5, pad(), .03); s.position.set(0, .375, .04); y.forEach(o => { o.scale.set(3, 1, 3); g.add(o); });
      g.add(s, tube([0, .32, .04], [0, .03, .04], .07, m), tube([0, .03, -.15], [0, .03, 1.4], .07, m), tube([-.22, .03, -.15], [.22, .03, -.15], .06, m), tube([-.2, .3, 1.05], [.2, .3, 1.05], .05, m), tube([0, .3, 1.05], [0, .03, 1.05], .06, m));
      for (const x of [-.14, .14]) { const b = box(.14, .32, .03, dark(), .01); b.position.set(x, .33, .985); b.rotation.x = 20 * rad; g.add(b, tube([x, .3, 1], [x, .3, 1.05], .04, m)); }
      return (f) => { const mid = f.handles[0].p.clone().add(f.handles[1].p).multiplyScalar(.5), tip = mid.clone().addScaledVector(st.at.clone().sub(mid).normalize(), .13); hold(f); y.forEach((o, i) => o.userData.link(tip, f.handles[i].p)); st.pull(tip, .41); };
    },
    // the trunk stays tall and still; shoulder blades reach forward, then squeeze back; elbows brush the ribs
    pose: (p) => ({ hip: [0, .5, 0], tilt: L(4, -3, p), flex: L(3, -3, p), head: 0, arm: { fwd: L(14, -10, p), at: [.05, L(.8, .735, p), L(.75, .265, p)], axis: [L(.1, .15, p), -1, L(-.1, .1, p)], pole: [L(.3, .28, p), -1, L(-.2, -.5, p)] }, leg: { at: [.14, .36, .885], yaw: 3, pitch: -70, pole: [.05, 1, 0] } }),
  },
  incline_db_row: {
    cam: [66, 8, 4, .7, -.2], tempo: [1.3, .6, 2, .3], phases: ['Pull your elbows up', 'Lower it slowly'],
    p: ['upper_back', 'lats'], s: ['biceps', 'rear_delt'],
    build(g) { const m = frameMat(), at = backPad(g, LEAN, 50, { mid: .22, len: .62, w: .28, z: .208 }), s = box(.24, .06, .2, pad(), .025); s.position.set(0, .385, -.2); g.add(s, tube(at(.48, .01), at(-.04, .01), .05, m), tube([0, .38, -.18], [0, .03, -.18], .06, m), tube(at(.34, .02), [0, .03, .42], .05, m), tube([0, .03, -.3], [0, .03, .5], .06, m), tube([-.24, .03, -.3], [.24, .03, -.3], .06, m), tube([-.24, .03, .5], [.24, .03, .5], .06, m)); return pair(g); },
    // chest on a 40° bench, neck in line with the back; the weights hang under the shoulders, then travel towards the hips
    pose: (p) => ({ hip: LEAN, tilt: 50, flex: 0, head: 42, arm: { fwd: L(10, -10, p), at: [L(.225, .26, p), L(.342, .69, p), L(.2, .03, p)], axis: [0, 0, -1], pole: [L(.4, .3, p), .3, -1] }, leg: { ...onBall(.2, -.76, 38), yaw: 5, pole: [.1, -.6, 1] } }),
  },
  straight_arm_pulldown: {
    cam: [62, 6, 4.25, 1.06, .3], front: 32, tempo: [1.4, .6, 2.2, .3], phases: ['Sweep down to your thighs', 'Let it up slowly'],
    p: ['lats'], s: ['triceps', 'abs'],
    build(g) { const st = station(g, 1.0, 2.02), ends = ropeEnds(g); return (f) => st.pull(ends(f, st.at), .32); },
    // one long arc from eye level to the thighs with the same soft elbow; the trunk does not move
    pose: (p) => { const a = L(104, 9, p), k = L(9, 11, p), d = (x) => [0, -Math.cos(x * rad), Math.sin(x * rad)], u = d(a - k), f = d(a + k); return { hip: [0, .925, -.14], tilt: 17, flex: 0, head: 8, arm: { u: [L(-.12, .06, p), u[1], u[2]], f: [L(-.22, -.04, p), f[1], f[2]], axis: [L(.1, .2, p), -f[2], f[1]], pole: [.6, 0, -1] }, leg: { at: [.15, .085, -.06], yaw: 8 } }; },
  },
  face_pull: {
    cam: [44, 8, 4.2, 1.06, .3], front: 24, tempo: [1.3, .8, 2, .3], phases: ['Pull to your eyes', 'Return slowly'],
    p: ['rear_delt', 'upper_back'], s: ['traps'],
    build(g) { const st = station(g, 1.12, 1.58), ends = ropeEnds(g, -1, .27); return (f) => st.pull(ends(f, st.at), .265); },
    // elbows out at shoulder height; the hands turn back and finish beside the ears, thumbs pointing behind
    pose: (p) => ({ hip: [0, .938, -.2], tilt: L(0, -3, p), flex: 0, head: 0, arm: { fwd: L(12, -12, p), at: [L(.075, .235, p), L(1.51, 1.62, p), L(.475, .0, p)], axis: [L(0, -.25, p), L(-1, -.1, p), L(.35, 1, p)], pole: [1, L(-.35, -.55, p), L(-.2, -.35, p)] }, leg: { at: [.15, .085, -.02], yaw: 8 }, legR: { at: [.15, .085, -.3], yaw: 10 } }),
  },
  // ── shoulders and arms ──
  shoulder_press_machine: {
    cam: [48, 8, 3.9, 1.02], tempo: [1.3, .4, 2.2, .3], phases: ['Press up', 'Lower it slowly'],
    p: ['front_delt', 'side_delt'], s: ['triceps'],
    build(g) {
      const m = frameMat(), r = rack(g, -.55, 2.05), hold = grips(g, .15), at = seat(g, SEAT, -8, { len: .66, mid: .3 }), [py, pz] = OVER, arms = [1, -1].map(s => { const a = new THREE.Group(), hub = cyl(.05, .07, dark()); hub.rotation.z = Math.PI / 2; hub.position.x = s * .42; a.position.set(0, py, pz); a.add(hub, tube([s * .42, 0, 0], [s * .42, 0, OR + .1], .045, m), tube([s * .42, 0, OR + .1], [s * .235, 0, OR + .1], .035, m), tube([s * .235, 0, OR + .1], [s * .235, 0, OR + .06], .03, m)); g.add(a); return a; });
      g.add(tube([-.42, py, pz], [.42, py, pz], .06, m), tube(at(.45, .01), [0, 1, -.55], .045, m), tube([0, .03, .2], [0, .03, -.55], .07, m));
      return (f) => { const y = f.handles[0].p.y; hold(f); arms.forEach(a => { a.rotation.x = -Math.asin((y - py) / OR); }); r.lift((y - 1.13) * .8); };
    },
    // handles start at chin height, the elbows stay in front of the body and the arms never go behind the head
    pose: (p) => { const y = L(1.13, 1.655, p), [py, pz] = OVER; return { hip: SEAT, tilt: -8, flex: 0, head: 0, arm: { up: L(0, 12, p), at: [L(.255, .23, p), y, pz + Math.sqrt(OR * OR - (y - py) ** 2)], axis: [0, (y - py) * -.9, 1], pole: [L(.8, 1, p), L(-1, 0, p), L(.35, .5, p)] }, leg: FEET }; },
  },
  db_shoulder_press_neutral: {
    cam: [40, 8, 3.6, 1.0], tempo: [1.3, .4, 2.2, .3], phases: ['Press up', 'Lower it slowly'],
    p: ['front_delt', 'side_delt'], s: ['triceps'],
    build(g) { const m = frameMat(), at = seat(g, SEAT, -10, { len: .7, mid: .28, w: .3 }); g.add(tube([0, .03, .2], [0, .03, -.5], .07, m), tube([-.25, .03, -.5], [.25, .03, -.5], .06, m), tube(at(.42, .01), [0, .03, -.48], .05, m)); return pair(g); },
    // elbows about 40° in front of the body, forearms upright, weights beside the ears at the bottom
    pose: (p) => { const e = L(-36, 76, p) * rad, k = L(38, 48, p) * rad, c = Math.cos(e); return { hip: SEAT, tilt: -10, flex: 0, head: 0, arm: { up: L(0, 13, p), u: [c * Math.cos(k), Math.sin(e), c * Math.sin(k)], f: [L(.04, -.1, p), 1, L(-.02, -.03, p)], axis: [L(.2, 0, p), 0, 1], pole: [1, -.3, .7] }, leg: FEET }; },
  },
  db_hammer_curl: {
    cam: [40, 6, 3.6, .92], tempo: [1.3, .4, 2.2, .3], phases: ['Curl up', 'Lower it slowly'],
    p: ['biceps'], s: ['forearms'], build: pair,
    // the upper arms hang still beside the ribs; only the elbows bend, thumbs stay on top
    pose: (p) => { const a = L(9, 128, p) * rad; return { hip: [0, .951, 0], tilt: 0, flex: 0, head: 0, arm: { u: [.16, -1, L(-.02, .04, p)], f: [L(.1, -.02, p), -Math.cos(a), Math.sin(a)], pole: [0, 0, -1], axis: [0, -Math.sin(a), -Math.cos(a)] }, leg: { at: [.15, .085, 0], yaw: 9 } }; },
  },
  rope_pushdown: {
    cam: [58, 6, 4.2, 1.06, .15], front: 46, tempo: [1.2, .6, 2, .3], phases: ['Push down', 'Return slowly'],
    p: ['triceps'], s: [],
    build(g) { const st = station(g, .62, 2.05, .17), ends = ropeEnds(g, 1, .26); return (f) => st.pull(ends(f, st.at), .61); },
    // elbows stay pinned to the ribs; the rope ends part at the bottom, just outside the thighs
    pose: (p) => { const a = L(100, 12, p) * rad; return { hip: [0, .945, -.1], tilt: 7, flex: 0, head: 4, arm: { u: [.07, -1, L(-.02, -.06, p)], f: [L(-.3, .03, p), -Math.cos(a), Math.sin(a)], axis: [L(.1, .3, p), -Math.sin(a), -Math.cos(a)], pole: [.1, 0, -1] }, leg: { at: [.14, .085, -.05], yaw: 8 } }; },
  },
};
const ease = (t) => t * t * (3 - 2 * t);
/** Where in the lift we are at time t (seconds): { p, phase 0|1, hold, effort } */
export function at(move, t) {
  const [a, h1, b, h2] = move.tempo, T = a + h1 + b + h2; let x = ((t % T) + T) % T;
  const r = x < a ? { p: ease(x / a), phase: 0 } : x < a + h1 ? { p: 1, phase: 0, hold: true } : x < a + h1 + b ? { p: 1 - ease((x - a - h1) / b), phase: 1 } : { p: 0, phase: 1, hold: true };
  return { ...r, T, k: x / T, effort: .35 + .65 * r.p };
}
