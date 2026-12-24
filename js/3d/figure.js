// Gym Log 3D figure: a rigged human that performs an exercise, in shorts and trainers.
// Body mesh and rig: MakeHuman assets (CC0); the clothes are made from it. Everything else is drawn by this file.
import * as THREE from './three.module.min.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const X = V(1, 0, 0);
export const rotX = (deg) => Q().setFromAxisAngle(X, deg * Math.PI / 180);
export const lerp = (a, b, t) => a + (b - a) * t;
const perp = (v, axis) => v.clone().addScaledVector(axis, -v.dot(axis)).normalize();
/** Rotation that takes the pair (a, b) onto (a2, b2); a is matched exactly, b as closely as possible. */
function frame(a, b, a2, b2) {
  const m = (p, q) => { const x = p.clone().normalize(), y = perp(q, x); return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
  return Q().setFromRotationMatrix(m(a2, b2).multiply(m(a, b).transpose()));
}

let bodyData;
export function loadBody(base = './') {
  return bodyData ||= (async () => {
    const d = await fetch(base + 'body.json').then(r => r.json());
    for (const p of Object.values(d.parts)) {
      const buf = Uint8Array.from(atob(p.bin), c => c.charCodeAt(0)).buffer; let o = 0; delete p.bin;
      const take = (T, count) => { const a = new T(buf.slice(o, o + count * T.BYTES_PER_ELEMENT)); o += count * T.BYTES_PER_ELEMENT; return a; };
      p.pos = Float32Array.from(take(Int16Array, p.n * 3), v => v / d.scale); p.index = take(Uint16Array, p.t * 3);
      p.si = take(Uint8Array, p.n * 4); p.sw = take(Uint8Array, p.n * 4); p.extra = new Uint8Array(buf.slice(o));
    }
    return d;
  })();
}

const C = (h) => new THREE.Color(h);
const LOOK = {
  skin: C('#dfae8e'), crease: C('#b07355'), hair: C('#2b1f18'),
  shorts: [C('#3d4d5a'), C('#2a363f')], shoes: [C('#39424a'), C('#59646d')], soles: [C('#f4f3ef')],
};

export class Figure {
  constructor(d) {
    this.d = d; this.root = new THREE.Group();
    this.rest = {}; this.bone = {}; this.par = {}; this.rw = {}; this.pw = {};
    const list = [];
    for (const [name, parent, h] of d.bones) {
      const b = new THREE.Bone(); this.rest[name] = V(...h); this.par[name] = parent;
      b.position.copy(this.rest[name]); if (parent) { b.position.sub(this.rest[parent]); this.bone[parent].add(b); }
      this.bone[name] = b; list.push(b); this.rw[name] = Q(); this.pw[name] = V();
    }
    this.root.add(this.bone.hips); this.root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(list);
    for (const [name, p] of Object.entries(d.parts)) this.#part(name, p);
    for (const [x, y, z, r] of d.eyes) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r * .97, 20, 14), new THREE.MeshStandardMaterial({ color: '#b9a99b', roughness: .45 }));
      const iris = new THREE.Mesh(new THREE.SphereGeometry(r * .68, 16, 12), new THREE.MeshStandardMaterial({ color: '#33241a', roughness: .2 })); iris.position.z = r * .345; e.add(iris);
      e.position.set(x, y, z).sub(this.rest.head); this.bone.head.add(e);
    }
    this.sides = ['.L', '.R'].map((s, i) => this.#side(s, i ? -1 : 1));
    this.floor = .83; // rest-pose height of the hip origin above the soles
  }
  /** One skinned mesh: the body, or a garment that follows the same bones. */
  #part(name, p) {
    const g = new THREE.BufferGeometry(), col = new Float32Array(p.n * 3), c = new THREE.Color();
    g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setIndex(new THREE.BufferAttribute(p.index, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(p.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(p.sw, 4, true));
    if (name === 'shoes' || name === 'soles') this.#toeBox(p, name === 'soles' ? .03 : .06);
    g.computeVertexNormals();
    for (let i = 0; i < p.n; i++) {
      if (name === 'body') { const k = (p.extra[i] << 24 >> 24) / 127, h = p.extra[p.n + i] / 255; c.copy(LOOK.skin).lerp(LOOK.crease, Math.max(0, -k)).multiplyScalar(1 + Math.max(0, k) * .06).lerp(LOOK.hair, h); }
      else { const [a, b = a] = LOOK[name]; c.copy(a).lerp(b, p.extra[i] / 255); } // main colour → waistband / collar
      c.toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: name === 'body' ? .58 : .88, side: name === 'body' ? THREE.FrontSide : THREE.DoubleSide }));
    m.bind(this.skeleton, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.root.add(m);
  }
  /** The front of the shoe follows the toe bone, so the shoe bends when the heel comes up. */
  #toeBox(p, soft) {
    const id = Object.fromEntries(this.d.bones.map(([n], i) => [n, i]));
    for (let i = 0; i < p.n; i++) {
      const s = p.pos[i * 3] > 0 ? '.L' : '.R', z = p.pos[i * 3 + 2] - this.rest['toe' + s].z, k = Math.max(0, Math.min(1, (z + soft) / (2 * soft))); if (!k) continue;
      p.si.set([id['foot' + s], id['toe' + s], 0, 0], i * 4); p.sw.set([255 - Math.round(k * 255), Math.round(k * 255), 0, 0], i * 4);
    }
  }
  #side(s, sign) {
    const r = this.rest, dir = (a, b) => r[b + s].clone().sub(r[a + s]);
    const u = dir('arm1', 'fore1'), f = dir('fore1', 'hand'), th = dir('thigh', 'shin'), sh = dir('shin', 'foot');
    const d = dir('hand', 'f31').normalize(), k = perp(r['f51' + s].clone().sub(r['f21' + s]), d); // knuckle line, index to little finger
    const palm = d.clone().cross(k).multiplyScalar(sign); // points out of the palm
    const tip = V(...this.d.tips[s][2]).sub(r['f31' + s]); if (tip.dot(palm) < 0) palm.negate();
    const grip = r['f31' + s].clone().sub(r['hand' + s]).multiplyScalar(.98).addScaledVector(palm, .034);
    return { s, sign, L1: u.length(), L2: f.length(), u: u.normalize(), f: f.normalize(), e: perp(f, u).negate(), T1: th.length(), T2: sh.length(), th: th.normalize(), sh: sh.normalize(), d, k, palm, grip };
  }
  /** Sets a bone's world rotation and works out where the bone sits. */
  #set(name, q) {
    const p = this.par[name]; this.rw[name].copy(q);
    if (p) { this.pw[name].copy(this.rest[name]).sub(this.rest[p]).applyQuaternion(this.rw[p]).add(this.pw[p]); this.bone[name].quaternion.copy(this.rw[p]).invert().multiply(q); }
    else this.bone[name].quaternion.copy(q);
  }
  static ik(from, to, a, b, pole) {
    const D = to.clone().sub(from), len = Math.min(D.length(), (a + b) * .9995); D.normalize();
    const c = (a * a + len * len - b * b) / (2 * a * len), s = Math.sqrt(Math.max(0, 1 - c * c)), side = perp(pole, D);
    const mid = from.clone().addScaledVector(D, a * c).addScaledVector(side, a * s), end = from.clone().addScaledVector(D, len);
    return { mid, end, u: mid.clone().sub(from).normalize(), f: end.clone().sub(mid).normalize(), side };
  }
  /**
   * pose = { hip:[x,y,z], tilt (deg, forward +), flex (spine bend deg), head (deg), arm, leg }
   * arm/leg describe the left side (x > 0) and are mirrored, unless armR / legR is given.
   * arm: { at:[x,y,z] handle centre | u,f: direction vectors, pole, axis (handle direction), curl, inChest, up }
   */
  pose(p) {
    this.legAngle = p.legAngle;
    const flex = p.flex || 0, base = rotX(p.tilt || 0);
    this.pw.hips.set(...p.hip); this.bone.hips.position.copy(this.pw.hips); this.#set('hips', base);
    let acc = p.tilt || 0;
    for (const [b, k] of [['spine', .35], ['mid', .35], ['chest', .3]]) { acc += flex * k; this.#set(b, rotX(acc)); }
    const h = p.head ?? 0; this.#set('neck', rotX(lerp(acc, h, .5))); this.#set('head', rotX(h));
    const chest = this.rw.chest;
    this.handles = [];
    for (const S of this.sides) {
      const { s, sign } = S, mir = (a) => V(a[0] * sign, a[1], a[2]);
      const A = (sign < 0 && p.armR) || p.arm, up = (A.up || 0) * Math.PI / 180, fw = (A.fwd || 0) * Math.PI / 180;
      this.#set('clav' + s, chest.clone().multiply(Q().setFromEuler(new THREE.Euler(0, -fw * sign, up * sign))));
      this.pw['arm1' + s].copy(this.rest['arm1' + s]).sub(this.rest['clav' + s]).applyQuaternion(this.rw['clav' + s]).add(this.pw['clav' + s]);
      const from = this.pw['arm1' + s], axis = mir(A.axis || [0, 0, 1]); axis.multiplyScalar(A.flip ? -1 : 1);
      const pole = mir(A.pole || [0, -1, -.3]); if (A.inChest) { pole.applyQuaternion(chest); axis.applyQuaternion(chest); }
      let r, hand;
      const aim = (f) => frame(S.d, S.k, f, axis);
      if (A.at) {
        const at = mir(A.at); if (A.inChest) at.sub(this.rest.chest).applyQuaternion(chest).add(this.pw.chest);
        let w = at.clone();
        for (let i = 0; i < 6; i++) { r = Figure.ik(from, w, S.L1, S.L2, pole); hand = aim(r.f); if (A.bend) hand.premultiply(Q().setFromAxisAngle(axis.clone().normalize(), A.bend * sign * Math.PI / 180)); w = at.clone().sub(S.grip.clone().applyQuaternion(hand)); }
      } else {
        const u = mir(A.u).normalize(), f = mir(A.f).normalize(), mid = from.clone().addScaledVector(u, S.L1), end = mid.clone().addScaledVector(f, S.L2);
        const bend = u.clone().sub(f); r = { u, f, mid, end, side: bend.length() > .12 ? perp(bend, end.clone().sub(from).normalize()) : pole }; hand = aim(f);
      }
      const full = frame(S.u, S.e, r.u, r.side), swing = chest.clone().multiply(Q().setFromUnitVectors(S.u, r.u.clone().applyQuaternion(chest.clone().invert())));
      this.#set('arm1' + s, swing.clone().slerp(full, .5)); this.#set('arm2' + s, full);
      const fore = frame(S.f, S.e, r.f, r.side); this.#set('fore1' + s, fore); this.#set('fore2' + s, fore.clone().slerp(hand, .6)); this.#set('hand' + s, hand);
      const c = A.curl ?? 1, ax = S.d.clone().cross(S.palm).normalize();
      for (const i of '2345') { let q = hand.clone(); [['1', 62], ['2', 88], ['3', 52]].forEach(([k, deg]) => { q = q.clone().multiply(Q().setFromAxisAngle(ax, deg * c * Math.PI / 180)); this.#set('f' + i + k + s, q); }); }
      let q = hand.clone(); [['1', 18], ['2', 30], ['3', 34]].forEach(([k, deg]) => { q = q.clone().multiply(Q().setFromAxisAngle(S.k.clone().addScaledVector(S.palm, 0).normalize(), -deg * c * sign * Math.PI / 180)); this.#set('f1' + k + s, q); });
      this.handles.push({ p: S.grip.clone().applyQuaternion(hand).add(this.pw['hand' + s]), q: Q().setFromUnitVectors(X, S.k.clone().applyQuaternion(hand)) });

      const G = (sign < 0 && p.legR) || p.leg; this.pw['thigh' + s].copy(this.rest['thigh' + s]).sub(this.rest.hips).applyQuaternion(this.rw.hips).add(this.pw.hips);
      const yaw = (G.yaw || 0) * Math.PI / 180, k = Figure.ik(this.pw['thigh' + s], mir(G.at), S.T1, S.T2, mir(G.pole || [Math.sin(yaw), 0, Math.cos(yaw)]));
      const fwd = V(0, 0, 1);
      this.#set('thigh' + s, frame(S.th, fwd, k.u, k.side)); this.#set('shin' + s, frame(S.sh, fwd, k.f, k.side));
      const foot = Q().setFromEuler(new THREE.Euler((G.pitch || 0) * Math.PI / 180, yaw * sign, 0, 'YXZ')); this.#set('foot' + s, foot); this.#set('toe' + s, foot.clone().multiply(rotX(-(G.toe || 0))));
    }
  }
}

// ───────── equipment ─────────
const steel = () => new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: .28, metalness: .85 });
const dark = () => new THREE.MeshStandardMaterial({ color: '#2b2f33', roughness: .55, metalness: .2 });
const pad = () => new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: .7 });
const frameMat = () => new THREE.MeshStandardMaterial({ color: '#e7e2da', roughness: .45, metalness: .15 });
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (r, h, m, n = 28) => mesh(new THREE.CylinderGeometry(r, r, h, n), m);
export const box = (w, h, d, m, r = .012) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
export function dumbbell(size = 1) {
  const g = new THREE.Group(), bar = cyl(.014, .15, steel()); bar.rotation.z = Math.PI / 2; g.add(bar);
  for (const s of [-1, 1]) for (const [x, r, w] of [[.083, .056, .036], [.117, .05, .03], [.137, .018, .012]]) { const h = cyl(r * size, w, r < .02 ? steel() : dark(), 6 * 5); h.rotation.z = Math.PI / 2; h.position.x = s * x; g.add(h); if (r > .055) { const ring = mesh(new THREE.TorusGeometry(r * size * .8, .0035, 8, 32), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: .5 })); ring.rotation.y = Math.PI / 2; ring.position.x = s * (.133); g.add(ring); } }
  return g;
}
export const tube = (a, b, w, m) => { const A = V(...a), B = V(...b), o = box(w, A.distanceTo(B), w, m, w * .2); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return o; };
export const cable = () => { const c = cyl(.0035, 1, dark(), 8); c.userData.link = (a, b) => { c.position.copy(a).add(b).multiplyScalar(.5); c.scale.y = a.distanceTo(b); c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); }; return c; };
export function bench(h = .45, len = 1.25) {
  const g = new THREE.Group(), m = frameMat(), top = box(.3, .075, len, pad(), .03); top.position.y = h - .037; g.add(top, tube([0, h - .1, -len * .42], [0, h - .1, len * .42], .05, m));
  for (const z of [-len * .36, len * .36]) { g.add(tube([0, h - .1, z], [0, .03, z], .05, m), tube([-.22, .025, z], [.22, .025, z], .05, m)); } return g;
}
export function tower(z, h = 2.15) {
  const g = new THREE.Group(), m = frameMat();
  for (const x of [-.2, .2]) g.add(tube([x, 0, z], [x, h, z], .06, m));
  g.add(tube([-.2, h, z], [.2, h, z], .06, m), tube([-.3, .03, z], [.3, .03, z], .07, m), tube([0, h, z], [0, h, .02], .06, m), tube([0, .03, z], [0, .03, .5], .06, m));
  const st = new THREE.Group(); for (let i = 0; i < 12; i++) { const b = box(.3, .038, .1, i < 6 ? new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: .5 }) : dark(), .006); b.position.set(0, .1 + (11 - i) * .043, z); (i < 6 ? st : g).add(b); }
  const wheel = cyl(.05, .03, dark()); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, h - .04, .02); g.add(st, wheel); g.userData.stack = st; return g;
}
const rot = (hip, tilt, y, z) => { const a = tilt * Math.PI / 180; return [0, hip[1] + y * Math.cos(a) - z * Math.sin(a), hip[2] + y * Math.sin(a) + z * Math.cos(a)]; };
/** Weight stack in a frame at depth z. sync: r.lift(metres). `front` is the side the cable leaves from (1 or -1). */
export function rack(g, z, h = 1.95) {
  const m = frameMat(), st = new THREE.Group(), rope = cable();
  for (const x of [-.2, .2]) g.add(tube([x, .03, z], [x, h, z], .05, m));
  g.add(tube([-.2, h, z], [.2, h, z], .05, m), tube([-.3, .03, z], [.3, .03, z], .07, m), st, rope);
  for (let i = 0; i < 12; i++) { const b = box(.3, .038, .1, i < 5 ? pad() : dark(), .006); b.position.set(0, .1 + (11 - i) * .043, z); (i < 5 ? st : g).add(b); }
  for (const x of [-.09, .09]) { const rod = cyl(.008, h - .06, steel()); rod.position.set(x, h / 2, z); g.add(rod); }
  return { lift(d) { st.position.y = Math.max(0, Math.min(h - .75, d)); rope.userData.link(V(0, .59 + st.position.y, z), V(0, h - .03, z)); } };
}
/** Cable station: the pulley sits at height y in front of the frame. sync: s.pull(point, rest length) draws the cable and lifts the stack. */
export function station(g, z, y, reach = .12) {
  const r = rack(g, z, 2.15), m = frameMat(), c = cable(), wheel = cyl(.045, .03, dark()), at = V(0, y, z - reach);
  wheel.rotation.z = Math.PI / 2; wheel.position.copy(at); g.add(c, wheel, tube([-.2, y, z - .02], [.2, y, z - .02], .05, m), tube([0, y, z], [0, y, z - reach], .035, m), tube([-.2, .03, z], [-.2, .03, z - .42], .06, m), tube([.2, .03, z], [.2, .03, z - .42], .06, m));
  return { at, pull(p, rest) { c.userData.link(at, p); r.lift(at.distanceTo(p) - rest); } };
}
/** Rope handle: two ends from one clasp, `len` metres to each hand. side 1: the thumbs point at the clasp, -1: the little fingers do. */
export function ropeEnds(g, side = 1, len = .2) {
  const r = [0, 1].map(() => { const a = cable(), b = cable(), k = mesh(new THREE.SphereGeometry(.022, 16, 12), dark()); a.scale.set(3.4, 1, 3.4); b.scale.set(3.4, 1, 3.4); g.add(a, b, k); return [a, b, k]; }), clasp = mesh(new THREE.SphereGeometry(.018, 14, 10), steel()); g.add(clasp);
  return (f, to) => { const e = f.handles.map(h => V(side, 0, 0).applyQuaternion(h.q)), top = f.handles.map((h, i) => h.p.clone().addScaledVector(e[i], -.05)), mid = top[0].clone().add(top[1]).multiplyScalar(.5), half = top[0].distanceTo(top[1]) / 2;
    const c = mid.clone().addScaledVector(to.clone().sub(mid).normalize(), Math.sqrt(Math.max(.0009, len * len - half * half))); f.handles.forEach((h, i) => { const end = h.p.clone().addScaledVector(e[i], .065); r[i][0].userData.link(c, top[i]); r[i][1].userData.link(top[i], end); r[i][2].position.copy(end); }); clasp.position.copy(c); return c; };
}
/** Bars that stay in the hands. */
export function grips(g, len = .13) { const h = [0, 1].map(() => { const c = cyl(.015, len, dark()); g.add(c); return c; }), z = Q().setFromAxisAngle(V(0, 0, 1), Math.PI / 2); return (f) => f.handles.forEach((k, i) => { h[i].position.copy(k.p); h[i].quaternion.copy(k.q).multiply(z); }); }
/** A pad that runs along the back (z = -.06) or the chest of somebody whose hips are at `hip`, leaning `tilt` degrees. */
export function backPad(g, hip, tilt, { mid = .33, len = .72, w = .34, z = -.06, t = .08 } = {}) { const b = box(w, len, t, pad(), .03); b.position.set(...rot(hip, tilt, mid, z + Math.sign(z) * t / 2)); b.quaternion.copy(rotX(tilt)); g.add(b); return (y, off = 0) => rot(hip, tilt, y, z + Math.sign(z) * (t + off)); }
/** Seat with an upright back rest, as on the press machines. */
export function seat(g, hip, tilt, o) {
  const m = frameMat(), top = hip[1] - .09, s = box(.38, .07, .4, pad(), .03), at = backPad(g, hip, tilt, o); s.position.set(0, top - .035, hip[2] + .13);
  g.add(s, tube([0, top - .08, hip[2] + .12], [0, .03, hip[2] + .12], .07, m), tube([-.2, .03, hip[2] + .2], [.2, .03, hip[2] + .2], .06, m), tube(at(.5, .01), at(-.12, .01), .05, m), tube([0, top - .1, hip[2] + .2], [0, top - .1, hip[2] - .2], .05, m)); return at;
}
export { THREE, V, steel, dark, pad, frameMat, cyl, mesh };
