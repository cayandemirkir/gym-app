// Training program: A/B/C rotation.
// Core is in 2 of the 3 workouts (B: 2 exercises, C: 1). A gets an extra posture/back slot instead.
// role 'main'  → exercise stays the same for a 4-week block (so progress is measurable), then rotates.
// role 'acc'   → rotates every time this workout comes around (variety).
// phase        → slot is added from that phase (1: sessions 1–15 = 5 exercises, 2: 16–30 = 6, 3: 31+ = 7).
// Every slot has ≥3 options, so the Swap sheet always offers ≥2 alternatives.
// alts → extra choices shown only in the Swap sheet. They are never picked automatically, so adding one
//         doesn't change which exercise the rotation gives you (options must stay as they are for that reason).

export const WARMUP_MACHINES = ['treadmill', 'bike', 'rower', 'cross_trainer', 'stair_climber', 'recumbent_bike'];

export const TEMPLATES = {
  A: {
    name: 'Chest + Back',
    shoulderPrep: true,
    slots: [
      { id: 'A_chest_main', name: 'Chest press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120,
        options: ['chest_press_machine', 'db_bench_neutral', 'cable_chest_press', 'incline_chest_press_machine'], alts: ['pec_deck'] },
      { id: 'A_vpull_main', name: 'Vertical pull', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120,
        options: ['lat_pulldown_vbar', 'one_arm_pulldown', 'lat_pulldown_underhand'], alts: ['reverse_pec_deck'] },
      { id: 'A_chest_iso', name: 'Chest fly', role: 'acc', phase: 1, sets: 3, reps: [10, 15], rest: 75,
        options: ['pec_deck', 'cable_fly', 'low_cable_fly'] },
      { id: 'A_row', name: 'Row', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90,
        options: ['seated_cable_row', 'row_machine', 'incline_db_row'], alts: ['reverse_pec_deck'] },
      { id: 'A_posture', name: 'Posture / rear shoulder', role: 'acc', phase: 1, sets: 3, reps: [12, 15], rest: 60,
        options: ['face_pull', 'reverse_pec_deck', 'straight_arm_pulldown'] },
      { id: 'A_incline', name: 'Upper chest', role: 'acc', phase: 2, sets: 3, reps: [10, 12], rest: 90,
        options: ['incline_chest_press_machine', 'incline_db_press_neutral', 'low_cable_fly'], alts: ['pec_deck'] },
      { id: 'A_lowback', name: 'Lower back', role: 'acc', phase: 3, sets: 2, reps: [10, 15], rest: 60,
        options: ['back_extension', 'db_rdl', 'hip_thrust_machine'] },
    ],
    finishers: [
      ['goblet_squat', 'db_lateral'],
      ['leg_press', 'rope_hammer_curl'],
    ],
  },
  B: {
    name: 'Legs + Core',
    shoulderPrep: false,
    slots: [
      { id: 'B_squat_main', name: 'Squat pattern', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120,
        options: ['leg_press', 'hack_squat', 'goblet_squat'] },
      { id: 'B_ham_main', name: 'Hamstrings', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 90,
        options: ['seated_leg_curl', 'lying_leg_curl', 'db_rdl'] },
      { id: 'B_leg_acc', name: 'Quads / glutes', role: 'acc', phase: 1, sets: 3, reps: [10, 15], rest: 90,
        options: ['leg_extension', 'split_squat_db', 'step_up_db', 'hip_thrust_machine'] },
      { id: 'B_core1', name: 'Core', role: 'core', phase: 1 },
      { id: 'B_core2', name: 'Core', role: 'core', phase: 1 },
      { id: 'B_calves', name: 'Calves', role: 'acc', phase: 2, sets: 3, reps: [12, 15], rest: 60,
        options: ['standing_calf', 'seated_calf', 'leg_press_calf'] },
      { id: 'B_hips', name: 'Hips / glutes', role: 'acc', phase: 3, sets: 3, reps: [12, 15], rest: 60,
        options: ['hip_abduction', 'cable_kickback', 'hip_adduction'] },
    ],
    finishers: [
      ['cable_chest_press', 'seated_cable_row'],
      ['chest_press_machine', 'face_pull'],
    ],
  },
  C: {
    name: 'Shoulders + Arms',
    shoulderPrep: true,
    slots: [
      { id: 'C_press_main', name: 'Shoulder press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120,
        options: ['shoulder_press_machine', 'landmine_press', 'db_shoulder_press_neutral'] },
      { id: 'C_lateral', name: 'Side delts', role: 'acc', phase: 1, sets: 3, reps: [12, 15], rest: 60,
        options: ['cable_lateral', 'db_lateral', 'lateral_machine'] },
      { id: 'C_biceps', name: 'Biceps', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 75,
        options: ['rope_hammer_curl', 'ez_curl', 'db_hammer_curl', 'machine_curl'] },
      { id: 'C_triceps', name: 'Triceps', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 75,
        options: ['rope_pushdown', 'vbar_pushdown', 'triceps_machine', 'db_kickback'] },
      { id: 'C_core1', name: 'Core', role: 'core', phase: 1 },
      { id: 'C_rear', name: 'Rear delts / rotator cuff', role: 'acc', phase: 2, sets: 3, reps: [12, 15], rest: 60,
        options: ['face_pull', 'reverse_pec_deck', 'cable_ext_rotation'] },
      { id: 'C_arms2', name: 'Arms (2nd)', role: 'acc', phase: 3, sets: 2, reps: [12, 15], rest: 60,
        options: ['concentration_curl', 'single_arm_pushdown', 'cable_curl'] },
    ],
    finishers: [
      ['goblet_squat', 'seated_cable_row'],
      ['leg_extension', 'cable_chest_press'],
    ],
  },
  // Core-only workout from the Core tab: every ladder skill at your level, no warm-up, no finisher.
  CORE: { name: 'Core workout', shoulderPrep: false, slots: [], finishers: [[]] },
  // Exercises of a non-core focus area logged on their own from the focus tab (biceps, triceps…).
  FOCUS: { name: 'Extra workout', shoulderPrep: false, slots: [], finishers: [[]] },
};

