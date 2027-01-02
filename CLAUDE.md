# Gym Log: app guide

This file explains the app to anyone working on it, including a new Claude session.
The owner is Oktay, who writes in Turkish. Reply to him in Turkish, in plain and simple words.

## What it is

Gym Log is a personal gym training app. It is a plain-JavaScript PWA with no build step and no framework.
- Live at https://cayandemirkir.github.io/gym-app/ (GitHub Pages, repo `cayandemirkir/gym-app`, branch `main`).
- Installed on an iPhone with Safari → Share → Add to Home Screen.
- All data stays on the phone in IndexedDB. There is no server and no account.

## How we work (important)

1. Work only in this folder: `/Users/demirkirc/Desktop/gym_app`.
2. Oktay chose fully automatic updates on 27 Dec 2026: commit each finished round straight to `main`, no pull request. Keep the Mac folder and GitHub the same.
   - One commit per round with a short explanation: title `vNN: what changed`, then a few plain bullets.
   - Never force-push or rewrite history. To undo, make a new commit that restores the old files with a higher `VERSION` in `sw.js`.
   - The repo is public: no personal health information, no `.DS_Store`.
3. **Never delete or break the training data saved on the phone.** Every change must be backward compatible:
   - IndexedDB name `gymapp`, `DB_VERSION = 1`. Do not rename or bump it.
   - Stores: `sessions` (keyPath `id`) and `kv` (keyPath `key`; keys `settings`, `core`, `notes`, `activities`, `strava`, `stravaActs`).
   - Dates are UTC ISO strings. Keep them that way.
   - New fields must be optional and have defaults. `load()` in `js/app.js` merges saved settings over `DEFAULT_SETTINGS()`.
   - Never remove or rename an existing field that old sessions use.
   - A one-time change to a saved setting needs a flag so it runs only once. Example: `settings.lookV = 2` switched the theme to Sand once.
4. Bump `VERSION` in `sw.js` every time app files change, so phones pick up the update.
   It is `'v49'` as of 2 Jan 2027.
