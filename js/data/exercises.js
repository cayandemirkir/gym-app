// Exercise library.
// Safety tags: wrist / shoulder load, 0 = none, 1 = low, 2 = medium (shown with a tip).
// Anything rated 3 (high) is intentionally NOT in this library (push-ups, dips, palm planks,
// straight-bar curls, behind-the-neck work, upright rows, overhead triceps extensions...).
// img = folder id in the public-domain free-exercise-db (github.com/yuhonas/free-exercise-db).
// Muscle ids match js/musclemap.js.

const IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
export const imgUrls = (ex) => ex && ex.img ? [`${IMG_BASE}${ex.img}/0.jpg`, `${IMG_BASE}${ex.img}/1.jpg`] : [];

const E = (id, name, equip, group, pm, sm, wrist, shoulder, inc, img, tips, unit = 'reps') =>
  ({ id, name, equip, group, pm, sm, wrist, shoulder, inc, img, tips, unit });

export const EXERCISES = [
  // ───────── CHEST ─────────
  E('chest_press_machine', 'Chest Press Machine (neutral grip)', 'Machine', 'Chest', ['chest'], ['front_delt', 'triceps'], 1, 1, 5, 'Leverage_Chest_Press',
    ['Use the vertical (neutral) handles: easier on the wrist and shoulder.', 'Set the seat so the handles are at mid-chest height.', 'Keep shoulder blades pulled back and down; don\'t let the right shoulder roll forward.', 'Stop the return when hands are in line with your chest; no deep stretch.']),
  E('db_bench_neutral', 'Dumbbell Bench Press (neutral grip)', 'Dumbbells + bench', 'Chest', ['chest'], ['front_delt', 'triceps'], 1, 2, 2, 'Dumbbell_Bench_Press_with_Neutral_Grip',
    ['Palms facing each other, wrists stacked straight over the elbows.', 'Lower until elbows are just below the bench line, not deeper.', 'Right shoulder: if it feels unstable, use the machine instead.']),
  E('cable_chest_press', 'Cable Chest Press (standing)', 'Cable station', 'Chest', ['chest'], ['front_delt', 'triceps', 'abs'], 1, 1, 2.5, 'Standing_Cable_Chest_Press',
    ['Staggered stance, brace your stomach.', 'Use D-handles, hold them like a punch (neutral wrist).', 'Press forward and slightly together.']),
  E('incline_chest_press_machine', 'Incline Chest Press Machine', 'Machine', 'Chest', ['chest'], ['front_delt', 'triceps'], 1, 1, 5, 'Leverage_Incline_Chest_Press',
    ['Neutral handles if available.', 'Seat low enough that handles start at upper chest.', 'Controlled 2-second lowering.']),
  E('incline_db_press_neutral', 'Incline Dumbbell Press (palms in)', 'Dumbbells + bench', 'Chest', ['chest'], ['front_delt', 'triceps'], 1, 2, 2, 'Incline_Dumbbell_Bench_With_Palms_Facing_In',
    ['Bench at 30°, not steeper.', 'Palms facing each other.', 'Keep the range comfortable for the right shoulder.']),
  E('pec_deck', 'Pec Fly Machine (pec deck / butterfly)', 'Machine', 'Chest', ['chest'], ['front_delt'], 0, 1, 5, 'Butterfly',
    ['Set the arms so you start with hands in line with your chest, not behind you.', 'Squeeze 1 second at the front.', 'Slight bend in the elbows the whole time.']),
  E('cable_fly', 'Cable Fly (high-to-low)', 'Cable station', 'Chest', ['chest'], ['front_delt'], 0, 1, 2.5, 'Cable_Crossover',
    ['Pulleys at shoulder height or higher.', 'Hug a big tree: arms slightly bent.', 'Don\'t let hands go behind your body line.']),
  E('low_cable_fly', 'Low-to-High Cable Fly', 'Cable station', 'Chest', ['chest'], ['front_delt'], 0, 1, 2.5, 'Low_Cable_Crossover',
    ['Pulleys at the bottom.', 'Bring hands up and together to chin height.', 'Targets the upper chest.']),

  // ───────── BACK ─────────
  E('lat_pulldown_vbar', 'Lat Pulldown (close / V-bar grip)', 'Cable / lat machine', 'Back', ['lats'], ['biceps', 'upper_back', 'rear_delt'], 1, 1, 5, 'V-Bar_Pulldown',
    ['Neutral V-handle: wrist and shoulder friendly.', 'Lean back slightly, pull to upper chest.', 'Think "elbows to back pockets".']),
  E('lat_pulldown_underhand', 'Underhand Lat Pulldown', 'Cable / lat machine', 'Back', ['lats'], ['biceps', 'upper_back'], 2, 1, 5, 'Underhand_Cable_Pulldowns',
    ['Shoulder-width underhand grip.', 'If the left wrist complains, switch to the V-bar version.']),
  E('one_arm_pulldown', 'Single-Arm Cable Pulldown', 'Cable station', 'Back', ['lats'], ['biceps'], 1, 1, 2.5, 'One_Arm_Lat_Pulldown',
    ['D-handle held with a neutral wrist.', 'Pull elbow down to your side, slight lean toward the working side.', 'Great for balancing left vs right.']),
  E('seated_cable_row', 'Seated Cable Row (V-handle)', 'Cable row', 'Back', ['upper_back', 'lats'], ['biceps', 'rear_delt'], 1, 0, 5, 'Seated_Cable_Rows',
    ['Chest tall, slight knee bend.', 'Pull handle to your belly button, squeeze shoulder blades.', 'Don\'t rock with your lower back.']),
  E('row_machine', 'Seated Row Machine (chest supported)', 'Machine', 'Back', ['upper_back', 'lats'], ['biceps', 'rear_delt'], 1, 0, 5, 'Leverage_Iso_Row',
    ['Chest against the pad; no momentum.', 'Neutral handles.', 'Pause 1 second with shoulder blades squeezed.']),
  E('incline_db_row', 'Chest-Supported Dumbbell Row', 'Dumbbells + incline bench', 'Back', ['upper_back', 'lats'], ['biceps', 'rear_delt'], 1, 0, 2, 'Dumbbell_Incline_Row',
    ['Lie face down on a 30–45° bench, so no hand needs to support you.', 'Palms facing in.', 'Row elbows toward the ceiling.']),
  E('straight_arm_pulldown', 'Straight-Arm Rope Pulldown', 'Cable station', 'Back', ['lats'], ['triceps', 'abs'], 0, 1, 2.5, 'Rope_Straight-Arm_Pulldown',
    ['Rope at the top pulley, slight forward lean.', 'Arms almost straight; sweep down to the thighs.', 'Start the movement at eye level, not overhead, to protect the right shoulder.']),
  E('face_pull', 'Face Pull (rope)', 'Cable station', 'Back', ['rear_delt', 'upper_back'], ['traps'], 0, 0, 2.5, 'Face_Pull',
    ['Pulley at chest/face height, rope with thumbs toward you.', 'Pull to your eyes, elbows high, end with hands beside the ears.', 'This is shoulder health insurance: keep it light and strict.']),
  E('reverse_pec_deck', 'Rear Delt Fly Machine (reverse pec deck)', 'Machine', 'Back', ['rear_delt'], ['upper_back'], 0, 0, 5, 'Reverse_Machine_Flyes',
    ['Face the pad, neutral handles.', 'Open arms wide with slight elbow bend.', 'Light weight, slow tempo.']),
  E('back_extension', 'Back Extension (45° bench)', 'Hyperextension bench', 'Back', ['lower_back', 'glutes'], ['hamstrings'], 0, 0, 2, 'Hyperextensions_Back_Extensions',
    ['Arms crossed over the chest (no wrist load).', 'Lower until you feel the hamstrings, rise to a straight body line, not further.', 'Add a plate held to the chest later.']),

  // ───────── LEGS ─────────
  E('leg_press', 'Leg Press', 'Machine', 'Legs', ['quads', 'glutes'], ['hamstrings', 'adductors'], 0, 0, 5, 'Leg_Press',
    ['Feet shoulder-width, mid-platform.', 'Lower until knees ~90°; keep your lower back on the pad.', 'Don\'t lock the knees at the top.']),
  E('hack_squat', 'Hack Squat Machine', 'Machine', 'Legs', ['quads', 'glutes'], ['hamstrings'], 0, 1, 5, 'Hack_Squat',
    ['Shoulders under pads, hands relaxed on the handles.', 'Sit down between your heels, controlled.', 'If the right shoulder dislikes the pads, use the leg press.']),
  E('goblet_squat', 'Goblet Squat (dumbbell)', 'Dumbbell', 'Legs', ['quads', 'glutes'], ['adductors', 'abs'], 1, 0, 2, 'Goblet_Squat',
    ['Hold one dumbbell vertically by the top plate against your chest. Wrists stay straight.', 'Sit between your heels, chest up.', 'Elbows inside the knees at the bottom.']),
  E('leg_extension', 'Leg Extension', 'Machine', 'Legs', ['quads'], [], 0, 0, 5, 'Leg_Extensions',
    ['Align the knee with the machine pivot.', 'Squeeze 1 second at the top.', 'Slow on the way down.']),
  E('split_squat_db', 'Dumbbell Split Squat', 'Dumbbells', 'Legs', ['quads', 'glutes'], ['hamstrings', 'adductors'], 1, 0, 2, 'Split_Squat_with_Dumbbells',
    ['Dumbbells hanging at your sides (neutral grip). Start with bodyweight only if balance is tricky.', 'Back knee drops straight down.', 'Do all reps one side, then the other.']),
  E('step_up_db', 'Dumbbell Step-Up', 'Dumbbells + box/bench', 'Legs', ['quads', 'glutes'], ['hamstrings'], 1, 0, 2, 'Dumbbell_Step_Ups',
    ['Knee-height box.', 'Push through the whole foot on the box; don\'t bounce from the back leg.']),
  E('seated_leg_curl', 'Seated Leg Curl', 'Machine', 'Legs', ['hamstrings'], ['calves'], 0, 0, 5, 'Seated_Leg_Curl',
    ['Knee in line with the pivot, thigh pad snug.', 'Curl fully, 1-second squeeze.', 'Slow return.']),
  E('lying_leg_curl', 'Lying Leg Curl', 'Machine', 'Legs', ['hamstrings'], ['calves', 'glutes'], 0, 0, 5, 'Lying_Leg_Curls',
    ['Hips stay pressed into the pad.', 'Hold the handles lightly (no wrist pressure needed).']),
  E('db_rdl', 'Dumbbell Romanian Deadlift', 'Dumbbells', 'Legs', ['hamstrings', 'glutes'], ['lower_back'], 1, 0, 2, 'Stiff-Legged_Dumbbell_Deadlift',
    ['Dumbbells close to your thighs, palms facing each other.', 'Push hips back with soft knees; back flat.', 'Stop when you feel a strong hamstring stretch (around mid-shin).']),
  E('hip_thrust_machine', 'Glute Bridge / Hip Thrust (machine or dumbbell)', 'Machine / bench + dumbbell', 'Legs', ['glutes'], ['hamstrings'], 0, 0, 5, 'Barbell_Glute_Bridge',
    ['Use the glute machine if available, or a dumbbell on the hips with a pad.', 'Chin tucked, drive through heels.', 'Squeeze 2 seconds at the top.']),
  E('cable_kickback', 'Cable Glute Kickback', 'Cable station', 'Legs', ['glutes'], ['hamstrings'], 0, 0, 2.5, 'One-Legged_Cable_Kickback',
    ['Ankle strap on the low pulley.', 'Hold the frame with fists or forearms.', 'Kick back and slightly up; don\'t arch the lower back.']),
  E('hip_abduction', 'Hip Abduction Machine', 'Machine', 'Legs', ['abductors', 'glutes'], [], 0, 0, 5, 'Thigh_Abductor',
    ['Sit tall, push knees out.', 'Pause 1 second open.']),
  E('hip_adduction', 'Hip Adduction Machine', 'Machine', 'Legs', ['adductors'], [], 0, 0, 5, 'Thigh_Adductor',
    ['Controlled squeeze in, slow out.']),
  E('standing_calf', 'Standing Calf Raise (machine)', 'Machine', 'Legs', ['calves'], [], 0, 1, 5, 'Standing_Calf_Raises',
    ['Full stretch at the bottom, pause at the top.', 'If shoulder pads bother the right shoulder, use the leg press version.']),
  E('seated_calf', 'Seated Calf Raise', 'Machine', 'Legs', ['calves'], [], 0, 0, 5, 'Seated_Calf_Raise',
    ['Pad on lower thighs.', 'Slow and full range.']),
  E('leg_press_calf', 'Calf Press on Leg Press', 'Machine', 'Legs', ['calves'], [], 0, 0, 5, 'Calf_Press_On_The_Leg_Press_Machine',
    ['Balls of feet at the bottom edge of the platform.', 'Keep knees soft but fixed.']),

  // ───────── SHOULDERS ─────────
  E('shoulder_press_machine', 'Shoulder Press Machine (neutral grip)', 'Machine', 'Shoulders', ['front_delt', 'side_delt'], ['triceps'], 1, 2, 5, 'Leverage_Shoulder_Press',
    ['Use the neutral (palms-in) handles.', 'Seat height so handles start at chin/shoulder level. Don\'t start lower.', 'Right shoulder: press in front of you, never behind; stop if you feel instability.']),
  E('landmine_press', 'Landmine Press (half-kneeling)', 'Barbell in landmine', 'Shoulders', ['front_delt'], ['chest', 'triceps', 'abs'], 1, 1, 2.5, null,
    ['Best shoulder-friendly press: the angle is forward, not straight overhead.', 'Hold the bar end in a fist-like grip.', 'One arm at a time; brace your stomach.']),
  E('db_shoulder_press_neutral', 'Seated Dumbbell Press (palms in)', 'Dumbbells + bench', 'Shoulders', ['front_delt', 'side_delt'], ['triceps'], 1, 2, 2, 'Dumbbell_Shoulder_Press',
    ['Back rest upright, palms facing each other.', 'Press slightly forward, not straight up.', 'Light at first; the right shoulder decides the weight.']),
  E('cable_lateral', 'Cable Lateral Raise (single arm)', 'Cable station', 'Shoulders', ['side_delt'], ['traps'], 0, 1, 2.5, 'Cable_Seated_Lateral_Raise',
    ['Low pulley, cable crossing in front of the body.', 'Raise to shoulder height, not higher.', 'Thumb slightly up (don\'t "pour the jug").']),
  E('db_lateral', 'Dumbbell Lateral Raise', 'Dumbbells', 'Shoulders', ['side_delt'], ['traps'], 0, 1, 1, 'Side_Lateral_Raise',
    ['Light weight, strict form.', 'Stop at shoulder height.', 'Lead with the elbows.']),
  E('lateral_machine', 'Lateral Raise Machine', 'Machine', 'Shoulders', ['side_delt'], [], 0, 1, 5, 'Seated_Side_Lateral_Raise',
    ['Pads on the outside of the arms. No grip needed.', 'Stop at shoulder height.']),
  E('cable_ext_rotation', 'Cable External Rotation', 'Cable station', 'Shoulders', ['rear_delt'], ['upper_back'], 0, 0, 1, 'External_Rotation_with_Cable',
    ['Elbow tucked to your side (a rolled towel helps).', 'Rotate forearm out, very light weight.', 'Rehab-style exercise for the right shoulder: never heavy.']),

  // ───────── ARMS ─────────
  E('ez_curl', 'EZ-Bar Curl', 'EZ bar', 'Arms', ['biceps'], ['forearms'], 2, 0, 2.5, 'EZ-Bar_Curl',
    ['Use the angled (inner) grip of the EZ bar: kinder to the wrist than a straight bar.', 'Elbows pinned to your sides.', 'If the left wrist hurts, swap to hammer curls.']),
  E('rope_hammer_curl', 'Cable Rope Hammer Curl', 'Cable station', 'Arms', ['biceps'], ['forearms'], 1, 0, 2.5, 'Cable_Hammer_Curls_-_Rope_Attachment',
    ['Rope on the low pulley, palms facing each other.', 'Neutral grip is the most wrist-friendly curl.']),
  E('db_hammer_curl', 'Dumbbell Hammer Curl', 'Dumbbells', 'Arms', ['biceps'], ['forearms'], 1, 0, 1, 'Hammer_Curls',
    ['Palms in, thumbs up.', 'No swinging.']),
  E('machine_curl', 'Biceps Curl Machine', 'Machine', 'Arms', ['biceps'], [], 1, 0, 5, 'Machine_Bicep_Curl',
    ['Armpits snug on the pad.', 'If the handle angle hurts the left wrist, use the cable rope.']),
  E('cable_curl', 'Cable Curl (straight/EZ attachment)', 'Cable station', 'Arms', ['biceps'], ['forearms'], 2, 0, 2.5, 'Standing_Biceps_Cable_Curl',
    ['Use the EZ attachment if available.', 'Constant tension: no rest at the bottom.']),
  E('concentration_curl', 'Concentration Curl', 'Dumbbell', 'Arms', ['biceps'], [], 1, 0, 1, 'Concentration_Curls',
    ['Elbow against inner thigh.', 'Slow squeeze at the top.']),
  E('rope_pushdown', 'Triceps Rope Pushdown', 'Cable station', 'Arms', ['triceps'], [], 0, 0, 2.5, 'Triceps_Pushdown_-_Rope_Attachment',
    ['Elbows glued to your sides.', 'Split the rope at the bottom.', 'Neutral grip: wrist friendly.']),
  E('vbar_pushdown', 'Triceps V-Bar Pushdown', 'Cable station', 'Arms', ['triceps'], [], 1, 0, 2.5, 'Triceps_Pushdown_-_V-Bar_Attachment',
    ['Elbows still, extend fully.', 'Keep the wrist straight, don\'t bend it back.']),
  E('triceps_machine', 'Triceps Extension Machine', 'Machine', 'Arms', ['triceps'], [], 1, 0, 5, 'Machine_Triceps_Extension',
    ['Elbows aligned with the pivot.', 'Push the pad with the side of the fist if the grip hurts.']),
  E('db_kickback', 'Dumbbell Triceps Kickback (bench supported)', 'Dumbbell + bench', 'Arms', ['triceps'], [], 1, 0, 1, 'Tricep_Dumbbell_Kickback',
    ['Support yourself with the forearm or a fist on the bench, not the palm.', 'Upper arm parallel to the floor.']),
  E('single_arm_pushdown', 'Single-Arm Cable Pushdown', 'Cable station', 'Arms', ['triceps'], [], 1, 0, 1, 'Cable_One_Arm_Tricep_Extension',
    ['D-handle, palm facing in or down.', 'Finish with the arm straight beside your hip.']),

  // ───────── CORE (used by the Core Ladder) ─────────
  E('dead_bug', 'Dead Bug', 'Mat', 'Core', ['abs'], ['obliques'], 0, 0, 0, 'Dead_Bug',
    ['Lower back gently pressed into the mat the whole time.', 'Move opposite arm and leg slowly, breathe out as they extend.', 'Bend the knees more to make it easier.']),
  E('plank_knees', 'Forearm Plank on Knees', 'Mat', 'Core', ['abs'], ['obliques'], 0, 1, 0, 'Plank',
    ['On forearms (fists or flat forearms): no wrist bending.', 'Straight line from knees to head.', 'Squeeze your glutes; breathe normally.'], 'sec'),
  E('plank', 'Forearm Plank', 'Mat', 'Core', ['abs'], ['obliques', 'front_delt'], 0, 1, 0, 'Plank',
    ['On forearms with fists stacked: no wrist bending.', 'Body like a straight board; squeeze glutes.', 'Stop the set when your hips start to sag. That counts as finished, not failed.'], 'sec'),
  E('ab_crunch_machine', 'Ab Crunch Machine', 'Machine', 'Core', ['abs'], [], 0, 0, 5, 'Ab_Crunch_Machine',
    ['Light weight, slow curl.', 'Breathe out as you crunch.', 'Hold the handles lightly or the pads with your arms.']),
  E('reverse_crunch', 'Reverse Crunch (on bench)', 'Bench / mat', 'Core', ['abs'], ['obliques'], 0, 0, 0, 'Reverse_Crunch',
    ['Hold the bench behind your head lightly.', 'Roll the hips up toward your chest: small movement, no swinging.']),
  E('cable_crunch', 'Kneeling Cable Crunch (rope)', 'Cable station', 'Core', ['abs'], ['obliques'], 0, 0, 2.5, 'Cable_Crunch',
    ['Rope beside your head; hands don\'t pull.', 'Curl your ribs toward your hips.']),
  E('captain_knee_raise', "Captain's Chair Knee Raise", "Captain's chair (VKR)", 'Core', ['abs'], ['obliques'], 0, 1, 0, 'Knee_Hip_Raise_On_Parallel_Bars',
    ['Forearms on the pads: no wrist load.', 'Raise knees to hip height, controlled.', 'Back stays against the pad.']),
  E('pallof_hold', 'Pallof Hold (isometric)', 'Cable station', 'Core', ['obliques', 'abs'], [], 0, 0, 2.5, 'Pallof_Press',
    ['Stand side-on to the cable, handle at chest.', 'Press arms straight out and hold: don\'t let the cable turn you.'], 'sec'),
  E('pallof_press', 'Pallof Press', 'Cable station', 'Core', ['obliques', 'abs'], [], 0, 0, 2.5, 'Pallof_Press',
    ['Side-on to the cable, press out and back in slowly.', 'Hips and shoulders stay square.']),
  E('pallof_rotation', 'Pallof Press with Rotation', 'Cable station', 'Core', ['obliques', 'abs'], [], 0, 0, 2.5, 'Pallof_Press_With_Rotation',
    ['Controlled rotation away from the cable, return slowly.']),
  E('woodchop', 'Cable Woodchop (high-to-low)', 'Cable station', 'Core', ['obliques', 'abs'], ['front_delt'], 1, 1, 2.5, 'Standing_Cable_Wood_Chop',
    ['Rotate through hips and torso together.', 'Keep it smooth and light.']),
  E('suitcase_carry', 'Suitcase Carry (one dumbbell)', 'Dumbbell', 'Core', ['obliques'], ['forearms', 'traps'], 1, 0, 2, 'Farmers_Walk',
    ['One dumbbell in one hand, walk tall without leaning.', 'Neutral wrist; put it down if the left wrist complains.']),
  E('side_plank_knees', 'Side Plank on Knees (forearm)', 'Mat', 'Core', ['obliques'], ['abs'], 0, 1, 0, 'Side_Bridge',
    ['Forearm under the shoulder, knees bent.', 'Lift hips into a straight line.'], 'sec'),
  E('side_plank', 'Side Plank (forearm)', 'Mat', 'Core', ['obliques'], ['abs', 'abductors'], 0, 1, 0, 'Side_Bridge',
    ['Forearm under the shoulder, legs straight.', 'Use the right shoulder side carefully: drop to the knee version anytime.'], 'sec'),

  // Extra core moves (free choice from the Core tab, plus the "Lower abs" ladder). All wrist-free, no hands on the floor.
  E('heel_taps', 'Alternating Heel Taps', 'Mat', 'Core', ['obliques', 'abs'], [], 0, 0, 0, 'Alternate_Heel_Touchers',
    ['Lie on your back, knees bent, feet flat.', 'Lift the shoulders slightly and reach side to side to touch each heel.', 'Small, controlled movement; keep the neck relaxed.']),
  E('flutter_kicks', 'Flutter Kicks', 'Mat', 'Core', ['abs'], ['quads'], 0, 0, 0, 'Flutter_Kicks',
    ['Hands under your hips, lower back pressed into the mat.', 'Small, quick up-and-down kicks with straight legs.', 'Raise the legs higher (or bend the knees) if your lower back lifts.'], 'sec'),
  E('lying_leg_raise', 'Lying Leg Raise (on bench or mat)', 'Bench / mat', 'Core', ['abs'], ['quads'], 0, 0, 0, 'Flat_Bench_Lying_Leg_Raise',
    ['Hold the bench lightly behind your head, or hands under the hips on the mat.', 'Raise the legs to vertical, lower slowly: 3 seconds down.', 'Bend the knees to make it easier.']),
  E('russian_twist', 'Russian Twist (seated)', 'Mat', 'Core', ['obliques'], ['abs'], 0, 0, 0, 'Russian_Twist',
    ['Sit leaning back slightly, feet on the floor.', 'Hands together at the chest, rotate shoulders side to side.', 'Slow and controlled: no jerking, keep the chest tall.']),
  E('bicycle_crunch', 'Bicycle Crunch', 'Mat', 'Core', ['abs', 'obliques'], [], 0, 0, 0, 'Air_Bike',
    ['Fingertips lightly at the temples: never pull the head.', 'Elbow toward the opposite knee while the other leg extends.', 'Slow tempo beats speed.']),
  E('db_side_bend', 'Dumbbell Side Bend', 'Dumbbell', 'Core', ['obliques'], [], 1, 0, 2, 'Dumbbell_Side_Bend',
    ['One dumbbell at your side, neutral wrist.', 'Bend sideways only, no twisting or leaning forward.', 'Light weight, full control.']),

  // ───────── CARDIO (warm-up) ─────────
  E('treadmill', 'Treadmill (walk / incline walk / jog)', 'Treadmill', 'Cardio', ['quads', 'calves'], ['glutes'], 0, 0, 0, 'Jogging_Treadmill', ['Easy pace, you can still talk.'], 'min'),
  E('bike', 'Upright Bike', 'Bike', 'Cardio', ['quads'], ['calves', 'glutes'], 0, 0, 0, 'Bicycling_Stationary', ['Moderate resistance, 80–90 rpm.'], 'min'),
  E('recumbent_bike', 'Recumbent Bike', 'Bike', 'Cardio', ['quads'], ['glutes'], 0, 0, 0, 'Recumbent_Bike', ['Comfortable, relaxed warm-up.'], 'min'),
  E('rower', 'Rowing Machine', 'Rower', 'Cardio', ['upper_back', 'quads'], ['lats', 'biceps'], 1, 0, 0, 'Rowing_Stationary', ['Legs → body → arms. Relaxed hook grip, flat wrists.'], 'min'),
  E('cross_trainer', 'Cross-Trainer / Elliptical', 'Cross-trainer', 'Cardio', ['quads', 'glutes'], ['calves'], 0, 0, 0, 'Elliptical_Trainer', ['Light hands on the handles.'], 'min'),
  E('stair_climber', 'Stair Climber', 'Stair machine', 'Cardio', ['glutes', 'quads'], ['calves'], 0, 0, 0, 'Stairmaster', ['Don\'t lean on the rails.'], 'min'),
];

