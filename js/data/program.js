// Training program: A/B/C rotation.
// Core is in 2 of the 3 workouts (B: 2 exercises, C: 1). A gets an extra posture/back slot instead.
// role 'main'  → exercise stays the same for a 4-week block (so progress is measurable), then rotates.
// role 'acc'   → rotates every time this workout comes around (variety).
// phase        → slot is added from that phase (1: sessions 1–15 = 5 exercises, 2: 16–30 = 6, 3: 31+ = 7).
// Every slot has ≥3 options, so the Swap sheet always offers ≥2 alternatives.

export const WARMUP_MACHINES = ['treadmill', 'bike', 'rower', 'cross_trainer', 'stair_climber', 'recumbent_bike'];

export const TEMPLATES = {
  A: {
    name: 'Chest + Back',
    shoulderPrep: true,
    slots: [
      { id: 'A_chest_main', name: 'Chest press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120,
        options: ['chest_press_machine', 'db_bench_neutral', 'cable_chest_press', 'incline_chest_press_machine'] },
      { id: 'A_vpull_main', name: 'Vertical pull', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120,
        options: ['lat_pulldown_vbar', 'one_arm_pulldown', 'lat_pulldown_underhand'] },
      { id: 'A_chest_iso', name: 'Chest fly', role: 'acc', phase: 1, sets: 3, reps: [10, 15], rest: 75,
        options: ['pec_deck', 'cable_fly', 'low_cable_fly'] },
      { id: 'A_row', name: 'Row', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90,
        options: ['seated_cable_row', 'row_machine', 'incline_db_row'] },
      { id: 'A_posture', name: 'Posture / rear shoulder', role: 'acc', phase: 1, sets: 3, reps: [12, 15], rest: 60,
        options: ['face_pull', 'reverse_pec_deck', 'straight_arm_pulldown'] },
      { id: 'A_incline', name: 'Upper chest', role: 'acc', phase: 2, sets: 3, reps: [10, 12], rest: 90,
        options: ['incline_chest_press_machine', 'incline_db_press_neutral', 'low_cable_fly'] },
      { id: 'A_lowback', name: 'Lower back', role: 'acc', phase: 3, sets: 2, reps: [10, 15], rest: 60,
        options: ['back_extension', 'db_rdl', 'hip_thrust_machine'] },
    ],
    finishers: [
      ['goblet_squat', 'db_lateral', 'rope_hammer_curl', 'rope_pushdown'],
      ['leg_press', 'cable_lateral', 'db_hammer_curl', 'vbar_pushdown'],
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
      ['cable_chest_press', 'seated_cable_row', 'db_lateral'],
      ['chest_press_machine', 'lat_pulldown_vbar', 'face_pull'],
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
      ['goblet_squat', 'chest_press_machine', 'seated_cable_row'],
      ['leg_extension', 'cable_chest_press', 'lat_pulldown_vbar', 'seated_leg_curl'],
    ],
  },
};

export const ROTATION = ['A', 'B', 'C'];
export const FINISHER = { rounds: 2, reps: [12, 15], rest: 45 };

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
};
export const CORE_ORDER = ['brace', 'flexion', 'antirot', 'lateral'];

export const SHOULDER_PREP = [
  'Cable external rotation: 1 × 15 each arm, very light',
  'Face pull: 1 × 15, light',
  'Arm circles: 10 forward, 10 backward',
];
