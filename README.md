# Gym Log: personal workout tracker (PWA)

A/B/C rotation · editable logging with history · progression targets · gentle core ladder ·
exercise demos and muscle maps · works offline · all data stays on your iPhone.

## What's in the folder

| File | What it does |
|---|---|
| `index.html`, `css/app.css` | The app shell and styling |
| `js/app.js` | All screens (Today, Session, History, Core, Library, More) |
| `js/engine.js` | Picks the workout, rotates exercises, calculates targets, runs the core ladder |
| `js/data/exercises.js` | **Exercise library** (72 exercises with wrist/shoulder safety tags, tips, images) |
| `js/data/program.js` | **The program**: A/B/C slots, alternatives, finishers, core ladder levels |
| `js/db.js` | Saves data on the phone (IndexedDB) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Make it installable and usable offline |

No build step: these files are the app. GitHub Pages serves them as they are.

---

## 1 · Put it online with GitHub Pages (one-time)

GitHub only hosts the **code**. Your workout data never leaves the phone.
Free GitHub Pages needs a **public** repository. That's fine: the code contains no personal data.

### Option A: from this Mac with the GitHub CLI (recommended; Claude can do the steps after you log in)

```bash
brew install gh
```
```bash
gh auth login
```
(Choose GitHub.com → HTTPS → "Login with a web browser". **You** do the login yourself.)

Then, inside this folder:
```bash
git init -b main && git add . && git commit -m "Gym Log v1"
```
```bash
gh repo create gym-app --public --source . --push
```
```bash
gh api -X POST repos/{owner}/gym-app/pages -f "source[branch]=main" -f "source[path]=/"
```
After 1–2 minutes the app is live at **`https://<your-username>.github.io/gym-app/`**.

### Option B: only through the website
1. github.com → **New repository** → name `gym-app` → Public → Create.
2. **Add file → Upload files** → drag in everything from this folder (including `css`, `js`, `icons`) → Commit.
3. **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, folder `/ (root)` → Save.

---

## 2 · Install on your iPhone

1. Open **Safari** (not Chrome) → go to `https://<your-username>.github.io/gym-app/`.
2. Tap **Share** → **Add to Home Screen** → Add.
3. **Always open it from the home-screen icon.** The installed app has its own storage, separate from Safari.
4. Open it once while online and tap through the tabs. After that it works offline in the gym.
   (Exercise images are saved the first time they're shown.)

## 3 · Keeping your data safe

- Data is stored on the phone only. **Deleting the home-screen app deletes its data.**
- **More → Export backup** once a week → save to Files / iCloud Drive. The app reminds you.
- New phone or reinstall: **More → Import backup**.

## 4 · Updating the app

When the code changes: commit and push (or re-upload). The app picks up new files the next time it's opened online.
If a change doesn't show, close the app fully and reopen it. For bigger changes, bump `VERSION` in `sw.js`.

## 5 · Tuning it yourself

- **An exercise isn't in your gym:** tap *Swap* → "isn't in my gym", or mark it on the exercise page. No code needed.
- **Machine settings** (seat height etc.): exercise page → *My machine setup*.
- **Change the program:** edit `js/data/program.js` (slots, sets, rep ranges, alternatives).
- **Add an exercise:** add a line in `js/data/exercises.js`. `img` is the folder name in
  [free-exercise-db](https://github.com/yuhonas/free-exercise-db/tree/main/exercises) (public-domain images).

## Training rules built in

- **Rotation:** A Chest+Back → B Legs+Core → C Shoulders+Arms. Core on B (2) and C (1).
- **Session:** warm-up cardio (5–10 min, machine rotates) → main block → core (B/C) → short finisher (2 light moves × 2 rounds, ~5 min). About 60 min.
- **Volume:** sessions 1–15: 5 exercises · 16–30: 6 · 31+: 7.
- **Variety:** main lifts change every 4 weeks (so progress is measurable); accessories change every session.
- **Progression:** prefilled targets, but you log what you actually did. All sets at the top of the range → weight up next time.
  Way below the range → slightly lighter.
- **Core ladder:** level up only after 2 successful sessions in a row; never automatically down; "Easy day" still counts.
- **Safety:** nothing that loads the palm/wrist (no push-ups, palm planks, dips, straight-bar curls).
  Shoulder-risky moves (behind-neck, upright rows, overhead triceps) are excluded; presses use neutral grips.

## Credits

- Exercise animations: [ExerciseDB](https://github.com/ExerciseDB/exercisedb-api) open dataset (GIFs loaded from static.exercisedb.dev).
- Exercise photos (fallback): [free-exercise-db](https://github.com/yuhonas/free-exercise-db), public domain.
- Anatomy map polygons: [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter), MIT License, Copyright (c) 2020 GV79.