// Animated demos: ExerciseDB / Gym visual media, 180×180 GIFs. © Gym visual (https://gymvisual.com/).
// Loaded from the GitHub mirror (github.com/hasaneyldrm/exercises-dataset), which allows cross-origin reads, so the app
// can decode the GIF and play it smoothly on a canvas (js/gifplayer.js). static.exercisedb.dev is the backup source.
const GIF_MIRROR = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/';
const GIF_BASE = 'https://static.exercisedb.dev/media/';
const GIFS = {
  chest_press_machine: '0576-DOoWcnA', db_bench_neutral: '0352-pP8wP2P', cable_chest_press: '2144-nIR4Rwl',
  incline_chest_press_machine: '1299-jHAnWmT', incline_db_press_neutral: '1623-8eqjhOl', pec_deck: '0596-v3xmPAR',
  cable_fly: '0227-Pr9Rhf4', low_cable_fly: '0179-FVmZVhk', lat_pulldown_vbar: '2616-4c9BhzB',
  lat_pulldown_underhand: '0245-xBYcQHj', one_arm_pulldown: '3563-U5INZY6', seated_cable_row: '0861-fUBheHs',
  row_machine: '1350-7I6LNUG', incline_db_row: '0327-7vG5o25', straight_arm_pulldown: '0237-DT14T9T', face_pull: '0203-wqNPGCg',
  reverse_pec_deck: '0601-xiHiJcA', back_extension: '0489-zhMwOwE', goblet_squat: '1760-yn8yg1r', leg_extension: '0585-my33uHU',
  split_squat_db: '0410-qx4fgX7', step_up_db: '0431-aXtJhlg', seated_leg_curl: '0599-Zg3XY7P', lying_leg_curl: '0586-17lJ1kr',
  db_rdl: '1459-rR0LJzx', hip_thrust_machine: '3523-aWedzZX', hip_abduction: '0597-CHpahtl', hip_adduction: '0598-oHsrypV',
  standing_calf: '0605-ykUOVze', seated_calf: '0594-bOOdeyc', leg_press_calf: '2289-7B4F5nZ',
  shoulder_press_machine: '0603-67n3r98', db_shoulder_press_neutral: '0404-f1jf47L', cable_lateral: '0178-goJ6ezq',
  db_lateral: '0334-DsgkuIt', lateral_machine: '0584-dRTfGZT', cable_ext_rotation: '0235-FWdVhcW', ez_curl: '0447-6TG6x2w',
  rope_hammer_curl: '0165-HPlPoQA', db_hammer_curl: '0312-2NpxjC1', machine_curl: '0575-q6y3OhV', cable_curl: '0868-G08RZcQ',
  concentration_curl: '0297-gvsWLQw', rope_pushdown: '0200-dU605di', vbar_pushdown: '0241-gAwDzB3', db_kickback: '0333-W6PxUkg',
  single_arm_pushdown: '1723-qRZ5S1N', dead_bug: '0276-iny3m5y', ab_crunch_machine: '3760-eXFXCY0', reverse_crunch: '0872-nCU1Ekp',
  cable_crunch: '0175-WW95auq', captain_knee_raise: '0011-03lzqwk', suitcase_carry: '2133-qPEzJjA', side_plank: '0705-RKjH6Lt',
  treadmill: '3666-rjiM4L3', bike: '0798-a8VDgLw', cross_trainer: '2141-rjtuP6X', stair_climber: '2311-j9Q5crt',
  leg_press: '0739-10Z2DXU', hack_squat: '0743-Qa55kX1', pallof_press: '0979-9pa4H5m', heel_taps: '0006-qaZVsGk',
  flutter_kicks: '0459-UVo2Qs2', lying_leg_raise: '0620-WhuFnR7', russian_twist: '0687-XVDdcoj', bicycle_crunch: '0262-rbu5UUb',
  db_side_bend: '0407-IpONWYv',
};
export const gifUrl = (ex) => (ex && GIFS[ex.id] ? GIF_MIRROR + GIFS[ex.id] + '.gif' : null);
export const gifBackupUrl = (ex) => (ex && GIFS[ex.id] ? GIF_BASE + GIFS[ex.id].split('-')[1] + '.gif' : null);

export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
export const GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio'];
