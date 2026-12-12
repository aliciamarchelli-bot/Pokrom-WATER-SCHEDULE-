// Numbers worked out from your logged sets: previous session, best ever,
// weekly workout counts, strength trend. Nothing here changes data.

import { db } from './store.js';
import { rotationDays, exercise } from './library.js';
import { todayStr, weekStart, addDays } from './dates.js';

const byTime = (a, b) => a.at - b.at;

export function setsFor(exId) {
  return db.sets.filter((s) => s.exerciseId === exId);
}

/** Sets for one exercise on one date, in the order you logged them. */
export function setsOn(exId, date) {
  return setsFor(exId).filter((s) => s.date === date).sort(byTime);
}

/** All sets on a date, any exercise. */
export function allSetsOn(date) {
  return db.sets.filter((s) => s.date === date).sort(byTime);
}

/** Sessions for one exercise, newest first: [{ date, sets: [...] }]. */
export function sessions(exId) {
  const map = new Map();
  for (const s of setsFor(exId)) {
    if (!map.has(s.date)) map.set(s.date, []);
    map.get(s.date).push(s);
  }
  return [...map.entries()]
    .map(([date, sets]) => ({ date, sets: sets.sort(byTime) }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** The most recent session strictly before `date`, or null. */
export function previousSession(exId, date) {
  return sessions(exId).find((x) => x.date < date) || null;
}

/**
 * Estimated one-rep max (Epley formula: weight × (1 + reps ÷ 30)).
 * It lets 40 kg × 10 and 45 kg × 6 be compared on one scale. It's an
 * estimate for tracking trends, not a number to go and test.
 */
export function e1rm(kg, reps) {
  if (!kg || !reps) return 0;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

/**
 * One number per set so sets can be compared ("did I beat last time?").
 * For weight & reps: estimated max. A bodyweight set (0 kg) scores tiny,
 * so adding any weight counts as progress, and more reps beats fewer.
 */
export function score(set, ex) {
  switch (ex.track) {
    case 'weight-reps':
      return set.kg > 0 ? e1rm(set.kg, set.reps) : (set.reps || 0) / 1000;
    case 'reps':
      return set.reps || 0;
    case 'seconds':
    case 'minutes':
      return set.secs || 0;
    default:
      return 0;
  }
}

export function bestSet(sets, ex) {
  let best = null;
  for (const s of sets) if (!best || score(s, ex) > score(best, ex)) best = s;
  return best;
}

/** Best set ever logged before `date`. */
export function bestBefore(ex, date) {
  return bestSet(setsFor(ex.id).filter((s) => s.date < date), ex);
}

/** Dates with at least one logged set. */
export function workoutDates() {
  return new Set(db.sets.map((s) => s.date));
}

/** Last n weeks (oldest first): [{ start: Monday, count: workout days }]. */
export function weekCounts(n, today = todayStr()) {
  const dates = workoutDates();
  const thisMonday = weekStart(today);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = addDays(thisMonday, -7 * i);
    let count = 0;
    for (let k = 0; k < 7; k++) if (dates.has(addDays(start, k))) count++;
    out.push({ start, count });
  }
  return out;
}

/**
 * Weeks in a row you hit your weekly target. The current week only adds to
 * the streak once it's hit; while it's in progress it can't break it.
 */
export function weekStreak(target) {
  const weeks = weekCounts(104);
  let i = weeks.length - 1;
  let streak = 0;
  if (weeks[i].count >= target) streak++;
  i--;
  for (; i >= 0 && weeks[i].count >= target; i--) streak++;
  return streak;
}

/**
 * Suggested day: the one after the last rotation day you trained.
 * If you already trained today, it stays on today's day.
 */
export function suggestedDay() {
  const rot = rotationDays();
  if (!rot.length) return null;
  const ids = rot.map((d) => d.id);
  let last = null;
  for (const s of db.sets) {
    if (!ids.includes(s.day)) continue;
    if (!last || s.date > last.date || (s.date === last.date && s.at > last.at)) last = s;
  }
  if (!last) return ids[0];
  const i = ids.indexOf(last.day);
  if (last.date === todayStr()) return ids[i];
  return ids[(i + 1) % ids.length];
}

/** Muscle groups you trained in the week starting `monday`. */
export function groupsTrained(monday) {
  const end = addDays(monday, 6);
  const hit = new Set();
  for (const s of db.sets) {
    if (s.date < monday || s.date > end) continue;
    const ex = exercise(s.exerciseId);
    if (ex) for (const g of ex.groups) hit.add(g);
  }
  return hit;
}
