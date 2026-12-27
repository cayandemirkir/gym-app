// Body areas that can be injured or sensitive (Settings → Injuries & sensitive areas), and how much each
// exercise loads them. This is about the stress on the area, not about the equipment:
// simply holding a dumbbell with a straight wrist is not counted as wrist load.
//   2 = high: the area carries the load or moves under it (the app no longer suggests the exercise)
//   1 = some: the area works or holds a position (still suggested, with a "careful" note)
// Sources used for the ratings: ACE / NASM exercise libraries and common physiotherapy guidance on
// which joints a movement loads (e.g. supinated grips → wrist; isolated curls / extensions → elbow;
// deep loaded knee bends → knee; loaded spinal flexion, extension or rotation → lower back).

export const AREAS = [
  { id: 'neck', name: 'Neck' },
  { id: 'shoulder', name: 'Shoulder' },
  { id: 'elbow', name: 'Elbow' },
  { id: 'wrist', name: 'Wrist' },
  { id: 'hand', name: 'Hand / fingers (grip)' },
  { id: 'upper_back', name: 'Upper back' },
  { id: 'lower_back', name: 'Lower back' },
  { id: 'hip', name: 'Hip' },
  { id: 'knee', name: 'Knee' },
  { id: 'ankle', name: 'Ankle / foot' },
];

// exercise id → { area: 1 | 2 }. Areas left out = no particular load.
export const LOAD = {
  // chest
  chest_press_machine: { shoulder: 1, elbow: 1, wrist: 1 },
  db_bench_neutral: { shoulder: 2, elbow: 1, wrist: 1, hand: 1 },
  cable_chest_press: { shoulder: 1, elbow: 1, wrist: 1, lower_back: 1 },
  incline_chest_press_machine: { shoulder: 1, elbow: 1, wrist: 1 },
  incline_db_press_neutral: { shoulder: 2, elbow: 1, wrist: 1, hand: 1 },
  pec_deck: { shoulder: 1 },
  cable_fly: { shoulder: 1, elbow: 1 },
  low_cable_fly: { shoulder: 1, elbow: 1 },
  // back
  lat_pulldown_vbar: { shoulder: 1, elbow: 1, hand: 1 },
  lat_pulldown_underhand: { shoulder: 1, elbow: 2, wrist: 2, hand: 1 },
  one_arm_pulldown: { shoulder: 1, elbow: 1, hand: 1 },
  seated_cable_row: { elbow: 1, hand: 1, lower_back: 1 },
  row_machine: { elbow: 1, hand: 1 },
  incline_db_row: { elbow: 1, hand: 1 },
  straight_arm_pulldown: { shoulder: 1, hand: 1 },
  face_pull: { shoulder: 1, hand: 1 },
  reverse_pec_deck: { shoulder: 1 },
  back_extension: { lower_back: 2, hip: 1 },
  // legs
  leg_press: { knee: 2, hip: 1, lower_back: 1 },
  hack_squat: { knee: 2, hip: 1, lower_back: 1, shoulder: 1, neck: 1 },
  goblet_squat: { knee: 2, hip: 1, lower_back: 1, hand: 1 },
  leg_extension: { knee: 2 },
  split_squat_db: { knee: 2, hip: 1, ankle: 1, hand: 1 },
  step_up_db: { knee: 2, hip: 1, ankle: 1, hand: 1 },
  seated_leg_curl: { knee: 1 },
  lying_leg_curl: { knee: 1, lower_back: 1 },
  db_rdl: { lower_back: 2, hip: 1, hand: 1 },
  hip_thrust_machine: { hip: 1, lower_back: 1 },
  cable_kickback: { hip: 1, lower_back: 1 },
  hip_abduction: { hip: 1 },
  hip_adduction: { hip: 1 },
  standing_calf: { ankle: 2, lower_back: 2, shoulder: 1, neck: 1 },
  seated_calf: { ankle: 2 },
  leg_press_calf: { ankle: 2 },
  // shoulders
  shoulder_press_machine: { shoulder: 2, elbow: 1, wrist: 1, neck: 1 },
  landmine_press: { shoulder: 1, elbow: 1, wrist: 1, lower_back: 1, knee: 1 },
  db_shoulder_press_neutral: { shoulder: 2, elbow: 1, wrist: 1, hand: 1, neck: 1 },
  cable_lateral: { shoulder: 1 },
  db_lateral: { shoulder: 1, hand: 1 },
  lateral_machine: { shoulder: 1 },
  cable_ext_rotation: { shoulder: 1 },
  // arms
  ez_curl: { elbow: 2, wrist: 2, hand: 1 },
  rope_hammer_curl: { elbow: 2, hand: 1 },
  db_hammer_curl: { elbow: 2, hand: 1 },
  machine_curl: { elbow: 2, wrist: 1 },
  cable_curl: { elbow: 2, wrist: 2, hand: 1 },
  concentration_curl: { elbow: 2, wrist: 1, hand: 1 },
  rope_pushdown: { elbow: 2, hand: 1 },
  vbar_pushdown: { elbow: 2, wrist: 1, hand: 1 },
  triceps_machine: { elbow: 2, wrist: 1 },
  db_kickback: { elbow: 2, wrist: 1, hand: 1 },
  single_arm_pushdown: { elbow: 2, wrist: 1 },
  // core
  dead_bug: { lower_back: 1 },
  plank_knees: { shoulder: 1, elbow: 1 },
  plank: { shoulder: 1, elbow: 1, lower_back: 1 },
  ab_crunch_machine: { lower_back: 1, neck: 1 },
  reverse_crunch: { lower_back: 1 },
  cable_crunch: { lower_back: 1, neck: 1 },
  captain_knee_raise: { shoulder: 2, elbow: 1, lower_back: 1, hip: 1 },
  pallof_hold: { shoulder: 1 },
  pallof_press: { shoulder: 1 },
  pallof_rotation: { shoulder: 1, lower_back: 1 },
  woodchop: { shoulder: 1, lower_back: 2, wrist: 1 },
  suitcase_carry: { hand: 2, wrist: 1, shoulder: 1, lower_back: 1 },
  side_plank_knees: { shoulder: 2, elbow: 1 },
  side_plank: { shoulder: 2, elbow: 1, lower_back: 1 },
  heel_taps: { neck: 1 },
  flutter_kicks: { lower_back: 2, hip: 1 },
  lying_leg_raise: { lower_back: 2, hip: 1 },
  russian_twist: { lower_back: 2, neck: 1 },
  bicycle_crunch: { neck: 2, lower_back: 1 },
  db_side_bend: { lower_back: 2, hand: 1 },
  // cardio
  treadmill: { knee: 1, ankle: 1, hip: 1 },
  bike: { knee: 1 },
  recumbent_bike: { knee: 1 },
  rower: { lower_back: 2, knee: 1, hand: 1, wrist: 1 },
  cross_trainer: { knee: 1, ankle: 1, hip: 1 },
  stair_climber: { knee: 2, ankle: 2, hip: 1 },
};

/** How much an exercise loads one area: 0, 1 or 2. */
export const loadOf = (exId, area) => (LOAD[exId] && LOAD[exId][area]) || 0;
