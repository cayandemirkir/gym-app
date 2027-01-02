// Extra plans: single workouts next to the normal program, for the gym or at home (Today → "Something different today?").
// They never move the A/B/C rotation, the training number or the phase. Built by js/extras.js.
// cat: stretch | full | muscle | cardio. kind = colour in lists (S stretch, X strength, K cardio). met: 2024 Adult Compendium (pacompendium.com).

export const PLACES = [['gym', '🏋️', 'Gym'], ['db', '🏠', 'Home, with dumbbells'], ['home', '🏠', 'Home, no equipment']];
export const CATS = {
  stretch: { name: 'Stretch & recovery', sub: 'Yoga poses, calm and supple', pic: 'warrior_2', mins: [10, 20, 30] },
  full: { name: 'Full body', sub: 'One or two moves per muscle group', pic: 'push_up', mins: [20, 30, 45] },
  muscle: { name: 'One muscle', sub: 'Chest, legs, biceps…', pic: 'db_curl', mins: [20, 30, 45] },
  cardio: { name: 'Cardio', sub: 'Steady or intervals', pic: 'jumping_jack', mins: [15, 20, 30] },
};

// ── strength ──
// Each slot: gym / db / home → exercises for that place. The first slots come first, a shorter workout drops the last ones.
// A slot without a choice for the place is left out. `first` of a muscle plan is the big lift, the others rotate each time.
const FULL = [
  { gym: ['leg_press', 'goblet_squat', 'hack_squat'], db: ['goblet_squat', 'reverse_lunge_db'], home: ['tempo_squat', 'reverse_lunge'] },
  { gym: ['chest_press_machine', 'db_bench_neutral', 'cable_chest_press'], db: ['db_floor_press', 'push_up'], home: ['push_up', 'incline_push_up'] },
  { gym: ['seated_cable_row', 'lat_pulldown_vbar', 'row_machine'], db: ['db_row'], home: ['superman'] },
  { gym: ['seated_leg_curl', 'db_rdl', 'hip_thrust_machine'], db: ['db_rdl', 'glute_bridge'], home: ['glute_bridge'] },
  { core: true },
  { gym: ['shoulder_press_machine', 'cable_lateral', 'db_lateral'], db: ['db_lateral', 'db_shoulder_press_neutral'], home: ['clamshell'] },
  { gym: ['rope_hammer_curl', 'rope_pushdown', 'standing_calf'], db: ['db_curl', 'db_triceps_lying'], home: ['calf_raise'] },
];
const CORE = { gym: ['plank', 'pallof_press', 'dead_bug', 'cable_crunch', 'side_plank', 'heel_taps', 'bird_dog'], db: ['plank', 'dead_bug', 'side_plank', 'heel_taps', 'bird_dog', 'bicycle_crunch', 'reverse_crunch'] };
CORE.home = CORE.db;
export const CORE_FILL = CORE;

