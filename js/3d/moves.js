// The 3D movements, by exercise id (js/data/exercises.js). An exercise without an entry here keeps its GIF.
// Phase names go through t() in js/i18n.js. p goes 0 → 1 (start → end of the lift). All lengths are metres, all angles degrees.
import { THREE, V, lerp, dumbbell, bench, tower, cable, tube, box, pad, steel, frameMat, dark, cyl, mesh } from './figure.js';
const rad = Math.PI / 180, L = lerp;
const down = (deg, out = 0) => [Math.sin(out * rad), -Math.cos(deg * rad), Math.sin(deg * rad)]; // 0 = hanging, 90 = forward
const stand = { at: [.17, .085, 0], yaw: 10 };
const pair = (g) => { const d = [dumbbell(), dumbbell()]; g.add(...d); return (f) => f.handles.forEach((h, i) => { d[i].position.copy(h.p); d[i].quaternion.copy(h.q); }); };
const KNEE = [.11, .665, .508], SHIN = [-4, 84]; // leg extension: where the knees sit, shin angle at the start and end
const wire = (a, b) => { const c = cable(); c.userData.link(V(...a), V(...b)); return c; };

export const MOVES = {
  goblet_squat: {
    cam: [38, 8, 3.0, .87], tempo: [2, .4, 1.3, .4], phases: ['Lower slowly', 'Stand up'], work: 1,
    p: ['quads', 'glutes'], s: ['adductors', 'abs'],
    build(g) { const d = dumbbell(1.35); g.add(d); return (f) => { const [a, b] = f.handles; d.position.copy(a.p).add(b.p).multiplyScalar(.5).add(V(0, -.075, 0).applyQuaternion(f.rw.chest)); d.quaternion.copy(f.rw.chest).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); }; },
    // femurs reach parallel, knees travel over the toes, elbows point down and end up inside the knees, heels stay down
    pose: (p) => ({ hip: [0, L(.949, .47, p), L(-.01, -.21, p)], tilt: L(2, 28, p), flex: L(0, -6, p), head: L(0, 6, p), arm: { inChest: true, at: [.055, .5, .235], axis: [-.6, -.4, .6], pole: [.1, -1, .1], curl: .4 }, leg: { at: [.2, .085, 0], yaw: 16, pole: [L(.29, .36, p), 0, 1] } }),
  },
  lat_pulldown_vbar: {
    cam: [148, 12, 3.75, 1.2], tempo: [1.1, .45, 1.8, .3], phases: ['Pull to your chest', 'Let it up slowly'],
    p: ['lats'], s: ['biceps', 'upper_back', 'rear_delt'],
    build(g) {
      const t = tower(.62), m = frameMat(), seat = box(.34, .07, .36, pad(), .03), roll = cyl(.05, .5, pad()), bar = new THREE.Group(), c = cable(); seat.position.set(0, .47, -.04); roll.rotation.z = Math.PI / 2; roll.position.set(0, .655, .3);
      g.add(t, seat, tube([0, .44, -.04], [0, .03, -.04], .06, m), tube([0, .655, .3], [0, .655, .62], .04, m), tube([0, .03, -.12], [0, .03, .1], .06, m), roll, bar, c);
      const h = [cyl(.014, .13, dark()), cyl(.014, .13, dark())], y = [cable(), cable()]; h.forEach(o => g.add(o)); y.forEach(o => { o.scale.set(3, 1, 3); g.add(o); });
      return (f) => { const mid = f.handles[0].p.clone().add(f.handles[1].p).multiplyScalar(.5), top = mid.clone().add(V(0, .13, 0)); f.handles.forEach((k, i) => { h[i].position.copy(k.p); h[i].quaternion.copy(k.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); y[i].userData.link(top, k.p); }); c.userData.link(top, V(0, 2.08, .02)); t.userData.stack.position.y = Math.max(0, 1.83 - mid.y) * .75; };
    },
    pose: (p) => ({ hip: [0, .6, -.05], tilt: L(-3, -13, p), flex: L(2, -8, p), head: L(-14, -12, p), arm: { up: L(16, -4, p), at: [.055, L(1.82, 1.27, p), L(.1, .155, p)], axis: [0, L(.25, .5, p), 1], pole: [L(.75, .7, p), L(-.4, -1, p), L(.5, -.35, p)] }, leg: { at: [.17, .085, .4], yaw: 8, pole: [.1, 1, .6] } }),
  },
  db_bench_neutral: {
    cam: [58, 18, 3.15, .52], tempo: [1.3, .4, 2.2, .4], phases: ['Press up', 'Lower slowly'],
    p: ['chest'], s: ['front_delt', 'triceps'],
    build(g) { const b = bench(.45, 1.3); b.position.z = -.3; g.add(b); return pair(g); },
    // upper arms 45° from the body, forearms upright under the weight all the way; the elbows stop just below the shoulder joint
    pose: (p) => { const e = L(-12, 80, p) * rad, c = Math.cos(e), o = 45 * rad; return { hip: [0, .522, .06], tilt: -88, flex: -8, head: -106, arm: { u: [c * Math.sin(o), Math.sin(e), c * Math.cos(o)], f: [L(0, -.1, p), 1, L(0, -.02, p)], axis: [L(.25, 0, p), 0, 1], pole: [.7, 0, .7] }, leg: { at: [.25, .085, .47], yaw: 14, pole: [.25, 1, .5] } }; },
  },
  db_lateral: {
    cam: [24, 6, 3.75, .9], tempo: [1.3, .4, 2.2, .3], phases: ['Raise to the sides', 'Lower slowly'],
    p: ['side_delt'], s: ['traps'], build: pair,
    // arms go up a little in front of the body (scapular plane), elbows soft and leading, stop level with the shoulders
    pose: (p) => { const a = L(13, 86, p) * rad, b = L(8, 80, p) * rad, k = 18 * rad; return { hip: [0, .953, 0], tilt: 1, flex: 0, arm: { up: L(0, 7, p), u: [Math.sin(a) * Math.cos(k), -Math.cos(a), Math.sin(a) * Math.sin(k)], f: [Math.sin(b) * Math.cos(k * 1.4), -Math.cos(b), Math.sin(b) * Math.sin(k * 1.4) + L(.12, 0, p)], pole: [0, 0, -1], axis: [L(0, .5, p), L(0, -.12, p), -1] }, leg: { at: [.14, .085, 0], yaw: 8 } }; },
  },
  leg_extension: {
    cam: [52, 8, 3.55, .76], tempo: [1.4, 1, 2.4, .3], phases: ['Straighten your legs', 'Lower slowly'],
    p: ['quads'], s: [],
    build(g) {
      const m = frameMat(), seat = box(.42, .08, .46, pad(), .03), back = box(.4, .66, .08, pad(), .03), arm = new THREE.Group(), roll = cyl(.055, .42, pad()), st = new THREE.Group(), [, ky, kz] = KNEE;
      seat.position.set(0, .54, .17); back.position.set(0, .93, -.12); back.rotation.x = -10 * rad;
      g.add(seat, back, tube([0, .5, .15], [0, .04, .15], .07, m), tube([0, .47, .3], [0, .47, -.5], .06, m), tube([0, .8, -.15], [0, .5, -.28], .05, m), tube([0, .03, .25], [0, .03, -.6], .07, m), tube([-.28, .03, .22], [.28, .03, .22], .06, m), tube([-.28, .03, -.55], [.28, .03, -.55], .07, m));
      for (const x of [-.2, .2]) g.add(tube([x, .03, -.55], [x, 1.35, -.55], .05, m));
      g.add(tube([-.2, 1.35, -.55], [.2, 1.35, -.55], .05, m), st);
      for (let i = 0; i < 12; i++) { const b = box(.3, .038, .1, i < 5 ? pad() : dark(), .006); b.position.set(0, .1 + (11 - i) * .043, -.55); (i < 5 ? st : g).add(b); }
      for (const x of [-.09, .09]) { const rod = cyl(.008, 1.28, steel()); rod.position.set(x, .7, -.55); g.add(rod); }
      const grips = [.29, -.29].map(x => { const h = cyl(.014, .17, dark()); g.add(h, tube([x, .555, .15], [x * .6, .48, .18], .026, m)); return h; });
      // stack → top wheel → base → lever: the cable that lifts the weights
      const lift = cable(), wheel = [[0, 1.3, -.55], [0, .09, -.44], [0, .09, .2]].map(([x, y, z]) => { const c = cyl(.045, .024, dark()); c.rotation.z = Math.PI / 2; c.position.set(x, y, z); g.add(c); return c; });
      g.add(lift, wire([0, 1.3, -.505], [0, .09, -.485]), wire([0, .135, -.44], [0, .135, .2]), wire([.045, .09, .24], [.24, ky - .04, kz - .03]));
      // the lever turns around the knees
      const hub = cyl(.05, .05, dark()); hub.rotation.z = Math.PI / 2; hub.position.x = .27; roll.rotation.z = Math.PI / 2; roll.position.set(0, -.36, .096);
      arm.position.set(0, ky, kz); arm.add(hub, tube([.27, 0, 0], [.27, -.36, .096], .045, m), tube([.27, -.36, .096], [.18, -.36, .096], .03, m), roll); g.add(arm, tube([.27, ky, kz], [.24, .47, .3], .045, m), tube([.24, .47, .3], [0, .47, .3], .045, m));
      return (f) => { const a = f.legAngle; f.handles.forEach((h, i) => { grips[i].position.copy(h.p); grips[i].quaternion.copy(h.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); }); arm.rotation.x = -a * rad; st.position.y = (a - SHIN[0]) / (SHIN[1] - SHIN[0]) * .3; lift.userData.link(V(0, 1.3, -.595), V(0, .59 + st.position.y, -.55)); };
    },
    pose: (p) => { const a = L(...SHIN, p), [x, y, z] = KNEE; return { legAngle: a, hip: [0, .672, .03], tilt: -13, flex: 0, head: L(0, 2, p), arm: { at: [.29, .555, .08], axis: [0, 0, -1], pole: [.5, 0, -1] }, leg: { at: [x, y - Math.cos(a * rad) * .4455, z + Math.sin(a * rad) * .4455], yaw: 3, pitch: -a, pole: [0, 1, .5] } }; },
  },
};
const ease = (t) => t * t * (3 - 2 * t);
/** Where in the lift we are at time t (seconds): { p, phase 0|1, hold, effort } */
export function at(move, t) {
  const [a, h1, b, h2] = move.tempo, T = a + h1 + b + h2; let x = ((t % T) + T) % T;
  const r = x < a ? { p: ease(x / a), phase: 0 } : x < a + h1 ? { p: 1, phase: 0, hold: true } : x < a + h1 + b ? { p: 1 - ease((x - a - h1) / b), phase: 1 } : { p: 0, phase: 1, hold: true };
  return { ...r, T, k: x / T, effort: .35 + .65 * r.p };
}
