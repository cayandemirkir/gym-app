// One WebGL stage: figure + equipment + lights + orbit by finger.
import { THREE, loadBody, Figure, V } from './figure.js';
import { MOVES, at } from './moves.js';
export async function createStage(canvas, { base = './', interactive = true } = {}) {
  const data = await loadBody(base), r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 30), fig = new Figure(data);
  scene.add(new THREE.HemisphereLight('#fff6ea', '#a08c76', .95));
  const key = new THREE.DirectionalLight('#fff1de', 2.9), rim = new THREE.DirectionalLight('#fff4e6', 1.3), fill = new THREE.DirectionalLight('#ffffff', .5), rig = new THREE.Group();
  key.position.set(-2.2, 4.6, 1.9); rim.position.set(2.4, 2.4, -2.6); fill.position.set(2.5, 1, 2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.8, bottom: -1.5, near: .5, far: 9 }); rig.add(key, rim, fill, key.target); key.target.position.set(0, .8, 0); scene.add(rig);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.ShadowMaterial({ opacity: .2, color: '#3a2a18' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor, fig.root);
  let move, gear, sync, id, flip = 1, yaw = 0, pitch = 8, dist = 3, cy = .9, cz = 0, tYaw = 0, tPitch = 8, zoom = 1, tZoom = 1, w = 0, h = 0;
  const S = {
    fig, scene, cam, renderer: r, time: 0, speed: 1, playing: true, info: null,
    get move() { return move; }, get id() { return id; },
    /** true: left and right are swapped (stretches show the left side; the right side is the same movement in the mirror). */
    get mirror() { return flip < 0; },
    set(name, keepView, mirror) { id = name; flip = mirror ? -1 : 1; move = MOVES[name]; if (gear) { scene.remove(gear); gear.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } gear = new THREE.Group(); scene.add(gear); sync = move.build(gear); fig.root.scale.x = gear.scale.x = flip; S.time = 0; if (!keepView) { [tYaw, tPitch, dist, cy, cz = 0] = move.cam; tYaw *= flip; yaw = tYaw - 28; pitch = tPitch; tZoom = 1; } },
    view(y, p) { y *= flip; while (y - yaw > 180) y -= 360; while (y - yaw < -180) y += 360; tYaw = y; if (p != null) tPitch = p; },
    zoom(z) { tZoom = z; }, snap() { yaw = tYaw; pitch = tPitch; zoom = tZoom; },
    apply(p) { fig.pose(move.pose(p)); sync(fig); },
    frame(dt) {
      if (S.playing) S.time += dt * S.speed;
      S.info = at(move, S.time); S.apply(S.info.p);
      const k = 1 - Math.exp(-dt * 9); yaw += (tYaw - yaw) * k; pitch += (tPitch - pitch) * k; zoom += (tZoom - zoom) * k; S.render();
    },
    render() {
      const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return; if (W !== w || H !== h) { w = W; h = H; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(W, H, false); cam.aspect = W / H; }
      const wide = Math.max(1, .82 / cam.aspect), d = dist * 1.22 * wide / zoom, a = yaw * Math.PI / 180, b = pitch * Math.PI / 180;
      cam.position.set(Math.sin(a) * Math.cos(b) * d, cy + Math.sin(b) * d, cz + Math.cos(a) * Math.cos(b) * d); cam.lookAt(0, cy, cz); cam.updateProjectionMatrix(); rig.rotation.y = a * .85; r.render(scene, cam);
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
