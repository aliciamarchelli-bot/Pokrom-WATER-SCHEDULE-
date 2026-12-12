# Glow: training, habits and wellness tracker

A personal app that runs in your phone's browser. No account, no server:
everything you log stays in the browser on your phone. It works offline
once it has been opened once with signal.

It lives in the `glow/` folder of this repository. The watering schedule at
the root of the repository is a separate page and is not affected.

## Using it

1. Open the link on your phone (see "Putting it online" below).
2. Add it to your home screen. It then opens like an app, works offline, and
   the browser is less likely to clear its data.
   - iPhone (Safari): Share › Add to Home Screen.
   - Android (Chrome): ⋮ menu › Add to Home screen / Install app.
3. Back up every week or two: More › Back up. Keep the file somewhere safe
   (Google Drive, or send it to yourself on WhatsApp or by email). Today shows
   a reminder if you haven't backed up for 14 days.

## What's in the folder

| Path | What it is |
| --- | --- |
| `index.html` | The page shell and the bottom tabs. |
| `styles.css` | All colours, sizes and layout. Colours are set once at the top. |
| `data/exercises.json` | **The exercise library.** Edit this to add or change exercises. |
| `data/pilates-challenge.json` | The 25 days of the pilates challenge, from the YouTube playlist titles. |
| `js/screens/` | One file per screen: `today.js`, `train.js`, `progress.js`, `cycle.js`, `more.js`, `library.js`, `habits.js`, `pilates.js`. |
| `js/store.js` | Saving and loading your data, backup files. **The default habit list is here.** |
| `js/stats.js` | Calculations: last session, best ever, weekly counts, strength trend. |
| `js/habits.js` | Habit streaks, sleep averages, pilates challenge progress. |
| `js/cycle.js` | Cycle lengths and regularity, and the limits used for doctor prompts. |
| `js/library.js` | Loads the exercise library. |
| `js/dates.js`, `js/ui.js`, `js/backup.js` | Small helpers. |
| `sw.js` | Offline support (the "service worker"). |
| `manifest.webmanifest`, `icons/` | Name and icon used when added to the home screen. |

## Editing the exercise library

Open `data/exercises.json` on GitHub (pencil icon to edit). Each exercise
looks like this:

```json
{
  "id": "hip-thrust",
  "name": "Barbell hip thrust",
  "days": ["glutes"],
  "groups": ["Glutes", "Hamstrings"],
  "equipment": ["Bench, barbell and bar pad"],
  "track": "weight-reps",
  "sets": 3,
  "reps": "8-12",
  "weightStep": 2.5,
  "perSide": false,
  "setup": ["First setup point", "Second setup point"],
  "keyPositions": ["First cue", "Second cue"],
  "source": "starter"
}
```

- `id`: short name with no spaces. **Never change an id after you've logged
  sets for it**: your history is linked to the id. Changing `name` is fine.
- `days`: which day(s) it appears on. Must match an `id` in the `days` list
  at the top of the file (`back`, `glutes`, `upper`, `legs`, `mobility`).
- `groups`: muscle groups, used for the weekly "nothing neglected" check on
  Progress. Use names from the `groups` list.
- `track`: what you record:
  - `weight-reps`: weight and reps (log 0 kg for bodyweight).
  - `reps`: reps only.
  - `seconds`: a timed hold.
  - `minutes`: cardio or long holds.
- `sets`, `reps`: the target shown in the app. `reps` is a range like
  `"8-12"`. When you hit the top of the range on every set, the app tells
  you to go up in weight next time.
- `weightStep`: how much the + and − buttons change the weight. Set it to
  your gym's smallest jump for that equipment.
- `perSide`: `true` if the reps are counted per side.
- `source`: `"starter"` = standard exercise; `"video"` = written from one of
  your videos.
- `fromVideo` (optional): `{ "url": "...", "by": "...", "notes": ["..."] }`:
  what a video said, shown under "From your video" with a link.

The order of exercises in the file is the order on each day.

**Check before saving:** every item except the last in a list needs a comma
after it, and all text goes in "double quotes". If the app says "The
exercise library couldn't load" after an edit, there is a typo in the file.
GitHub's history lets you go back to the previous version.

## How the numbers work

- **To beat**: your sets from the last session of that exercise, before
  today.
- **Go up in weight**: if last session you did at least the target number of
  sets at your top weight and every one reached the top of the rep range,
  the app suggests adding one `weightStep` and pre-fills it.
- **Strength %** (Progress): your best set in the last 4 weeks compared with
  your first session. For weights it uses an *estimated one-rep max*,
  weight × (1 + reps ÷ 30) (the Epley formula), so 40 kg × 10 and
  45 kg × 6 compare on one scale. It's for tracking trends, not a number to
  go and test.
- **Consistency**: workouts per week (Monday to Sunday) against your weekly
  target (More › Weekly workout target). A "workout" is any day with at least
  one logged set. The streak counts weeks, not days, so one missed day doesn't
  reset it.

## Habits, sleep and the pilates challenge

- **Habits**: tap a habit on Today to tick it for today. "Fix past days or
  edit habits" opens a weekly grid where you can tick days you forgot, and
  rename, reorder, add or remove habits. The defaults come from your plan:
  ginger shot, creatine, folic acid, acupressure, and the wall head press
  from the posture video. Change them in the app; no code needed.
- **Streak**: days in a row. If you haven't ticked a habit *yet* today, the
  streak counts back from yesterday, so it only breaks once a whole day is
  missed. Progress also shows "done X of the last 30 days", which a single
  missed day barely moves.
- **Sleep**: on Today, tap − or + to log last night's hours (the first tap
  logs your last value, or 7h). Progress shows the 7-night average and the
  last 14 nights.
- **Pilates challenge**: Today shows the next day you haven't done, with
  its video. "Mark done" records it with today's date. To catch up on days
  done before you used the app, tick them on the full list (their date is
  stored as unknown, so they don't count as "done today").

## Cycle log

Log only the first day of each period, with an optional note. The app works
out the current cycle day, each cycle's length, and how much your recent
cycles vary. It doesn't diagnose anything or predict ovulation.

It shows a gentle "worth mentioning to your doctor" note when:

- a cycle is shorter than 24 or longer than 38 days,
- the shortest and longest of your last 6 cycles differ by 8 days or more,
- it has been more than 38 days since your last period started (with the
  suggestion to take a pregnancy test first, if you could be pregnant).

These limits come from the FIGO (International Federation of Gynecology
and Obstetrics) 2018 system: Munro, Critchley and Fraser, *Int J Gynaecol
Obstet* 2018;143(3):393–408. That paper gives 24–38 days as normal frequency
and a shortest-to-longest difference of up to 7–9 days (depending on age) as
regular. The app uses the strictest end. They are three numbers at the top of
`js/cycle.js`; change them if your doctor gives you different ones.

## Your data

All data is one object saved in the browser's localStorage under the key
`glow.data`. A backup file is that same object as readable JSON. Restoring
a backup replaces everything; the data it replaced is kept aside so More ›
"Undo the last restore" can bring it back.

## Putting it online (GitHub Pages)

This repository already publishes the watering schedule with GitHub Pages.
Once the `glow/` folder is on the branch Pages publishes from (normally
`main`), the app is at:

`https://aliciamarchelli-bot.github.io/Pokrom-WATER-SCHEDULE-/glow/`

After you change a file and it's published, open the app **twice**: the
first open fetches the update in the background, the second shows it.

If you **add a new file**, also add its path to the `FILES` list in `sw.js`
and change `VERSION` there (e.g. `glow-v2`), or it won't be available
offline.