export const ROTATION = ['A', 'B', 'C'];
// Finisher: 2 moves × 2 rounds, light, ~5 minutes.
export const FINISHER = { rounds: 2, reps: [12, 15], rest: 40 };

// ───────── CORE LADDER ─────────
// Four skills, each a ladder. Level 1 is deliberately easy.
// You move up only after hitting the target in 2 sessions in a row. The app never moves you down by itself.
// "Easy day" uses one level lower, counts as done and keeps the streak.
export const CORE_SKILLS = {
  brace: {
    name: 'Bracing', why: 'Keeps your belly tight under load. The base of everything.',
    levels: [
      { ex: 'dead_bug', sets: 2, target: 6, unit: 'reps', side: true },
      { ex: 'dead_bug', sets: 3, target: 8, unit: 'reps', side: true },
      { ex: 'plank_knees', sets: 3, target: 20, unit: 'sec' },
      { ex: 'plank', sets: 3, target: 20, unit: 'sec' },
      { ex: 'plank', sets: 3, target: 30, unit: 'sec' },
      { ex: 'plank', sets: 3, target: 45, unit: 'sec' },
      { ex: 'plank', sets: 3, target: 60, unit: 'sec' },
    ],
  },
  flexion: {
    name: 'Crunch strength', why: 'The classic "six-pack" muscle, trained safely.',
    levels: [
      { ex: 'ab_crunch_machine', sets: 2, target: 10, unit: 'reps' },
      { ex: 'ab_crunch_machine', sets: 3, target: 12, unit: 'reps' },
      { ex: 'reverse_crunch', sets: 2, target: 8, unit: 'reps' },
      { ex: 'reverse_crunch', sets: 3, target: 10, unit: 'reps' },
      { ex: 'cable_crunch', sets: 3, target: 12, unit: 'reps' },
      { ex: 'captain_knee_raise', sets: 3, target: 8, unit: 'reps' },
      { ex: 'captain_knee_raise', sets: 3, target: 12, unit: 'reps' },
    ],
  },
  antirot: {
    name: 'Anti-rotation', why: 'Resisting twisting: protects the lower back, sharpens the waist.',
    levels: [
      { ex: 'pallof_hold', sets: 2, target: 15, unit: 'sec', side: true },
      { ex: 'pallof_press', sets: 2, target: 8, unit: 'reps', side: true },
      { ex: 'pallof_press', sets: 3, target: 10, unit: 'reps', side: true },
      { ex: 'woodchop', sets: 3, target: 10, unit: 'reps', side: true },
      { ex: 'pallof_rotation', sets: 3, target: 10, unit: 'reps', side: true },
      { ex: 'pallof_rotation', sets: 3, target: 12, unit: 'reps', side: true },
    ],
  },
  lateral: {
    name: 'Side core', why: 'Obliques: posture and a stable trunk when carrying things.',
    levels: [
      { ex: 'suitcase_carry', sets: 2, target: 20, unit: 'sec', side: true },
      { ex: 'suitcase_carry', sets: 2, target: 30, unit: 'sec', side: true },
      { ex: 'side_plank_knees', sets: 2, target: 15, unit: 'sec', side: true },
      { ex: 'side_plank', sets: 2, target: 20, unit: 'sec', side: true },
      { ex: 'side_plank', sets: 3, target: 25, unit: 'sec', side: true },
      { ex: 'suitcase_carry', sets: 3, target: 40, unit: 'sec', side: true },
    ],
  },
  lower: {
    name: 'Lower abs', why: 'The lower part of the belly and hip control. Flat-back, wrist-free moves.',
    levels: [
      { ex: 'heel_taps', sets: 2, target: 10, unit: 'reps', side: true },
      { ex: 'heel_taps', sets: 3, target: 12, unit: 'reps', side: true },
      { ex: 'flutter_kicks', sets: 2, target: 20, unit: 'sec' },
      { ex: 'flutter_kicks', sets: 3, target: 30, unit: 'sec' },
      { ex: 'lying_leg_raise', sets: 3, target: 8, unit: 'reps' },
      { ex: 'lying_leg_raise', sets: 3, target: 12, unit: 'reps' },
    ],
  },
};
// New skills are only ever added at the END of this list, so saved core progress keeps pointing at the right skill.
export const CORE_ORDER = ['brace', 'flexion', 'antirot', 'lateral', 'lower'];

