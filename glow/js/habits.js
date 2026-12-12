// Habits, sleep and the pilates challenge: the daily bits on the Today screen.

import { db, save } from './store.js';
import { todayStr, addDays } from './dates.js';

// ---------- habits ----------

export function isDone(habitId, date) {
  return (db.habitLog[date] || []).includes(habitId);
}

export function toggleHabit(habitId, date) {
  const list = db.habitLog[date] || [];
  db.habitLog[date] = list.includes(habitId) ? list.filter((h) => h !== habitId) : [...list, habitId];
  if (!db.habitLog[date].length) delete db.habitLog[date];
  save();
}

/**
 * Days in a row a habit was done. If today isn't ticked yet, the streak
 * counts back from yesterday: the day isn't over, so it isn't broken.
 */
export function streak(habitId, today = todayStr()) {
  let day = isDone(habitId, today) ? today : addDays(today, -1);
  let n = 0;
  while (isDone(habitId, day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

/** How many of the last `days` days (including today) the habit was done. */
export function doneInLast(habitId, days, today = todayStr()) {
  let n = 0;
  for (let i = 0; i < days; i++) if (isDone(habitId, addDays(today, -i))) n++;
  return n;
}

// ---------- sleep ----------

/** Average hours over the nights logged in the last `nights` days, or null. */
export function sleepAverage(nights = 7, today = todayStr()) {
  const values = [];
  for (let i = 0; i < nights; i++) {
    const v = db.sleep[addDays(today, -i)];
    if (typeof v === 'number') values.push(v);
  }
  if (!values.length) return null;
  return { avg: values.reduce((a, b) => a + b, 0) / values.length, count: values.length };
}

/** The most recent hours logged, to start the stepper from. */
export function lastSleep() {
  const dates = Object.keys(db.sleep).sort();
  return dates.length ? db.sleep[dates[dates.length - 1]] : null;
}

// ---------- pilates challenge ----------

let challenge = null;

export async function loadPilates() {
  const res = await fetch('data/pilates-challenge.json');
  if (!res.ok) throw new Error(`pilates-challenge.json: HTTP ${res.status}`);
  challenge = await res.json();
}

export function pilatesChallenge() {
  return challenge;
}

/** The first day number you haven't done yet, or null when all are done. */
export function nextPilatesDay() {
  if (!challenge) return null;
  const d = challenge.days.find((x) => !isPilatesDone(x.day));
  return d || null;
}

/** The challenge day you ticked today, if any. */
export function pilatesDoneToday(today = todayStr()) {
  if (!challenge) return null;
  return challenge.days.find((x) => db.pilates.done[x.day] === today) || null;
}

export function pilatesDoneCount() {
  return Object.keys(db.pilates.done).length;
}

export function isPilatesDone(day) {
  return Object.prototype.hasOwnProperty.call(db.pilates.done, String(day));
}

/**
 * Tick or untick a challenge day. `date` is when you did it; pass null when
 * catching up on days done before you used the app (date unknown).
 */
export function togglePilates(day, date) {
  if (isPilatesDone(day)) delete db.pilates.done[day];
  else db.pilates.done[day] = date || null;
  save();
}

