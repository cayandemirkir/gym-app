// Gym Log 3D figure: a rigged human that performs an exercise, with the working muscles lit.
// Body mesh and rig: MakeHuman assets (CC0). Everything else is drawn by this file.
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
    const meta = await fetch(base + 'body.json').then(r => r.json()), buf = Uint8Array.from(atob(meta.bin), c => c.charCodeAt(0)).buffer;
    const { n, t } = meta; let o = 0;
    const take = (T, count) => { const a = new T(buf.slice(o, o + count * T.BYTES_PER_ELEMENT)); o += count * T.BYTES_PER_ELEMENT; return a; };
    const p16 = take(Int16Array, n * 3), index = take(Uint16Array, t * 3), si = take(Uint8Array, n * 4), sw = take(Uint8Array, n * 4);
    const cav = take(Int8Array, n), paint = take(Uint8Array, n), mus = {};
    for (const m of meta.muscles) mus[m] = take(Uint8Array, n);
    const pos = new Float32Array(n * 3); for (let i = 0; i < pos.length; i++) pos[i] = p16[i] / meta.scale;
    return { ...meta, pos, index, si, sw, cav, paint, mus };
  })();
}

const PAINT = { skin: ['#ebcdb0', '#8a664b'], shorts: ['#24433f', '#132624'], shoe: ['#33403e', '#161d1c'], hair: ['#3a2c22', '#1c1410'] };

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
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setIndex(new THREE.BufferAttribute(d.index, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(d.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(d.sw, 4, true));
    g.computeVertexNormals();
    const col = new Float32Array(d.n * 3), c = new THREE.Color(), pal = Object.values(PAINT).map(p => p.map(h => new THREE.Color(h)));
    for (let i = 0; i < d.n; i++) { const [a, b] = pal[d.paint[i]], k = d.cav[i] / 127; c.copy(a).lerp(b, k < 0 ? Math.min(1, -k * 1.15) : 0); if (k > 0) c.multiplyScalar(1 + k * .1); c.toArray(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.heat = new THREE.BufferAttribute(new Float32Array(d.n * 2), 2); g.setAttribute('heat', this.heat);
    this.uni = { pulse: { value: 1 }, hot: { value: new THREE.Color('#e23d22') }, warm: { value: new THREE.Color('#f2a27c') } };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 heat; varying vec2 vHeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeat = heat;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHeat; uniform float pulse; uniform vec3 hot; uniform vec3 warm;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float lum = clamp(dot(vColor, vec3(.33)) / .74, .62, 1.1);
          float h2 = smoothstep(.25, .6, vHeat.y), h1 = smoothstep(.25, .6, vHeat.x);
          diffuseColor.rgb = mix(diffuseColor.rgb, warm * lum, h2 * .68);
          diffuseColor.rgb = mix(diffuseColor.rgb, hot * mix(.75, 1.12, lum), h1 * mix(.72, 1., pulse));`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hot * h1 * .28 * pulse;');
    };
    this.mesh = new THREE.SkinnedMesh(g, mat); this.mesh.add(this.bone.hips); this.mesh.bind(new THREE.Skeleton(list));
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.root.add(this.mesh);
    for (const [x, y, z, r] of d.eyes) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r * .97, 20, 14), new THREE.MeshStandardMaterial({ color: '#efe9e0', roughness: .3 }));
      const iris = new THREE.Mesh(new THREE.SphereGeometry(r * .5, 16, 12), new THREE.MeshStandardMaterial({ color: '#33241a', roughness: .2 })); iris.position.z = r * .53; e.add(iris);
      e.position.set(x, y, z).sub(this.rest.head); this.bone.head.add(e);
    }
    this.sides = ['.L', '.R'].map((s, i) => this.#side(s, i ? -1 : 1));
    this.floor = .83; // rest-pose height of the hip origin above the soles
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
  highlight(primary, secondary) {
    const a = this.heat.array, m = this.d.mus; a.fill(0);
    primary.forEach(k => m[k] && m[k].forEach((v, i) => { if (!this.d.paint[i] || this.d.paint[i] === 1) a[i * 2] = Math.max(a[i * 2], v / 255); }));
    secondary.forEach(k => m[k] && m[k].forEach((v, i) => { if (!this.d.paint[i] || this.d.paint[i] === 1) a[i * 2 + 1] = Math.max(a[i * 2 + 1], v / 255); }));
    this.heat.needsUpdate = true;
  }
  /** Lights every muscle by its own amount, 0..1 (weekly map). */
  heatmap(values) {
    const a = this.heat.array, m = this.d.mus; a.fill(0);
    for (const [k, v] of Object.entries(values)) m[k]?.forEach((x, i) => { x /= 255; if (this.d.paint[i] > 1) return; if (v > .66) a[i * 2] = Math.max(a[i * 2], x); if (v > 0) a[i * 2 + 1] = Math.max(a[i * 2 + 1], x * (v > .33 ? 1 : .42)); });
    this.heat.needsUpdate = true;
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
  for (const s of [-1, 1]) for (const [x, r, w] of [[.083, .056, .036], [.117, .05, .03], [.137, .018, .012]]) { const h = cyl(r * size, w, r < .02 ? steel() : dark(), 6 * 5); h.rotation.z = Math.PI / 2; h.position.x = s * x; g.add(h); if (r > .055) { const ring = mesh(new THREE.TorusGeometry(r * size * .8, .0035, 8, 32), new THREE.MeshStandardMaterial({ color: '#e23d22', roughness: .5 })); ring.rotation.y = Math.PI / 2; ring.position.x = s * (.133); g.add(ring); } }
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
  const st = new THREE.Group(); for (let i = 0; i < 12; i++) { const b = box(.3, .038, .1, i < 6 ? new THREE.MeshStandardMaterial({ color: '#e23d22', roughness: .5 }) : dark(), .006); b.position.set(0, .1 + (11 - i) * .043, z); (i < 6 ? st : g).add(b); }
  const wheel = cyl(.05, .03, dark()); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, h - .04, .02); g.add(st, wheel); g.userData.stack = st; return g;
}
export { THREE, V, steel, dark, pad, frameMat, cyl, mesh };
