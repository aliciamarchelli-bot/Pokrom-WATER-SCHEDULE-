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
| `data/daily-tips.json` | **The daily tips.** Edit this to add, change or switch off tips. |
| `data/moves.json` | **The exercise animations**: the key poses of each movement. |
| `js/screens/` | One file per screen: `today.js`, `train.js`, `progress.js`, `cycle.js`, `more.js`, `library.js`, `habits.js`, `pilates.js`, `weight.js`. |
| `js/store.js` | Saving and loading your data, backup files. **The default habit list is here.** |
| `js/stats.js` | Calculations: last session, best ever, weekly counts, strength trend. |
| `js/habits.js` | Habit streaks, sleep averages, pilates challenge progress. |
| `js/cycle.js` | Cycle lengths and regularity, and the limits used for doctor prompts. |
| `js/weight.js` | Weigh-ins, the rolling average and the weigh-in schedule. |
| `js/tips.js` | Picks today's tip and remembers when you closed it. |
| `js/moves.js` | Draws and animates the exercise figures from `data/moves.json`. |
| `js/library.js` | Loads the exercise library. |
| `js/dates.js`, `js/ui.js`, `js/backup.js` | Small helpers. |
| `sw.js` | Offline support (the "service worker"). |
| `manifest.webmanifest`, `icons/` | Name and icon used when added to the home screen. |

## Colours and phone use

The app is always dark, in an "afterglow" palette: deep plum-night
background, rose pink, and a pink-to-peach glow on headings and main
buttons. All colours are in the first block of `styles.css`, each with a
note saying where it's used. If you change one, keep text easy to read
against its background (a contrast checker such as WebAIM's helps).

It's built for one thumb: everything you tap is at least about 44 pixels
(the size of a fingertip), text is at least 13 pixels, and nothing scrolls
sideways on phones down to 320 pixels wide. The kg box when logging a set is
wide enough for weights like 102.5.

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

## Exercise animations

Every exercise has a small looping drawing at the top of **How to do it**
(in the logger and in the library). A stick figure goes through the
movement. The steps are written out underneath and **stay still**; only the
drawing moves. A small pink number in the top corner of the drawing shows
which step it is on. The **pink glow** marks where you should feel it, and
it brightens on the hard part of the rep.

- Tap the drawing (or the ❚❚ button) to pause; tap again to play.
- The first time you open an exercise, "How to do it" starts open. Once
  you've logged it, it starts closed, and after that it stays the way you
  left it while you log.
- Drawings only move while they're on screen, to save battery. If your
  phone is set to **reduce motion**, they start paused and you press ▶.
- They are drawn by the app (no video files), so they work offline and
  load instantly on bad signal.

**What they are and aren't.** They are simplified drawings made from each
exercise's written setup and key positions (and your video notes where an
exercise came from a video), to show the shape and direction of the
movement. They are not filmed demonstrations and they are not checked by a
coach. For exact form, the written cues and your videos come first.

**How they're described** (`data/moves.json`): each movement is a few key
poses ("frames"). The app works out the elbows and knees and blends smoothly
from one pose to the next. A frame looks like this:

```json
{ "hip": [100, 91], "sh": [100, 61], "handN": [104, 52], "e": 1,
  "ms": 1000, "hold": 600, "say": "Pull the rope to your face" }
```

- The drawing area is 200 wide and 150 high. `x` goes right, `y` goes
  **down**, the floor is at `y` 140, and a standing ankle is at about 137.
  Side views face right.
- `hip` and `sh` (shoulder) place the body. `handN`/`footN` are the near
  hand and foot; `handF`/`footF` are the far ones (drawn darker).
- `say` is the step's text (listed under the drawing, numbered in order), `ms` is how long the move into this pose takes,
  `hold` is the pause there, and `e` (0 to 1) is the effort (glow
  brightness).
- A frame keeps everything it doesn't set from the frame before. The
  **last** frame is the starting position.
- To change a step's text or a timing, edit `say`, `ms` or `hold`. To nudge a
  pose, change a number by a few units and reload.
- To add an animation for a new exercise, copy a similar movement, rename
  its key to your exercise's `id` (exactly as in `exercises.json`) and
  adjust. An exercise without an entry simply shows no drawing.

The `about` line at the top of the file lists the other options (explicit
elbows/knees, front and top-down views, equipment, cables, weights, glow
spots).

Some movements are hard to see from the side. The **open book** is drawn
**from above** (you lying on your side on the mat, seen from the ceiling),
with a dashed pink arrow for the path of the arm. Three extras make that
work:

