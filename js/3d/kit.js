// Parts shared by the movement files: hands, feet, seats and the machines that more than one exercise uses.
import { THREE, V, lerp, dumbbell, tower, rack, backPad, grips, cable, tube, box, pad, steel, frameMat, dark, cyl } from './figure.js';
export const rad = Math.PI / 180;
export const pair = (g) => { const d = [dumbbell(), dumbbell()]; g.add(...d); return (f) => f.handles.forEach((h, i) => { d[i].position.copy(h.p); d[i].quaternion.copy(h.q); }); };
/** Foot on its ball: the ball stays at depth z on a floor of height y, the heel is raised by `deg`. */
export const onBall = (x, z, deg, y = 0) => { const a = deg * rad, s = Math.sin(a), c = Math.cos(a); return { at: [x, y + .042 + .045 * c + .143 * s, z + .045 * s - .143 * c], pitch: deg, toe: deg }; };
export const SEAT = [0, .56, 0], FEET = { at: [.17, .085, .47], yaw: 8, pole: [.12, 1, .5] }; // sitting upright, feet flat, knees at a right angle
export const wire = (a, b) => { const c = cable(); c.userData.link(V(...a), V(...b)); return c; };
export function legPress(g, plateAt) {
  const m = frameMat(), hip = [0, .52, -.25], at = backPad(g, hip, -45, { mid: .36, len: .86, w: .4 }), s = box(.4, .07, .32, pad(), .03), sled = new THREE.Group(), plate = box(.56, .5, .035, dark(), .01), r = rack(g, 1.22, 1.6), hold = grips(g, .15); s.position.set(0, .415, -.1); s.rotation.x = -12 * rad;
  sled.add(plate, tube([-.16, -.1, .04], [-.16, -.62, .16], .05, m), tube([.16, -.1, .04], [.16, -.62, .16], .05, m), tube([-.16, .1, .04], [.16, .1, .04], .045, m), tube([-.16, -.1, .04], [-.16, .1, .04], .045, m), tube([.16, -.1, .04], [.16, .1, .04], .045, m)); g.add(sled, s);
  for (const x of [-.16, .16]) { const rail = cyl(.02, 1.1, steel()); rail.rotation.x = Math.PI / 2; rail.position.set(x, .2, .65); g.add(rail, tube([x, .03, .12], [x, .2, .12], .05, m), tube([x, .03, 1.18], [x, .2, 1.18], .05, m)); }
  g.add(tube([0, .03, -.75], [0, .03, 1.2], .07, m), tube([-.25, .03, -.75], [.25, .03, -.75], .07, m), tube([0, .37, -.12], [0, .03, -.12], .07, m), tube(at(.6), [0, .03, -.72], .05, m), tube(at(.62, .01), at(-.02, .01), .05, m), tube([-.3, .4, -.12], [.3, .4, -.12], .035, m));
  return (f) => { const z = plateAt(f); sled.position.set(0, .82, z); hold(f); r.lift((z - .43) * 1.1); };
}
/** Lat pulldown station with a seat and thigh roller. sync(clasp, height of the hands). */
export function pulldown(g) {
  const t = tower(.74), m = frameMat(), s = box(.34, .07, .36, pad(), .03), roll = cyl(.05, .5, pad()), c = cable(); s.position.set(0, .455, -.04); roll.rotation.z = Math.PI / 2; roll.position.set(0, .706, .3);
  g.add(t, s, tube([0, .44, -.04], [0, .03, -.04], .06, m), tube([0, .706, .3], [0, .706, .74], .04, m), tube([0, .03, -.12], [0, .03, .1], .06, m), roll, c);
  return (top, y) => { c.userData.link(top, V(0, 2.08, .02)); t.userData.stack.position.y = Math.max(0, 1.71 - y) * .75; };
}
/** Hip origin for a pose whose two thigh joints are at [y, z] and whose pelvis leans `tilt` degrees; jointOf is the way back. */
export const hipFrom = (y, z, tilt) => { const c = Math.cos(tilt * rad), s = Math.sin(tilt * rad); return [0, y - .004 * c + .05 * s, z - .004 * s - .05 * c]; };
export const jointOf = ([, y, z], tilt) => { const c = Math.cos(tilt * rad), s = Math.sin(tilt * rad); return [y + .004 * c - .05 * s, z + .004 * s + .05 * c]; };
/** Something that follows a bone (ankle strap, towel): o sits at `off` in the bone's frame. */
export const follow = (f, bone, o, off) => { o.position.copy(off).applyQuaternion(f.rw[bone]).add(f.pw[bone]); o.quaternion.copy(f.rw[bone]); };
export const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Part of a lift: 0 before a, 1 after b. */
export const part = (p, a, b) => ease((p - a) / (b - a));
/** Free hand resting on the hip. */
export const HIPS = { inHips: true, at: [.17, .19, .035], axis: [.2, -.25, -1], pole: [1, .1, -.5], curl: .35 }; // the free hand rests on the hip
/** Both hands on one upright handle: left hand above, right hand below. c is the middle of the grip. */
export const both = (c, axis = [0, -1, 0], o = {}) => { const n = Math.hypot(...axis), d = axis.map((x) => x / n * .042); return { arm: { at: [c[0] - d[0], c[1] - d[1], c[2] - d[2]], axis, ...o }, armR: { at: [-c[0] - d[0], c[1] + d[1], c[2] + d[2]], axis: [-axis[0], axis[1], axis[2]], ...o } }; };
/** Turn taking: side 0 then side 1, k goes 0 → 1 → 0 for each. */
export const alt = (p) => ({ side: p % 1 < .5 ? 0 : 1, k: Math.sin((p % .5) * 2 * Math.PI) ** 2 });
/**
 * One leg while walking. q: 0 heel strike → .6 toe-off → 1. s: half a step. The foot lands on the heel, rolls over flat and leaves from the toes.
 * The ground moves back by 2 s / .6 in one cycle.
 */