5. Run `npm test` (Node's built-in test runner) before handing files over.

## Files

| File | What it does |
|---|---|
| `index.html` | Shell page. Paints the saved theme early from `localStorage` (`gym-look`), with Sand as the default. |
| `sw.js` | Service worker. App files are network-first (`cache: 'no-cache'`). The ready-made pictures use a separate cache, `gym-preview-v2`. `FILES` lists what gets cached. |
| `manifest.webmanifest` | PWA manifest (Sand colours). |
| `js/body.js` | Numbers for the Body tab: weekly sets per muscle, rest estimate, measurements. |
| `js/bodyimport.js` | Reads measurements from copied text (body scan, iPhone shortcut) and from the Apple Health export (`export.zip`, streamed). Also reads scan screenshots on the phone (`readScans`): dark letters on white, then `parseScans`. Loaded only when needed, saves nothing itself. |
| `js/ocr/` | tesseract.js and its English data (~7 MB, Apache 2.0). Loaded and stored in the `gym-ocr-v1` cache the first time a screenshot is read, so it is not in `FILES`. New files there need a new cache name in `sw.js`. |
| `js/focus.js` | Numbers for the focus tab: today's mix, moves per area, weekly sets, strength gains. |
| `js/target.js` | Today's weight and reps (`strengthTarget`): progress, time off, coming back, being stuck. Sources in its header. |
| `js/bodyplan.js` | How weight and measurements change the plan (`bodyPlan`): goal, trend, noise limits, extra sets, longer warm-up. Sources in its header. |
| `js/coach.js` | Numbers for the Coach tab: review, mood, weekly rhythm, change against last time, weekly challenge. |
| `js/progress.js` | Numbers for the graphs in History: one line per exercise (`series`), overall strength, last weeks. |
| `js/finish.js` | The Finish screen: numbers of the workout (`finishStats`) and its pages (`finishPages`). |
| `js/outdoor.js` | Numbers for the Activities tab: cleaning, merging without doubles, route packing (encoded polyline, at most 400 points) and drawing, splits, weeks, calories. |
| `js/trackimport.js` | Reads GPX, TCX, FIT (also .gz) and the whole Strava download (.zip with `activities.csv`). Loaded only when needed, saves nothing itself. |
| `js/extras.js`, `js/data/extras.js` | Extra plans (v48): the plans as data (`PLANS`, `CATS`, rep ranges) and the builder `buildExtra(id, { place, mins }, state)`, the order of the guided flow (`flowNext`, `flowGap`). Tests in `tests/extras.test.js`. |
| `js/extrasview.js` | Extra plans on the screen: cards on Today, the sheet, helpers for timed workouts (`allTimed`, `movesDone`). |
| `js/outdoorview.js` | The Activities tab: pages, sheets and its actions (`activityTab(...)`, used by `app.js`). |
| `js/strava.js` | Automatic Strava sync: sign-in, fetching, the 7-day limit, joining with your own activities. |
| `server/` | The small Cloudflare Worker that holds Strava's secret key, and how to set it up. Not part of the app; a change only counts after pasting it into Cloudflare again. |
| `js/app.js` | All screens, rendering, actions and event handlers (~87 KB). Uses `data-action` for clicks and `data-field` for inputs. |
| `js/engine.js` | Training logic with no DOM: building sessions, rotation, progression, the core ladder, calories, backup validation. Covered by the tests. |
| `js/db.js` | IndexedDB wrapper: get/set kv, sessions, and an atomic `replaceAll` used by backup import. |
| `js/data/joints.js` | `AREAS` (neck, shoulder, elbow, wrist, hand/grip, upper back, lower back, hip, knee, ankle) and `LOAD`: for every exercise the areas it stresses, 2 = high, 1 = some. `loadOf(exId, area)`. A new exercise needs a line here (a test checks it). |
| `js/data/program.js` | Workout templates A/B/C and the extra templates for other weeks (F1/F2 full body, U1/U2 upper, L2 legs, PU push, PL pull; `kind` = colour A/B/C), `DAY_PLANS` (days a week → order), `STRENGTH` (all strength templates), `CORE`, `FOCUS`, finisher, core skills and ladders, warm-up machines, shoulder prep, focus areas, durations. |
| `js/data/exercises.js` | Exercise library: name, equipment, group, muscles, wrist and shoulder load, weight step, image id, tips. |
| `js/data/guide.js` | `GUIDE`: the How-to of each exercise as must do (`do`) and must not do (`dont`), every line `[English, Turkish]`, plus `src` (at least 2 expert pages it was checked against, shown as links). Rule from Oktay: look every exercise up one by one on the web before writing or changing a line, and check the 3D movement against the same sources. Without an entry the old `tips` show. |
| `js/data/anatomy.js`, `js/musclemap.js` | Muscle map drawing. |
| `js/player3d.js` | Shows the 3D figure in the large animation box. One WebGL canvas for the whole app, moved into the new page after each `render()`. `HAS_3D` lists the exercises that have a 3D movement. If 3D can't run, a still picture stays. There are no old GIFs or photos any more (removed in v34). |
| `img/moves/<id>.webp` | Small moving pictures of the 3D movements for lists (144 px, see-through background, made from the same `MOVES`). `preview3d()` in `js/player3d.js` gives the path; a missing picture shows the muscle map. Stored on the phone in the `gym-preview-v2` cache (`savePreviews()`), so a changed picture needs a new cache name in both `js/player3d.js` and `sw.js`. |
| `img/moves/still/<id>.webp` | The same picture standing still and sharper (288 px, `still3d()`): Today, today's plan, and behind the large 3D view while it loads. In `app.js`: `still(exId, cls)`. |
| `js/data/guide-home.js` | `GUIDE_HOME`: the same How-to form for the 31 home, yoga and cardio moves of v48, spread into `GUIDE`. |
| `js/3d/figure.js` | The rigged human (posing, inverse kinematics, colours in `LOOK`) and the equipment (dumbbell, bench, cable station, weight stack, seat, rope). |
| `js/3d/moves.js` | `MOVES`: one entry per 3D exercise with camera, tempo (or `loop` seconds for walking, pedalling, taking turns and holding still), phase names, equipment and `pose(p)` for p = 0…1. |
| `js/3d/moves-legs.js`, `moves-upper.js`, `moves-core.js`, `moves-cardio.js` | The movements added in round 26, merged into `MOVES`. |
| `js/3d/moves-stretch.js` | The 20 stretches and mobility moves (round 30). Moves with a left and a right show the LEFT side; `stage.set(id, keepView, mirror)` mirrors figure and equipment for the right (`data-mirror` on the picture). |
| `js/3d/moves-home.js`, `moves-yoga.js` | The 31 moves of v48: body weight, dumbbells on the floor, cardio on the spot, yoga poses. |
| `js/3d/kit.js` | Parts that several movements share: feet, walking (`gait`), turn taking (`alt`), leg press, pulldown station. |
| `js/3d/stage.js` | Camera, lights, turning with a finger, and drawing. |
| `js/3d/body.json` | Body mesh and rig from MakeHuman assets (CC0), plus shorts, shoes and soles as separate meshes. The body under the clothes is left out of the file. |
| `js/3d/three.*.min.js`, `RoundedBoxGeometry.js` | three.js 0.180 (MIT), kept locally so it works offline. |
| `js/i18n.js` | `t('English text', vars)` with a Turkish dictionary, `tDyn()` for engine text, and `locale()`. The `nav:` prefix separates double meanings, such as "Back" the button versus "Back" the muscle group. |
| `js/sound.js` | Web Audio beeps, bell and chime. Sets `navigator.audioSession.type = 'ambient'` so the sounds mix with music in other apps (Spotify) instead of pausing it; the silent switch mutes them. Never use speechSynthesis: speaking pauses other audio on iPhone. `countdown()` puts the 3 rest beeps and the end sound on the audio clock. `setEnabled()` = Settings → Sounds (`settings.sound`). |
| `js/theme.js` | Themes (`sand` is the default, `ember` is dark) and fonts. |
| `js/chart.js` | SVG charts: `lineChart` (real time between points), `miniLine` for lists, `barChart` per week. `readChart` shows the touched value; the values are in `data-marks`. |
| `tests/engine.test.js` | Unit tests for the engine (`npm test`). |
| `css/app.css` | All styles. Themes switch with `[data-theme="..."]`. |
| `fonts/`, `icons/` | Local font files and app icons. |

## Features

**Today tab**
- Greeting by time of day: "Good morning / afternoon / evening, <name>". The name is set in Settings → Me. It is optional and defaults to "Çayan".
- Hero card: "Training N", the workout name, number of exercises/sets/minutes, a small body map of the muscles, 4 small still pictures (a tap opens the exercise pop-up), Start, duration (30 / 45 / 60 min).
- "Or pick another workout": one card per workout in the week plan (name + small body map, `data-action="pick"`).
- Stats: this week done / goal, 🔥 week streak (`E.weekGoal`: weeks in a row with your number of workouts, Monday–Sunday), sessions. Then today's plan: every row opens the exercise pop-up (`data-action="info"`: large moving 3D figure, muscles worked, how to).
- A banner asks about a temporary injury after `INJURY_CHECK = 10` strength workouts.

**Rotation and program**
- Workouts are A Chest + Back, B Legs + Core and C Shoulders + Arms.
- Days a week (`settings.days`, 2–6, default 3; optional): 2 = full body ×2, 3 = A/B/C (the pattern from `settings.pattern`, with `patternPos`), 4 = upper/legs ×2, 5 = push/pull/legs/upper/legs, 6 = push/pull/legs ×2 (from StrengthLog's split guide, ~10+ hard sets per muscle a week). Changing days keeps all history; progress is per exercise.
- Injuries (`settings.injuries`, optional list of `{area, kind: 'perm'|'temp', strict, at}`): `E.hurts()` leaves out exercises with high load on the area (strict: any load). Not the equipment: holding a dumbbell with a straight wrist is fine. `at` = strength workouts done when it was added. Never put the owner's own injuries into code, defaults or tests: the repo is public, the user picks them in the app.
- Main lifts stay the same for `MAIN_BLOCK = 4` occurrences, then rotate. Accessories rotate every session.
- Phases are based on the number of strength sessions done:
  - Phase 1 (fewer than 15 sessions): 5 exercises.
  - Phase 2 (15–29): 6 exercises.
  - Phase 3 (30 or more): 7 exercises.
  - The phase is no longer shown on the card.
- Duration changes the counts. 30 min means 2 fewer main exercises and 1 fewer finisher move. 60 min means 2 more and 1 more.

**Stretches** (`settings.stretch`, default on; switch in Settings → During a workout)
- `STRETCHES` in `program.js`: `kind` move (warm-up) or hold, seconds, `side`, `auto: false` = only when the user picks it (cat-cow and down dog lean on the wrists).
- `STRETCH_PLAN`: warm-up moves 2 / 3 / 3 and end stretches 1 / 2 / 2 for 30 / 45 / 60 min, in every workout. `E.hurts()` applies.
- They rotate over all workouts (`E.stretchRound`, read from the saved sessions, nothing extra is stored): every suitable stretch comes once before one comes again, the warm-up and the end each have their own round, and two workouts in a row never plan the same one when there is enough choice (injuries can leave few). A planned but skipped stretch comes again after the others. Only the first warm-up move is tied to the day (`STRETCH_WARM`); at the end other muscles than last time go first, then the muscles trained most today.
- Blocks `mobility` (front) and `stretch` (end, or added at any moment with "+ Stretch", `E.addStretch`). `E.isStretch(it)`: they run by seconds, sets have `side: 'L' | 'R'`, and they never count for records, volume, set counts, weekly muscle sets or weight targets. After the left side the right side starts by itself (8 s to turn around).

**Extra plans** (Today → "Something different today?", v48)
- 4 kinds: stretch & recovery (yoga, recovery, hips & legs, back/neck/shoulders; 10/20/30 min), full body and one muscle (20/30/45), cardio (15/20/30). Places: gym, home with dumbbells, home without (`settings.place`, `settings.extraMin`, both optional).
- They are saved as normal sessions with a `template` starting with `X_`, which is not in `TEMPLATES` or `STRENGTH`. So the A/B/C order, the training number, the phase and the core ladder's pointer never move. Weights and records do carry over, because progress is per exercise.
- Optional session fields: `place`, `flow`, `circuit`, `noWarm`. Use `E.noWarm(s)` for "has no warm-up machine", `E.isExtra(s)` for an extra plan.
- Block `cardio` runs by time and counts as `E.isStretch`: no records, sets, volume or muscle sets.
- `flow`: after a timed move the next one starts by itself (`flowOn` in `app.js`), with Start now / Skip / Pause.
- Plans with only stretches don't count for the week goal (`E.weekGoal`), all others do.
- A plan that has no good version at a place says so (shoulders, biceps and triceps without weights). Don't fill it with poor exercises.
- `BODY_ONLY` (no weight at all: reps climb, never kg) and `EACH_SIDE` are in `exercises.js`. The yoga poses are `auto: false` in `STRETCHES`: never planned in A/B/C by themselves.

**Focus area** (Settings, default core)
- The choices are core, biceps, triceps, shoulders, chest, back, legs and glutes.
- A non-core focus replaces the core slots with `extra` block items.
- The third tab shows the focus area (`renderCore`, the same page for all areas):
  - The title opens the sheet to change the area.
  - "Today's mix" (`F.makeMix`): 3 moves, one to get better at, one not done for a while, one never tried. It stays the same all day (`gym-mix` in `localStorage`, not workout data); Shuffle makes another. Start runs them one after the other (`view.mixRun`), each logged with `E.logCoreItem`.
  - Core: five skills as one shape. Other areas: strength gained since the first time. Both: sets this week (goal 10).
  - All moves as still pictures, split into "Not tried yet" and "Tried". No explanations here: they are on the page of a move. Keep it that way.

**During a workout**
- Warm-up card:
  - The machine is picked from small picture buttons (`warm-machine`). The treadmill is the default, unless it is excluded.
  - The timer runs in Free or Timed mode.
  - After stopping (or with "Done without the timer?"), time, distance in km and incline % (treadmill only) can be typed or changed. From these the app shows speed, pace and kcal. Distance changes kcal on the bike, recumbent bike, rower and cross trainer too (`E.warmMet`). The stair climber has no distance.
  - A past workout's warm-up can be edited in History (✎ Edit).
  - Shoulder prep is a collapsible section.
- Sets are ticked to log them.
- Timed holds use a 3-2-1 overlay and a ring countdown. The last 3 seconds beep like in a rest (timed warm-up too): `sound.countdown(ms, kind, channel)`, one channel per timer. `sound.keepAlive()` runs on every tap to wake the audio clock after a call or a locked screen.
- Discarding a workout always asks "Are you sure?" (`confirmSheet` with `keep`): the safe button comes first and quick double taps don't count.
- Rest timer:
  - A centred card with a ring.
  - The last 3 seconds play one beep per second (3, 2, 1), then a different end sound at 0 (bell strike by default). Rest sounds and all sounds can be turned off in Settings.
  - There is also a longer rest between different exercises.
- Rest times can be changed in Settings (main / accessory / core / between).
- "+ Main exercise" adds a lift after the other main exercises. It offers moves that fit the workout or moves from a chosen muscle group. "+ Core/<focus> exercise" adds to the end.
- Exercises can be swapped; `slot.alts` are swap-only choices. The Swap sheet (`E.swapChoices`) shows at most 4 moves, never one that is already in this workout or not in the gym. Keep it short. "🚫 Not in my gym" under the sets marks the exercise (`settings.excluded`) and swaps to the first alternative.
- After a set, the sets still to do take its weight and reps (`carryOn`). A later set the user changed by hand keeps its numbers (`set.own`, optional).
- "My note for this machine" (`state.notes[exId]`) is a text box under each exercise; its FX part (`note`) is drawn once per exercise so typing is not interrupted.
- "New record!" is a separate layer (`#pr-pop`, `showRecord`): in smoothly, out after 3 s, hidden when you go to another exercise.
- Sheets close by pulling the handle (or the sheet, when scrolled to the top) down.
- The last 2 previous sessions are shown below the sets.
- Other tabs are locked until the workout is finished or discarded.
- The screen stays on through the Wake Lock (iOS 18.4+ for home-screen apps).
- The Finish screen (`renderSummary`, numbers and pages in `js/finish.js`): named tabs on top, the next page peeks in, an arrow on the right. 5 pages with their own shapes: Today (ring per exercise, kettlebell/flame/badge), Muscles (body map), Progress (bars, strength against last time, barbell), Fun, Streak. Everything fits one screen: it must never scroll down and shows no tab bar. Confetti, and Share (a 1080×1350 picture through `navigator.share`, text or clipboard as fallback).
- Editing a finished workout (`view.edit`, `renderEdit`): ✎ on the Finish screen and in History → a workout. Weight, reps, ✓ and extra sets; only Save writes (`E.withSets`, a new object). On the Finish screen records and core levels are worked out again from `view.summary.core` (`E.redoEvents`); an edit in History never changes core levels.
- Swipes: from the left edge to the right = Back (header back button). In a workout, swiping left/right on the set area = next/previous exercise (same as the arrows); the picture/muscle swipe, inputs and sheets are left out.

**Progression**
- Progression is gentle, following the ACSM 2-for-2 idea. Weight goes up only after the top of the rep range is reached at the same weight in 2 sessions in a row.
- `loadStep()` gives 2.5 kg steps on 5 kg-step machines below 100 kg.
- `strengthTarget(exId, reps, block, state, now)` in `js/target.js` picks a `plan` (saved as the optional `item.target.plan`, returned by `history()`):
  - `rep` / `confirm` / `up`: as above; 2+ reps over the range once is also enough for `up`. `lower`: 3+ reps under the range.
  - `hold`: 14–20 days without training: same as last time.
  - `back`: from 21 days off: 90 % (3 weeks), 80 % (4–7 weeks), 70 % (8–15), 60 % (16–25), 50 % (26+) of the last weight, low end of the reps, one set less (`target.cut`). `ramp`: then up to 10 % of the old weight back per good workout (5 % after 16+ weeks).
  - `light` / `again`: same weight and no extra rep for 3 workouts: one easier day, then the old weight with one rep more.
  - `lastBreak()` looks at the exercise's own muscles, so a muscle that only comes up once a month is not "a break". Core moves are shorter after 3 weeks off (`corePart`) and don't touch the ladder.
  - A new note text needs a pattern in `DYN` in `js/i18n.js` (a test checks it).

**Coach tab** (`renderCoach`)
- One line on how it goes + workouts per week, the next workout's targets with the change against last time (a tap says why, `whySheet`), a challenge for the week (`gym-challenge` in `localStorage`, not workout data), what stands still, what got better. No records or pressure while coming back from a break.
- "Your body and the plan" (`bodyCard`, v39): the user picks a goal (`settings.goal` = fat / muscle / both / fit, optional, with `settings.goalAt`). No goal or `fit` = the plan is exactly as before.
  - The trend compares the newest week with 2–10 weeks before. Changes under `NOISE` don't count, one measurement never changes anything, values older than 6 weeks stop counting.
  - Only two changes are possible: warm-up 15 instead of 8 min, or one more set (`item.plus`, optional) for main exercises whose muscles get under 10 sets a week, only with regular training and never after a break. Weights and reps never depend on it.
  - The result is worked out again each time (nothing saved but the goal). Low weight for the height (BMI under 18.5) never gets a push to lose weight. Keep the texts calm, no red.
- The Library has no tab any more: Settings → Exercise library.

- Bodyweight lifts (`BODYWEIGHT` in `exercises.js`, now the pull-up): the weight is only extra weight on a belt, the target is last time + 1 rep. The pull-up is a swap or added choice (`alts`), never planned by itself.

**Core ladder**
- Core skills (brace, flexion, antirot, lateral, lower) each have levels and a streak.
- A solo core or focus workout can be logged from the third tab.

**Calories**
- Activity MET values come from the 2024 Compendium, multiplied by resting burn and minutes.
- Resting burn uses Harris-Benedict when sex is set.
- The treadmill with distance uses the ACSM walking and running equations, including incline.

**Other tabs and settings**
- History: Progress (graphs, opens first) and Workouts (calendar and a list of past sessions).
- Library: all exercises with tips and the muscle map.
- Settings: an accordion where only one section is open at a time, 5 groups (keep it at 5–6):
  - Me & health (name, profile, injuries)
  - Training plan (days a week, order, next workout, focus, not in my gym, program info)
  - During a workout (rest times, warm-up sets, sounds, screen)
  - Look & language
  - Backup & data
- Activities tab (`view.tab = 'out'`): runs, rides, walks, hikes, swims. Saved in `kv` → `activities` (list, fields at the top of `js/outdoor.js`), part of the backup; restoring an older backup without them keeps the ones on the phone. They don't change gym streaks, records, targets or the plan. Files and entries by hand; saved activities are never overwritten by an import.
  The route is drawn without internet; the OpenStreetMap picture behind it only after "Show the map" (`settings.mapTiles`, attribution must stay visible, never load tiles ahead). Never put real routes or activities in code or tests: the repo is public.
  Strava sync (Oktay chose it on 2 Jan 2027): the phone asks his own Worker (`server/`), which adds the secret key and stores nothing. Strava's API policy 6.2 allows its data on the phone for 7 days at most, so the whole list is fetched anew when the app opens (at most every 10 minutes, not during a workout) into `stravaActs`, apart from `activities`, never in the backup. Never copy these into `activities` and never send them to an AI (policy 5.3). "Powered by Strava" and "View on Strava" must stay. `strava` holds the sign-in and is not in the backup either.
- Tab order: Today, Core (focus), Activities, Coach, History, Body. Settings opens from Today, the Library from Settings.
- Workout screen (`sessionParts`, `FX`): one exercise and one set at a time, big weight/reps with − / +, one main button in `#fx-dock`, rest timer inside the page.
  The bar on top has one segment for the warm-up and one per exercise, coloured by block (`--bwarm/--bmain/--bcore/--bfin/--bstr`).
  The muscles page beside the 3D figure shows the body, Front / Back and Main / Helping at once; it must never need scrolling (check the pull-up, it has the most muscles).
  "Exercises" opens the whole list (`planSheet`), ⋯ opens rarely used options (`moreSheet`). Records show at once (`E.isRecord`).
- Body tab (`renderBody`, numbers in `js/body.js`): weekly summary, muscles worked / resting, weight, body composition and tape measurements (`settings.body`, one entry a day, all fields optional, part of the backup).
  "Bring in values" (`importSheet`): one day opens in the form to check, more days ask first; `B.mergeBody` never replaces a saved value. A web app has no direct access to Apple Health, Evolt has no export (its screenshots are read instead). Strava was removed at Oktay's request. Never put real measurements in code or tests. No red on bodies. Settings opens from the button on Today.
- History → Progress (`renderProgress`, v36): overall strength (average change of every exercise with a weight, since its first time), last 12 weeks as bars, one card with a line per exercise, "Done once" at the end. A tap opens the exercise page, where `progressCard` comes first (strength / weight / total kg, 3 months / 1 year / all). A light finisher is not mixed with heavy sets. A drop is never shown in red.
- History → Workouts (`renderHistory`): the calendar month drives the list; colour = kind of workout (`--ta/--tb/--tc/--tcore`, also used for the A/B/C chips). Records of old workouts come from `recordMap` in `js/body.js`.
- Light warm-up sets live in `item.warm`, supersets in `item.ss` (same value on both exercises). Both are optional; never put light sets into `item.sets`.
- `render()` only redraws parts whose HTML changed (`put()`). Keep strings stable for the same state, or animations restart.
- ⓘ buttons open short explanations (`tipBody` in `app.js`).

## Adding a 3D movement

1. Add an entry with the same id as in `js/data/exercises.js` to the file for that body part (`js/3d/moves-*.js`). A new file must also go in the list in `sw.js`.
2. Add the id to `HAS_3D` in `js/player3d.js`, and the phase names to `js/i18n.js`. Add its pictures `img/moves/<id>.webp` and `img/moves/still/<id>.webp` too.
3. Check the hands: palms must face the right way (`axis` runs from the index finger to the little finger).
4. Look up the correct form first (ACE, NASM, NFPT…) and measure the joints at p = 0, .25, .5, .75, 1: elbows, wrists straight, knees over toes, contact with bench, seat and floor.
   Form used now: bench press 45° upper arms, upright forearms, elbows stop just below the bench line. Leg extension: roller just above the ankle, knee on the pivot, about 90° → almost straight. Lateral raise: about 20° in front of the body, soft elbows, stop at shoulder height. Goblet squat: thighs parallel, knees over toes, heels down.
   Machine helpers in `figure.js`: `rack` (weight stack), `station` (cable), `ropeEnds`, `grips`, `seat`, `backPad`. `stationAt` puts a cable station anywhere, `dHandles`, `bar` and `lever` are more handles. `onBall()` in `kit.js` puts a foot on its ball. `front`, `side` and `back` turn that view past a machine that stands in front of the figure. An optional fifth `cam` value moves the view forward (z).
Oktay's rules for the figure: no red muscle highlight on it, always proper loose shorts, nothing suggestive from any angle.
He approved the design on 24 Dec 2026 (goblet squat). Keep it for every new movement. All exercises are in 3D (78 since round 26, 102 since round 30, 103 with the pull-up, 134 with the home and yoga moves of v48).
`arm.fingers` turns the hand apart from the forearm (flat hands on the mat), `leg.in` brings a bent knee across the body.

## Adding text

Any new UI text goes through `t('English')`. Add the Turkish translation to the dictionary in `js/i18n.js`, and avoid duplicate keys.

## Testing tips

- Run the unit tests with `npm test`.
- For a browser check, serve the folder (`python3 -m http.server`) and open it at a phone-sized viewport (390×844).
- Test an upgrade with old data: put sessions and settings into IndexedDB, reload, and check that they are unchanged.
