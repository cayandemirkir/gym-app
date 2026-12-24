// The 3D movements, by exercise id (js/data/exercises.js). An exercise without an entry here keeps its GIF.
// Phase names go through t() in js/i18n.js. p goes 0 → 1 (start → end of the lift). All lengths are metres, all angles degrees.
import { THREE, V, lerp, dumbbell, bench, tower, cable, tube, box, pad, steel, frameMat, dark, cyl, mesh } from './figure.js';
const rad = Math.PI / 180, L = lerp;
const down = (deg, out = 0) => [Math.sin(out * rad), -Math.cos(deg * rad), Math.sin(deg * rad)]; // 0 = hanging, 90 = forward
const stand = { at: [.17, .085, 0], yaw: 10 };
const pair = (g) => { const d = [dumbbell(), dumbbell()]; g.add(...d); return (f) => f.handles.forEach((h, i) => { d[i].position.copy(h.p); d[i].quaternion.copy(h.q); }); };

export const MOVES = {
  goblet_squat: {
    cam: [38, 8, 3.15, .84], tempo: [1.6, .35, 1.1, .35], phases: ['Lower slowly', 'Stand up'], work: 1,
    p: ['quads', 'glutes'], s: ['adductors', 'abs'],
    build(g) { const d = dumbbell(1.35); g.add(d); return (f) => { const [a, b] = f.handles; d.position.copy(a.p).add(b.p).multiplyScalar(.5).add(V(0, -.075, 0).applyQuaternion(f.rw.chest)); d.quaternion.copy(f.rw.chest).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); }; },
    pose: (p) => ({ hip: [0, L(.945, .47, p), L(-.01, -.25, p)], tilt: L(2, 30, p), flex: L(0, -8, p), head: L(0, 4, p), arm: { inChest: true, at: [.07, .53, .235], axis: [-.6, -.75, .1], pole: [.42, -1, .1], curl: .6 }, leg: { at: [.2, .085, 0], yaw: 24, pole: [.55, .1, 1] } }),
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
};
const ease = (t) => t * t * (3 - 2 * t);
/** Where in the lift we are at time t (seconds): { p, phase 0|1, hold, effort } */
export function at(move, t) {
  const [a, h1, b, h2] = move.tempo, T = a + h1 + b + h2; let x = ((t % T) + T) % T;
  const r = x < a ? { p: ease(x / a), phase: 0 } : x < a + h1 ? { p: 1, phase: 0, hold: true } : x < a + h1 + b ? { p: 1 - ease((x - a - h1) / b), phase: 1 } : { p: 0, phase: 1, hold: true };
  return { ...r, T, k: x / T, effort: .35 + .65 * r.p };
}