export function gait(q, s, x = .1, y = 0, mid = .05) {
  q = ((q % 1) + 1) % 1; const flat = (t) => mid + s - t / .6 * 2 * s, off = 48;
  if (q < .6) { const h = q < .1 ? -16 * (1 - q / .1) : 0, r = q > .34 ? off * ((q - .34) / .26) ** 1.6 : 0; if (r) return { ...onBall(x, flat(q) + .143, r, y), yaw: 5 }; return { at: [x, y + .087 - h * .0009, flat(q)], pitch: h, yaw: 5 }; }
  const w = (q - .6) / .4, a = onBall(x, flat(.6) + .143, off, y).at, e = w * w * (3 - 2 * w); return { at: [x, y + lerp(a[1] - y, .101, w) + .035 * Math.sin(Math.PI * Math.min(1, w * 1.15)), lerp(a[2], mid + s, e)], pitch: lerp(off, -16, Math.min(1, w * 1.25)), toe: off * Math.max(0, 1 - w * 3), yaw: 5 };
}
/** Marks on the ground that move with the feet. sync(p): one cycle moves them `dist` metres. */
export function track(g, dist, { y = .004, w = .5, z0 = -.75, z1 = .75 } = {}) {
  const n = 3, m = [...Array(Math.ceil((z1 - z0) / dist * n))].map(() => { const b = box(w, .004, .03, new THREE.MeshStandardMaterial({ color: '#cbbfae', roughness: .9 }), .001); b.castShadow = false; g.add(b); return b; }), len = m.length * dist / n;
  return (p) => m.forEach((b, i) => { const t = (((i / n - p) * dist) % len + len) % len, e = Math.min(1, t / .12, (len - t) / .12); b.position.set(0, y, z0 + t); b.scale.x = Math.max(.001, e); });
}
