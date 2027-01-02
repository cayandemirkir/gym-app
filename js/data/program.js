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
        options: ['lat_pulldown_vbar', 'one_arm_pulldown', 'lat_pulldown_underhand'], alts: ['pull_up', 'reverse_pec_deck'] },
      { id: 'A_chest_iso', name: 'Chest fly', role: 'acc', phase: 1, sets: 3, reps: [10, 15], rest: 75,
        options: ['pec_deck', 'cable_fly', 'low_cable_fly'] },
      { id: 'A_row', name: 'Row', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90,
        options: ['seated_cable_row', 'row_machine', 'incline_db_row'], alts: ['reverse_pec_deck', 'one_arm_cable_row'] },
      { id: 'A_posture', name: 'Posture / rear shoulder', role: 'acc', phase: 1, sets: 3, reps: [12, 15], rest: 60,
        options: ['face_pull', 'reverse_pec_deck', 'straight_arm_pulldown'], alts: ['incline_rear_fly', 'db_shrug'] },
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
        options: ['leg_extension', 'split_squat_db', 'step_up_db', 'hip_thrust_machine'], alts: ['reverse_lunge_db'] },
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
        options: ['face_pull', 'reverse_pec_deck', 'cable_ext_rotation'], alts: ['incline_rear_fly'] },
      { id: 'C_arms2', name: 'Arms (2nd)', role: 'acc', phase: 3, sets: 2, reps: [12, 15], rest: 60,
        options: ['concentration_curl', 'single_arm_pushdown', 'cable_curl'] },
    ],
    finishers: [
      ['goblet_squat', 'seated_cable_row'],
      ['leg_extension', 'cable_chest_press'],
    ],
  },
  // ───── more workouts, used when you train 2, 4, 5 or 6 days a week (Settings → Days a week) ─────
  // Built from the same exercise lists as A/B/C, so the weights you know carry over (progress is per exercise).
  F1: {
    name: 'Full body 1', kind: 'A', shoulderPrep: true,
    slots: [
      { id: 'F1_squat', name: 'Squat pattern', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['leg_press', 'hack_squat', 'goblet_squat'] },
      { id: 'F1_chest', name: 'Chest press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['chest_press_machine', 'db_bench_neutral', 'cable_chest_press', 'incline_chest_press_machine'], alts: ['pec_deck'] },
      { id: 'F1_vpull', name: 'Vertical pull', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['lat_pulldown_vbar', 'one_arm_pulldown', 'lat_pulldown_underhand'], alts: ['pull_up'] },
      { id: 'F1_ham', name: 'Hamstrings', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90, options: ['seated_leg_curl', 'lying_leg_curl', 'db_rdl'] },
      { id: 'F1_core', name: 'Core', role: 'core', phase: 1 },
      { id: 'F1_lateral', name: 'Side delts', role: 'acc', phase: 2, sets: 3, reps: [12, 15], rest: 60, options: ['cable_lateral', 'db_lateral', 'lateral_machine'] },
      { id: 'F1_biceps', name: 'Biceps', role: 'acc', phase: 3, sets: 2, reps: [10, 12], rest: 75, options: ['rope_hammer_curl', 'ez_curl', 'db_hammer_curl', 'machine_curl'] },
    ],
    finishers: [['rope_hammer_curl', 'standing_calf'], ['db_hammer_curl', 'face_pull']],
  },
  F2: {
    name: 'Full body 2', kind: 'C', shoulderPrep: true,
    slots: [
      { id: 'F2_press', name: 'Shoulder press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['shoulder_press_machine', 'landmine_press', 'db_shoulder_press_neutral'] },
      { id: 'F2_row', name: 'Row', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['seated_cable_row', 'row_machine', 'incline_db_row'], alts: ['reverse_pec_deck', 'one_arm_cable_row'] },
      { id: 'F2_legs', name: 'Quads / glutes', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['split_squat_db', 'leg_press', 'step_up_db', 'hip_thrust_machine'], alts: ['reverse_lunge_db'] },
      { id: 'F2_ham', name: 'Hamstrings', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90, options: ['lying_leg_curl', 'seated_leg_curl', 'db_rdl'] },
      { id: 'F2_core', name: 'Core', role: 'core', phase: 1 },
      { id: 'F2_triceps', name: 'Triceps', role: 'acc', phase: 2, sets: 3, reps: [10, 12], rest: 75, options: ['rope_pushdown', 'vbar_pushdown', 'triceps_machine', 'db_kickback'] },
      { id: 'F2_rear', name: 'Rear delts / rotator cuff', role: 'acc', phase: 3, sets: 2, reps: [12, 15], rest: 60, options: ['face_pull', 'reverse_pec_deck', 'cable_ext_rotation'], alts: ['incline_rear_fly'] },
    ],
    finishers: [['rope_pushdown', 'leg_extension'], ['vbar_pushdown', 'seated_calf']],
  },
  U1: {
    name: 'Upper body 1', kind: 'A', shoulderPrep: true,
    slots: [
      { id: 'U1_chest', name: 'Chest press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['chest_press_machine', 'db_bench_neutral', 'cable_chest_press', 'incline_chest_press_machine'], alts: ['pec_deck'] },
      { id: 'U1_vpull', name: 'Vertical pull', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['lat_pulldown_vbar', 'one_arm_pulldown', 'lat_pulldown_underhand'], alts: ['pull_up'] },
      { id: 'U1_row', name: 'Row', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90, options: ['seated_cable_row', 'row_machine', 'incline_db_row'], alts: ['one_arm_cable_row'] },
      { id: 'U1_lateral', name: 'Side delts', role: 'acc', phase: 1, sets: 3, reps: [12, 15], rest: 60, options: ['cable_lateral', 'db_lateral', 'lateral_machine'] },
      { id: 'U1_triceps', name: 'Triceps', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 75, options: ['rope_pushdown', 'vbar_pushdown', 'triceps_machine', 'db_kickback'] },
      { id: 'U1_fly', name: 'Chest fly', role: 'acc', phase: 2, sets: 3, reps: [10, 15], rest: 75, options: ['pec_deck', 'cable_fly', 'low_cable_fly'] },
      { id: 'U1_biceps', name: 'Biceps', role: 'acc', phase: 3, sets: 2, reps: [10, 12], rest: 75, options: ['rope_hammer_curl', 'ez_curl', 'db_hammer_curl', 'machine_curl'] },
    ],
    finishers: [['face_pull', 'cable_curl'], ['reverse_pec_deck', 'single_arm_pushdown']],
  },
  U2: {
    name: 'Upper body 2', kind: 'C', shoulderPrep: true,
    slots: [
      { id: 'U2_press', name: 'Shoulder press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['shoulder_press_machine', 'landmine_press', 'db_shoulder_press_neutral'] },
      { id: 'U2_row', name: 'Row', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['row_machine', 'seated_cable_row', 'incline_db_row'], alts: ['reverse_pec_deck', 'one_arm_cable_row'] },
      { id: 'U2_incline', name: 'Upper chest', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90, options: ['incline_chest_press_machine', 'incline_db_press_neutral', 'low_cable_fly'], alts: ['pec_deck'] },
      { id: 'U2_vpull', name: 'Vertical pull', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90, options: ['one_arm_pulldown', 'lat_pulldown_underhand', 'straight_arm_pulldown'], alts: ['pull_up'] },
      { id: 'U2_biceps', name: 'Biceps', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 75, options: ['ez_curl', 'db_hammer_curl', 'machine_curl', 'rope_hammer_curl'] },
      { id: 'U2_rear', name: 'Rear delts / rotator cuff', role: 'acc', phase: 2, sets: 3, reps: [12, 15], rest: 60, options: ['face_pull', 'reverse_pec_deck', 'cable_ext_rotation'], alts: ['incline_rear_fly'] },
      { id: 'U2_triceps', name: 'Triceps', role: 'acc', phase: 3, sets: 2, reps: [12, 15], rest: 60, options: ['single_arm_pushdown', 'triceps_machine', 'vbar_pushdown'] },
    ],
    finishers: [['cable_lateral', 'concentration_curl'], ['lateral_machine', 'db_kickback']],
  },
  L2: {
    name: 'Legs 2 + Core', kind: 'B', shoulderPrep: false,
    slots: [
      { id: 'L2_quads', name: 'Squat pattern', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['hack_squat', 'leg_press', 'split_squat_db'], alts: ['reverse_lunge_db'] },
      { id: 'L2_hips', name: 'Glutes', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['hip_thrust_machine', 'db_rdl', 'step_up_db'] },
      { id: 'L2_ham', name: 'Hamstrings', role: 'acc', phase: 1, sets: 3, reps: [10, 15], rest: 90, options: ['lying_leg_curl', 'seated_leg_curl'] },
      { id: 'L2_core1', name: 'Core', role: 'core', phase: 1 },
      { id: 'L2_core2', name: 'Core', role: 'core', phase: 1 },
      { id: 'L2_calves', name: 'Calves', role: 'acc', phase: 2, sets: 3, reps: [12, 15], rest: 60, options: ['seated_calf', 'standing_calf', 'leg_press_calf'] },
      { id: 'L2_quad2', name: 'Quads', role: 'acc', phase: 3, sets: 2, reps: [12, 15], rest: 60, options: ['leg_extension', 'hip_adduction', 'hip_abduction'] },
    ],
    finishers: [['seated_cable_row', 'cable_chest_press'], ['face_pull', 'pec_deck']],
  },
  PU: {
    name: 'Push', kind: 'A', shoulderPrep: true,
    slots: [
      { id: 'PU_chest', name: 'Chest press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['chest_press_machine', 'db_bench_neutral', 'cable_chest_press', 'incline_chest_press_machine'], alts: ['pec_deck'] },
      { id: 'PU_press', name: 'Shoulder press', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['shoulder_press_machine', 'landmine_press', 'db_shoulder_press_neutral'] },
      { id: 'PU_incline', name: 'Upper chest', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 90, options: ['incline_chest_press_machine', 'incline_db_press_neutral', 'low_cable_fly'] },
      { id: 'PU_lateral', name: 'Side delts', role: 'acc', phase: 1, sets: 3, reps: [12, 15], rest: 60, options: ['cable_lateral', 'db_lateral', 'lateral_machine'] },
      { id: 'PU_triceps', name: 'Triceps', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 75, options: ['rope_pushdown', 'vbar_pushdown', 'triceps_machine', 'db_kickback'] },
      { id: 'PU_fly', name: 'Chest fly', role: 'acc', phase: 2, sets: 3, reps: [10, 15], rest: 75, options: ['pec_deck', 'cable_fly', 'low_cable_fly'] },
      { id: 'PU_triceps2', name: 'Triceps (2nd)', role: 'acc', phase: 3, sets: 2, reps: [12, 15], rest: 60, options: ['single_arm_pushdown', 'triceps_machine', 'vbar_pushdown'] },
    ],
    finishers: [['leg_extension', 'cable_ext_rotation'], ['goblet_squat', 'face_pull']],
  },
  PL: {
    name: 'Pull + Core', kind: 'C', shoulderPrep: true,
    slots: [
      { id: 'PL_vpull', name: 'Vertical pull', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['lat_pulldown_vbar', 'one_arm_pulldown', 'lat_pulldown_underhand'], alts: ['pull_up'] },
      { id: 'PL_row', name: 'Row', role: 'main', phase: 1, sets: 3, reps: [8, 12], rest: 120, options: ['seated_cable_row', 'row_machine', 'incline_db_row'], alts: ['reverse_pec_deck', 'one_arm_cable_row'] },
      { id: 'PL_rear', name: 'Rear delts / rotator cuff', role: 'acc', phase: 1, sets: 3, reps: [12, 15], rest: 60, options: ['face_pull', 'reverse_pec_deck', 'cable_ext_rotation'], alts: ['incline_rear_fly'] },
      { id: 'PL_biceps', name: 'Biceps', role: 'acc', phase: 1, sets: 3, reps: [10, 12], rest: 75, options: ['rope_hammer_curl', 'ez_curl', 'db_hammer_curl', 'machine_curl'] },
      { id: 'PL_core', name: 'Core', role: 'core', phase: 1 },
      { id: 'PL_lats', name: 'Lats', role: 'acc', phase: 2, sets: 3, reps: [12, 15], rest: 60, options: ['straight_arm_pulldown', 'one_arm_pulldown', 'lat_pulldown_underhand'] },
      { id: 'PL_biceps2', name: 'Biceps (2nd)', role: 'acc', phase: 3, sets: 2, reps: [12, 15], rest: 60, options: ['concentration_curl', 'cable_curl', 'machine_curl'] },
    ],
    finishers: [['leg_press', 'standing_calf'], ['hip_thrust_machine', 'seated_calf']],
  },
  // Core-only workout from the Core tab: every ladder skill at your level, no warm-up, no finisher.
  CORE: { name: 'Core workout', shoulderPrep: false, slots: [], finishers: [[]] },
  // Exercises of a non-core focus area logged on their own from the focus tab (biceps, triceps…).
  FOCUS: { name: 'Extra workout', shoulderPrep: false, slots: [], finishers: [[]] },
};

export const ROTATION = ['A', 'B', 'C']; // the classic 3 days a week (also used when nothing is chosen)
/**
 * Days a week → which workouts, in order (Settings → Days a week). Same idea as common programs:
 * 2 days full body, 3 days A/B/C (each muscle once, plus finishers), 4 days upper / lower twice,
 * 5 days push / pull / legs + upper / lower, 6 days push / pull / legs twice. Each muscle gets
 * about 10+ hard sets a week from 3 days on (Schoenfeld 2017; IUSCA 2021), with 48 h between the same muscles.
 */
export const DAY_PLANS = { 2: ['F1', 'F2'], 3: ROTATION, 4: ['U1', 'B', 'U2', 'L2'], 5: ['PU', 'PL', 'B', 'U1', 'L2'], 6: ['PU', 'PL', 'B', 'PU', 'PL', 'B'] };
/** Every normal (strength) workout. A finished one counts for the session number, phase and rotation. */
export const STRENGTH = ['A', 'B', 'C', 'F1', 'F2', 'U1', 'U2', 'L2', 'PU', 'PL'];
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
  { ex: 'bird_dog', sets: 2, target: 8, unit: 'reps', side: true },
];

// A core-only workout (started from the Core tab). Not part of the A → B → C rotation.
export const CORE_TEMPLATE = 'CORE';

// ───────── STRETCH & MOBILITY ─────────
// Body-weight moves by time. kind 'move': keeps moving (warm-up), 'hold': eased into and held (end of the workout).
// sec = how long, for each side when side is true. auto: false = never planned by itself (it loads the wrists), only by choice.
// Times: Mayo Clinic (about 30 s a stretch). Static holds in the warm-up stay short: under 60 s a muscle costs no
// strength that matters (Chaabene 2019, PMC6895680), so the warm-up uses 20 s.
export const STRETCHES = {
  arm_circles: { kind: 'move', sec: 30 },
  squat_bw: { kind: 'move', sec: 30 },
  lunge_twist: { kind: 'move', sec: 40 },
  open_book: { kind: 'move', sec: 20, side: true },
  leg_swings: { kind: 'move', sec: 20, side: true },
  cat_cow: { kind: 'move', sec: 40, auto: false },
  chest_wall: { kind: 'hold', sec: 30, side: true },
  shoulder_cross: { kind: 'hold', sec: 30, side: true },
  triceps_overhead: { kind: 'hold', sec: 30, side: true },
  side_stretch: { kind: 'hold', sec: 30, side: true },
  quad_stand: { kind: 'hold', sec: 30, side: true },
  calf_wall: { kind: 'hold', sec: 30, side: true },
  hip_flexor_kneel: { kind: 'hold', sec: 30, side: true },
  hamstring_lying: { kind: 'hold', sec: 30, side: true },
  figure_four: { kind: 'hold', sec: 30, side: true },
  knee_to_chest: { kind: 'hold', sec: 30, side: true },
  lying_twist: { kind: 'hold', sec: 30, side: true },
  childs_pose: { kind: 'hold', sec: 40 },
  sphinx: { kind: 'hold', sec: 30 },
  down_dog: { kind: 'hold', sec: 30, auto: false },
  // for the extra stretch plans (js/data/extras.js); in a normal workout only when you pick them yourself
  warrior_2: { kind: 'hold', sec: 30, side: true, auto: false },
  triangle: { kind: 'hold', sec: 30, side: true, auto: false },
  chair_pose: { kind: 'hold', sec: 30, auto: false },
  tree_pose: { kind: 'hold', sec: 30, side: true, auto: false },
  forward_fold: { kind: 'hold', sec: 30, auto: false },
  seated_fold: { kind: 'hold', sec: 30, auto: false },
  butterfly: { kind: 'hold', sec: 30, auto: false },
  seated_twist: { kind: 'hold', sec: 30, side: true, auto: false },
  thread_needle: { kind: 'hold', sec: 30, side: true, auto: false },
  legs_up_wall: { kind: 'hold', sec: 120, auto: false },
  savasana: { kind: 'hold', sec: 60, auto: false },
  neck_side: { kind: 'hold', sec: 20, side: true, auto: false },
};
/** How many the app plans: warm-up and end, by the length of the workout. */
export const STRETCH_PLAN = { 30: { warm: 2, end: 1 }, 45: { warm: 3, end: 2 }, 60: { warm: 3, end: 2 } };
export const STRETCH_WARM_HOLD = 20; // seconds a side for a held stretch in the warm-up
/** Warm-up order for a day with mostly upper body, mostly legs, or both; the plan starts at the first one you can do and rotates the rest. */
export const STRETCH_WARM = {
  upper: ['arm_circles', 'open_book', 'side_stretch', 'chest_wall', 'squat_bw'],
  legs: ['leg_swings', 'squat_bw', 'lunge_twist', 'hip_flexor_kneel', 'open_book'],
  both: ['squat_bw', 'arm_circles', 'leg_swings', 'open_book', 'lunge_twist'],
};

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