// Extra core moves you can add to any workout from the Core tab or the "+ Add core exercise" button.
// They are logged like any other exercise but don't move the ladder levels.
export const CORE_EXTRAS = [
  { ex: 'plank', sets: 3, target: 30, unit: 'sec' },
  { ex: 'side_plank', sets: 2, target: 20, unit: 'sec', side: true },
  { ex: 'dead_bug', sets: 3, target: 8, unit: 'reps', side: true },
  { ex: 'russian_twist', sets: 3, target: 12, unit: 'reps', side: true },
  { ex: 'bicycle_crunch', sets: 3, target: 12, unit: 'reps', side: true },
  { ex: 'heel_taps', sets: 3, target: 12, unit: 'reps', side: true },
  { ex: 'flutter_kicks', sets: 3, target: 30, unit: 'sec' },
  { ex: 'lying_leg_raise', sets: 3, target: 10, unit: 'reps' },
  { ex: 'reverse_crunch', sets: 3, target: 10, unit: 'reps' },
  { ex: 'db_side_bend', sets: 2, target: 12, unit: 'reps', side: true },
  { ex: 'pallof_press', sets: 2, target: 10, unit: 'reps', side: true },
  { ex: 'cable_crunch', sets: 3, target: 12, unit: 'reps' },
];

// A core-only workout (started from the Core tab). Not part of the A → B → C rotation.
export const CORE_TEMPLATE = 'CORE';

export const SHOULDER_PREP = [
  'Cable external rotation: 1 × 15 each arm, very light',
  'Face pull: 1 × 15, light',
  'Arm circles: 10 forward, 10 backward',
];

// ───────── FOCUS AREA ─────────
// The extra part of the program. 'core' = the core ladder (as before). Any other area replaces the core slots of
// B/C (and the extras on longer workouts) with exercises for that muscle, and the Core tab shows that area instead.
export const FOCUS_AREAS = {
  core: { name: 'Core', ex: [] },
  biceps: { name: 'Biceps', ex: ['machine_curl', 'rope_hammer_curl', 'cable_curl', 'db_hammer_curl', 'ez_curl', 'concentration_curl'] },
  triceps: { name: 'Triceps', ex: ['rope_pushdown', 'vbar_pushdown', 'triceps_machine', 'single_arm_pushdown', 'db_kickback'] },
  shoulders: { name: 'Shoulders', ex: ['cable_lateral', 'lateral_machine', 'db_lateral', 'face_pull', 'reverse_pec_deck', 'cable_ext_rotation'] },
  chest: { name: 'Chest', ex: ['pec_deck', 'cable_fly', 'low_cable_fly', 'cable_chest_press', 'chest_press_machine'] },
  back: { name: 'Back', ex: ['seated_cable_row', 'lat_pulldown_vbar', 'straight_arm_pulldown', 'row_machine', 'one_arm_pulldown', 'face_pull'] },
  legs: { name: 'Legs', ex: ['leg_extension', 'seated_leg_curl', 'leg_press', 'hip_thrust_machine', 'standing_calf', 'split_squat_db'] },
  glutes: { name: 'Glutes', ex: ['hip_thrust_machine', 'cable_kickback', 'hip_abduction', 'db_rdl', 'step_up_db'] },
};
export const FOCUS_SET = { sets: 3, reps: [10, 15], rest: 90 };
export const FOCUS_TEMPLATE = 'FOCUS';
// Workout length: 45 min = the normal plan. 30 min: 2 fewer main exercises, 1 fewer finisher move. 60 min: 2 more + 1 more.
export const DURATIONS = [30, 45, 60];
