// 3D exercise figure inside the large animation box.
// There is one WebGL canvas for the whole app. render() in app.js rebuilds the page on every tap, so the same box is moved
// into the new page each time; the movement, the camera and the speed simply carry on.
// three.js and the body are loaded only when a 3D exercise is first opened. If anything fails, the still picture stays.
import { t } from './i18n.js';

/** Exercises that have a 3D movement in js/3d/moves.js. Add the id here when you add a movement. */
export const HAS_3D = new Set([
  'goblet_squat', 'pull_up', 'lat_pulldown_vbar', 'db_bench_neutral', 'db_lateral', 'leg_extension', 'leg_press', 'seated_leg_curl',
  'db_rdl', 'split_squat_db', 'standing_calf', 'chest_press_machine', 'incline_db_press_neutral', 'pec_deck', 'seated_cable_row',
  'incline_db_row', 'straight_arm_pulldown', 'face_pull', 'shoulder_press_machine', 'db_shoulder_press_neutral', 'db_hammer_curl', 'rope_pushdown',
  'cable_chest_press', 'incline_chest_press_machine', 'cable_fly', 'low_cable_fly', 'lat_pulldown_underhand', 'one_arm_pulldown',
  'row_machine', 'reverse_pec_deck', 'back_extension', 'hack_squat', 'step_up_db', 'lying_leg_curl', 'hip_thrust_machine',
  'cable_kickback', 'hip_abduction', 'hip_adduction', 'seated_calf', 'leg_press_calf', 'landmine_press', 'cable_lateral',
  'lateral_machine', 'cable_ext_rotation', 'ez_curl', 'rope_hammer_curl', 'machine_curl', 'cable_curl', 'concentration_curl',
  'vbar_pushdown', 'triceps_machine', 'db_kickback', 'single_arm_pushdown', 'dead_bug', 'plank_knees', 'plank', 'ab_crunch_machine',
  'reverse_crunch', 'cable_crunch', 'captain_knee_raise', 'pallof_hold', 'pallof_press', 'pallof_rotation', 'woodchop', 'suitcase_carry',
  'side_plank_knees', 'side_plank', 'heel_taps', 'flutter_kicks', 'lying_leg_raise', 'russian_twist', 'bicycle_crunch', 'db_side_bend',
  'one_arm_cable_row', 'db_shrug', 'incline_rear_fly', 'reverse_lunge_db',
  'arm_circles', 'open_book', 'leg_swings', 'squat_bw', 'lunge_twist', 'cat_cow', 'chest_wall', 'shoulder_cross', 'triceps_overhead', 'side_stretch',
  'quad_stand', 'calf_wall', 'hip_flexor_kneel', 'knee_to_chest', 'hamstring_lying', 'figure_four', 'lying_twist', 'childs_pose', 'sphinx', 'down_dog',
  'treadmill', 'bike', 'recumbent_bike', 'rower', 'cross_trainer', 'stair_climber',
  'push_up', 'incline_push_up', 'db_floor_press', 'db_row', 'superman', 'bird_dog', 'glute_bridge', 'clamshell', 'reverse_lunge', 'tempo_squat', 'calf_raise', 'db_curl', 'db_triceps_lying',
  'jumping_jack', 'step_jack', 'high_knees', 'skater', 'shadow_box', 'mountain_climber',
  'warrior_2', 'triangle', 'chair_pose', 'tree_pose', 'forward_fold', 'seated_fold', 'butterfly', 'seated_twist', 'thread_needle', 'legs_up_wall', 'savasana', 'neck_side',
]);
let broken = false; // WebGL doesn't work on this device
export const use3d = (id) => !broken && HAS_3D.has(id);
/** Ready-made pictures of the 3D movement (no WebGL needed): a small moving one for lists, and a sharper one that stands still. */
export const preview3d = (id) => `./img/moves/${id}.webp`;
export const still3d = (id) => `./img/moves/still/${id}.webp`;
export const PREVIEW_CACHE = 'gym-preview-v2'; // same name in sw.js
/** Stores all pictures for use without internet, one after the other (about 4.5 MB, once). A missing picture is skipped. */
export async function savePreviews() {
  if (typeof caches === 'undefined') return;
  try {
    const c = await caches.open(PREVIEW_CACHE), have = new Set((await c.keys()).map((r) => r.url));
    for (const of of [still3d, preview3d]) for (const id of HAS_3D) { const u = of(id); if (!have.has(new URL(u, location.href).href)) await c.add(u).catch(() => {}); }
  } catch (_) { /* no room or private mode: the pictures come from the internet */ }
}