export const PLANS = {
  X_YOGA: {
    cat: 'stretch', kind: 'S', name: 'Yoga flow', pic: 'triangle', sub: 'Strong legs, open hips, calm head', met: 2.3,
    // [exercise, importance]: 1 is always in, 2 and 3 fill longer plans. The order is the order of the flow: standing, floor, rest.
    poses: [['cat_cow', 1], ['down_dog', 2], ['chair_pose', 2], ['warrior_2', 1], ['triangle', 1], ['tree_pose', 3], ['forward_fold', 2], ['childs_pose', 1], ['thread_needle', 3], ['seated_fold', 1], ['butterfly', 3], ['seated_twist', 3], ['sphinx', 3], ['savasana', 1]],
  },
  X_RECOVER: {
    cat: 'stretch', kind: 'S', name: 'Recovery', pic: 'legs_up_wall', sub: 'Easy floor stretches after hard days', met: 2.3,
    poses: [['cat_cow', 2], ['childs_pose', 1], ['thread_needle', 3], ['hip_flexor_kneel', 3], ['knee_to_chest', 2], ['figure_four', 1], ['hamstring_lying', 1], ['lying_twist', 1], ['butterfly', 3], ['legs_up_wall', 1], ['savasana', 2]],
  },
  X_HIPS: {
    cat: 'stretch', kind: 'S', name: 'Hips & legs', pic: 'butterfly', sub: 'For tight hips, thighs and calves', met: 2.3,
    poses: [['leg_swings', 2], ['lunge_twist', 3], ['quad_stand', 1], ['calf_wall', 2], ['hip_flexor_kneel', 1], ['triangle', 3], ['butterfly', 1], ['seated_fold', 2], ['figure_four', 1], ['hamstring_lying', 1], ['knee_to_chest', 3], ['savasana', 3]],
  },
  X_BACK: {
    cat: 'stretch', kind: 'S', name: 'Back, neck & shoulders', pic: 'thread_needle', sub: 'Good after a day at a desk', met: 2.3,
    poses: [['neck_side', 1], ['arm_circles', 2], ['shoulder_cross', 2], ['chest_wall', 1], ['side_stretch', 2], ['triceps_overhead', 3], ['cat_cow', 1], ['thread_needle', 1], ['open_book', 2], ['childs_pose', 1], ['sphinx', 3], ['seated_twist', 3], ['lying_twist', 3], ['savasana', 3]],
  },
  X_FULL: { cat: 'full', kind: 'X', name: 'Full body', sub: 'Every muscle group once', met: 3.5, slots: FULL },
  X_CHEST: {
    cat: 'muscle', kind: 'X', name: 'Chest', map: ['chest'], met: 3.5,
    gym: { first: ['chest_press_machine', 'db_bench_neutral', 'incline_chest_press_machine'], more: ['pec_deck', 'incline_db_press_neutral', 'cable_fly', 'cable_chest_press', 'low_cable_fly'] },
    db: { first: ['db_floor_press'], more: ['push_up', 'incline_push_up'] }, home: { first: ['push_up'], more: ['incline_push_up'] },
  },
  X_LATS: {
    cat: 'muscle', kind: 'X', name: 'Back', map: ['lats', 'upper_back', 'lower_back'], met: 3.5,
    gym: { first: ['lat_pulldown_vbar', 'seated_cable_row', 'one_arm_pulldown'], more: ['row_machine', 'face_pull', 'straight_arm_pulldown', 'back_extension', 'reverse_pec_deck', 'one_arm_cable_row'] },
    db: { first: ['db_row'], more: ['superman', 'db_rdl', 'db_shrug'] }, home: { first: ['superman'], more: ['bird_dog', 'glute_bridge'], note: 'Without weights this trains mostly the lower back. For the upper back you need dumbbells or the gym.' },
  },
  X_SHOULDERS: {
    cat: 'muscle', kind: 'X', name: 'Shoulders', map: ['front_delt', 'side_delt', 'rear_delt'], met: 3.5,
    gym: { first: ['shoulder_press_machine', 'db_shoulder_press_neutral', 'landmine_press'], more: ['cable_lateral', 'face_pull', 'db_lateral', 'reverse_pec_deck', 'cable_ext_rotation', 'lateral_machine'] },
    db: { first: ['db_shoulder_press_neutral'], more: ['db_lateral', 'db_shrug'] },
  },
  X_BICEPS: {
    cat: 'muscle', kind: 'X', name: 'Biceps', map: ['biceps'], met: 3.5,
    gym: { first: ['ez_curl', 'cable_curl', 'machine_curl'], more: ['rope_hammer_curl', 'concentration_curl', 'db_hammer_curl', 'db_curl'] },
    db: { first: ['db_curl'], more: ['db_hammer_curl', 'concentration_curl'] },
  },
  X_TRICEPS: {
    cat: 'muscle', kind: 'X', name: 'Triceps', map: ['triceps'], met: 3.5,
    gym: { first: ['rope_pushdown', 'triceps_machine', 'vbar_pushdown'], more: ['single_arm_pushdown', 'db_triceps_lying', 'db_kickback'] },
    db: { first: ['db_triceps_lying'], more: ['db_floor_press', 'push_up'] },
  },
  X_LEGS: {
    cat: 'muscle', kind: 'X', name: 'Legs', map: ['quads', 'hamstrings', 'calves'], met: 3.5,
    gym: { first: ['leg_press', 'hack_squat', 'goblet_squat'], more: ['seated_leg_curl', 'leg_extension', 'standing_calf', 'split_squat_db', 'hip_abduction', 'lying_leg_curl', 'seated_calf'] },
    db: { first: ['goblet_squat'], more: ['db_rdl', 'reverse_lunge_db', 'glute_bridge', 'calf_raise'] }, home: { first: ['tempo_squat'], more: ['glute_bridge', 'reverse_lunge', 'calf_raise', 'clamshell'] },
  },
  X_GLUTES: {
    cat: 'muscle', kind: 'X', name: 'Glutes', map: ['glutes'], met: 3.5,
    gym: { first: ['hip_thrust_machine', 'db_rdl'], more: ['cable_kickback', 'hip_abduction', 'step_up_db', 'glute_bridge'] },
    db: { first: ['db_rdl'], more: ['glute_bridge', 'reverse_lunge_db', 'clamshell', 'goblet_squat'] }, home: { first: ['glute_bridge'], more: ['reverse_lunge', 'clamshell', 'tempo_squat'] },
  },
  X_CORE: { cat: 'muscle', kind: 'X', name: 'Core', map: ['abs', 'obliques'], met: 2.8, core: true, gym: {}, db: {}, home: {} },

  // ── cardio ──
  X_STEADY: { cat: 'cardio', kind: 'K', name: 'Steady cardio', sub: 'One machine, a pace at which you can still talk', places: ['gym'], met: 2.3, steady: true },
  // 10 × 1 min hard, 1 min easy: a common interval plan (Gibala group, PMC3381816)
  X_INTERVAL: { cat: 'cardio', kind: 'K', name: 'Intervals on a machine', sub: '1 minute fast, 1 minute easy', places: ['gym'], met: 7, work: 60, easy: 60, rounds: { 15: 5, 20: 6, 30: 10 } },
  X_HIIT: { cat: 'cardio', kind: 'K', name: 'Cardio without equipment', sub: '40 s on, 20 s rest. With jumps', met: 7, work: 40, easy: 20, moves: ['jumping_jack', 'shadow_box', 'high_knees', 'skater', 'mountain_climber'], rounds: { 15: 2, 20: 3, 30: 5 } },
  X_LOW: { cat: 'cardio', kind: 'K', name: 'Gentle cardio, no jumps', sub: '45 s on, 15 s rest. Quiet and easy on the knees', met: 3.8, work: 45, easy: 15, moves: ['step_jack', 'shadow_box', 'squat_bw', 'arm_circles'], rounds: { 15: 3, 20: 4, 30: 6 } },
};
/** Rep ranges that fit the move; everything else uses 8–12 for the big lift and 10–15 for the others. */
export const REPS = { push_up: [5, 15], incline_push_up: [8, 20], superman: [8, 15], glute_bridge: [10, 20], clamshell: [12, 20], reverse_lunge: [8, 15], tempo_squat: [8, 15], calf_raise: [12, 25] };
/** Which exercises can be done where: by the equipment in the library. */
const BODY = ['Body weight', 'Mat', 'Body weight + support', 'Mat + wall', 'Bench / mat'];
export const fitsPlace = (ex, place) => !place || place === 'gym' || BODY.includes(ex.equip) || (place === 'db' && (/^Dumbbells?$/.test(ex.equip) || ex.id === 'db_shoulder_press_neutral')); // the seated press also works on a chair
