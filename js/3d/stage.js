// One WebGL stage: figure + equipment + lights + orbit by finger.
import { THREE, loadBody, Figure, V } from './figure.js';
import { MOVES, at } from './moves.js';
export async function createStage(canvas, { base = './', interactive = true } = {}) {
  const data = await loadBody(base), r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 30), fig = new Figure(data);
  scene.add(new THREE.HemisphereLight('#fff6ea', '#a08c76', .95));
  const key = new THREE.DirectionalLight('#fff1de', 2.9), rim = new THREE.DirectionalLight('#d5fff6', 1.5), fill = new THREE.DirectionalLight('#ffffff', .5), rig = new THREE.Group();
  key.position.set(-2.2, 4.6, 1.9); rim.position.set(2.4, 2.4, -2.6); fill.position.set(2.5, 1, 2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.8, bottom: -1.5, near: .5, far: 9 }); rig.add(key, rim, fill, key.target); key.target.position.set(0, .8, 0); scene.add(rig);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.ShadowMaterial({ opacity: .2, color: '#3a2a18' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor, fig.root);
  let move, gear, sync, id, yaw = 0, pitch = 8, dist = 3, cy = .9, tYaw = 0, tPitch = 8, zoom = 1, tZoom = 1, w = 0, h = 0;
  const S = {
    fig, scene, cam, renderer: r, time: 0, speed: 1, playing: true, info: null,
    get move() { return move; }, get id() { return id; },
    set(name, keepView) { id = name; move = MOVES[name]; if (gear) { scene.remove(gear); gear.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } gear = new THREE.Group(); scene.add(gear); sync = move.build(gear); fig.highlight(move.p, move.s); S.time = 0; if (!keepView) { [tYaw, tPitch, dist, cy] = move.cam; yaw = tYaw - 28; pitch = tPitch; tZoom = 1; } },
    view(y, p) { while (y - yaw > 180) y -= 360; while (y - yaw < -180) y += 360; tYaw = y; if (p != null) tPitch = p; },
    gear(on) { gear.visible = on; },
    zoom(z) { tZoom = z; }, snap() { yaw = tYaw; pitch = tPitch; zoom = tZoom; },
    apply(p, effort = 1) { fig.pose(move.pose(p)); fig.uni.pulse.value = effort; sync(fig); },
    frame(dt) {
      if (S.playing) S.time += dt * S.speed;
      const i = S.info = at(move, S.time); if (gear.visible) S.apply(i.p, move.work ? .35 + .65 * (i.phase ? 1 - Math.abs(i.p * 2 - 1) * .4 : i.p) : i.effort); else fig.pose({ hip: [0, .945, 0], head: 0, arm: { u: [.34, -1, 0], f: [.24, -1, .22], pole: [0, 0, -1], axis: [0, -.2, -1], curl: .3 }, leg: { at: [.17, .085, 0], yaw: 10 } });
      const k = 1 - Math.exp(-dt * 9); yaw += (tYaw - yaw) * k; pitch += (tPitch - pitch) * k; zoom += (tZoom - zoom) * k; S.render();
    },
    render() {
      const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return; if (W !== w || H !== h) { w = W; h = H; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(W, H, false); cam.aspect = W / H; }
      const wide = Math.max(1, .82 / cam.aspect), d = dist * 1.22 * wide / zoom, a = yaw * Math.PI / 180, b = pitch * Math.PI / 180;
      cam.position.set(Math.sin(a) * Math.cos(b) * d, cy + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); rig.rotation.y = a * .85; r.render(scene, cam);
    },
  };
  if (interactive) {
    const pts = new Map(); let pinch = 0; canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()], q = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) tZoom = Math.min(2.4, Math.max(.8, tZoom * q / pinch)); pinch = q; } else { tYaw -= (e.clientX - o.clientX) * .55; tPitch = Math.min(60, Math.max(-6, tPitch + (e.clientY - o.clientY) * .3)); } });
    const up = e => { pts.delete(e.pointerId); pinch = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  return S;
}