const ICON = { play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3l12 7-12 7z"/></svg>', pause: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>' };
const VIEWS = { best: ['Best view'], front: ['Front view', 0], side: ['Side view', 90], back: ['Back view', 180] }; // a move can set its own front, side or back angle, for example to look past the machine
let box, stage, loading, moves, wanted = null, view = 'best', raf = 0, last = 0, seen = true, lang = '';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function labels() {
  box.querySelector('.v3-views').innerHTML = Object.entries(VIEWS).map(([k, [n]]) => `<button type="button" data-v3="${k}" class="${k === view ? 'on' : ''}">${t(n).replace(' view', '')}</button>`).join('');
  box.querySelector('[data-v3=play]').innerHTML = stage.playing ? ICON.pause : ICON.play;
  box.querySelector('[data-v3=play]').setAttribute('aria-label', t(stage.playing ? 'Pause' : 'Play'));
  const slow = box.querySelector('[data-v3=slow]'); slow.textContent = stage.speed === 1 ? '1×' : '½×'; slow.setAttribute('aria-label', t('Speed'));
  lang = document.documentElement.lang;
}
async function build() {
  const [{ createStage }, m] = await Promise.all([import('./3d/stage.js'), import('./3d/moves.js')]);
  moves = m.MOVES;
  box = document.createElement('div'); box.className = 'v3';
  box.innerHTML = '<canvas></canvas><span class="v3-phase"></span><div class="v3-play"><button type="button" data-v3="play"></button><button type="button" data-v3="slow"></button></div><div class="v3-views"></div>';
  const cv = box.querySelector('canvas');
  stage = await createStage(cv, { base: new URL('./3d/', import.meta.url).href });
  stage.playing = !reduced();
  // iPhones drop the WebGL context of a sleeping app now and then: start again with a fresh canvas.
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const el = box.parentNode; box.remove(); box = stage = loading = null; el?.classList.remove('ready'); if (el?.isConnected && !document.hidden) show(el); });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v3]'); if (!b) return; e.stopPropagation(); const v = b.dataset.v3;
    if (v === 'play') stage.playing = !stage.playing;
    else if (v === 'slow') stage.speed = stage.speed === 1 ? .5 : 1;
    else { view = v; const m = moves[stage.id], [y, p] = m.cam; if (v === 'best') stage.view(y, p); else stage.view(m[v] ?? VIEWS[v][1], 6); stage.zoom(1); }
    labels();
  });
  if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }).observe(box);
}
function loop(now) {
  raf = 0; if (!box?.isConnected) return; // the next render() starts it again
  raf = requestAnimationFrame(loop);
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  if (!seen || document.hidden) return;
  stage.frame(dt);
  const p = t(moves[stage.id].phases[stage.info.phase]), el = box.querySelector('.v3-phase'); if (el.textContent !== p) el.textContent = p;
}
async function show(el) {
  wanted = el;
  try { await (loading ||= build()); } catch (err) { console.warn('3D view not available', err); loading = null; if (navigator.onLine !== false) broken = true; return; }
  if (wanted !== el || !el.isConnected || !box) return;
  const right = !!el.dataset.mirror; // a stretch for the right side: the same movement in the mirror
  if (stage.id !== el.dataset.move || stage.mirror !== right) { view = 'best'; stage.set(el.dataset.move, false, right); labels(); }
  if (lang !== document.documentElement.lang) labels();
  if (box.parentNode !== el) el.append(box);
  el.classList.add('ready');
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
}
/** Call after every render: puts the 3D view in the front-most box that wants it (a pop-up comes last in the page). */
export function hydrate3d(root) {
  const all = root.querySelectorAll('.anim[data-move]'); if (all.length) show(all[all.length - 1]); else wanted = null;
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && wanted?.isConnected && !box) show(wanted); });