- Props `["mattop", x, y, w, h]` (a mat seen from above), `["label", x, y,
  "text"]` (a small grey note such as "View from above") and `["arrow", x1,
  y1, cx, cy, x2, y2]` (a dashed curve from `x1,y1` to `x2,y2` that bends
  towards `cx,cy`, with an arrowhead).
- The attachment `{ "type": "hand", "at": "handN" }` draws a fist whose
  size is the frame's `hs`: use it for a hand pointing up at the ceiling,
  coming towards you. `hs` 0 hides it.
- `eyeOff` (`[dx, dy]` from the centre of the head) places the eye
  yourself, so the eyes can follow the hand.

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

## Daily tip

A card at the top of Today shows one short tip a day. It is not a pop-up:
scroll past it, or close it with ×. Closing saves today's date in the
browser under its own key, `glow.tipLastSeen`, so the tip stays closed for
the rest of the day and a new one appears tomorrow. (Undo in the message
that appears, or More › "Show today's tip again", brings it back.) This key
is kept out of your backup on purpose.

**Which tip:** the day of the year (1 January = 1, 31 December = 365 or
366) divided by the number of tips; the remainder picks the position in the
list, counting from 0. With 34 tips, 12 December (day 346) shows tip number
346 − 340 = 6, the seventh in the file. Everyone gets the same tip on the
same date, and the tips go round in file order. The file is ordered so the
same category never shows two days running.

**Editing tips** (`data/daily-tips.json`): each tip looks like this:

```json
{
  "id": "sleep-wake",
  "category": "sleep",
  "text": "A steady wake-up time, weekends included, is one of the simplest ways to settle your sleep.",
  "source": "CDC sleep tips: keep the same bedtime and wake time, including weekends"
}
```

- `category` must be one of the ids in the `categories` list at the top of
  the file: `supplements`, `sleep`, `nutrition`, `strength`, `rest`,
  `warmth`, `calm`, `cycle`, `checkups`.
- `source` is optional. Where a tip states a fact or a number, it names
  where it comes from, so you can check it; it shows under "Where this comes
  from" on the card.
- To switch a tip off without deleting it, add `"active": false`.
- Adding or removing tips changes which tip shows on which date. That's
  expected.

The tips are prompts, not medical advice. Three are always in the list: book
and keep a preconception check-up; no unlabelled herbal mixtures unless a
doctor knows exactly what's in them; and any change in your cycle means see
a doctor, not train harder.

## Weight

Weight has its own **Weight** tab in the bottom bar (next to Train), so a
weekly weigh-in is one tap away. It is also reachable from **More › Body
weight**. It is not on Today.

- **Log**: date (today unless you change it) and kg. A comma works as the
  decimal point. One weigh-in per date: logging the same date again replaces
  it, with Undo.
- **Schedule**: weekly by default. The screen shows when the next weigh-in is
  due, and asks for it once it is. You can switch to daily.
- **Rolling average** (the solid line): the average of every weigh-in in a
  window ending on that date. The window is 4 weeks when you weigh weekly
  (about 4 weigh-ins) and 7 days when you weigh daily. One weigh-in can be
  up or down because of water, food or your cycle; the average shows the
  direction.
- **Average change**: the average now minus the average 4 weeks ago (7 days
  ago when daily). It appears once there's a weigh-in that old.
- **Target**: set it at the bottom of the screen; it shows as a dashed line,
  and the numbers say how far the average is above or below it.
- The chart shows the last 3 months, the last year, or everything.

There is no calorie or food tracking, by design.

## Your data

All data is one object saved in the browser's localStorage under the key
`glow.data`: workouts, habits, sleep, pilates, cycle log, weigh-ins and
settings (including your target weight). A backup file is that same object
as readable JSON. Restoring
a backup replaces everything; the data it replaced is kept aside so More ›
"Undo the last restore" can bring it back.

## Putting it online (GitHub Pages)

This repository already publishes the watering schedule with GitHub Pages.
Once the `glow/` folder is on the branch Pages publishes from (normally
`main`), the app is at:

`https://aliciamarchelli-bot.github.io/Pokrom-WATER-SCHEDULE-/glow/`

Every time you publish a change, also change `VERSION` in `sw.js` (e.g.
from `glow-v9` to `glow-v10`). When you next open the app, it downloads the
whole new version and reloads itself once, a few seconds after opening. The
number is shown at the bottom of **More** (e.g. "Glow 1.1.0 (v8)"), so you
can check which version your phone has.

If you **add a new file**, also add its path to the `FILES` list in `sw.js`,
or it won't be available offline.

If you only edit a file and forget to change `VERSION`, the change still
arrives, one open later: the first open fetches it in the background, the
second shows it.
