// Cycle log calculations. You log only the first day of each period (plus
// an optional note); everything else is worked out from those dates.
//
// The app never diagnoses anything. It only points you to a doctor when a
// cycle looks outside the usual range, using these limits from the FIGO
// (International Federation of Gynecology and Obstetrics) 2018 system:
//   Munro MG, Critchley HOD, Fraser IS. "The two FIGO systems for normal and
//   abnormal uterine bleeding symptoms and classification of causes of
//   abnormal uterine bleeding in the reproductive years: 2018 revisions."
//   Int J Gynaecol Obstet. 2018;143(3):393-408.
// That paper describes a normal cycle as 24 to 38 days, and cycles whose
// shortest and longest differ by more than 7-9 days (depending on age) as
// irregular. The app uses the strictest end (8 days or more) so it errs on
// the side of "mention it to your doctor". Change the numbers here if your
// doctor gives you different ones.

import { db, save, uid } from './store.js';
import { daysBetween, todayStr } from './dates.js';

export const TYPICAL_MIN_DAYS = 24;
export const TYPICAL_MAX_DAYS = 38;
export const IRREGULAR_SPREAD_DAYS = 8;

/** Period starts, oldest first. */
export function cyclesOldestFirst() {
  return [...db.cycles].sort((a, b) => (a.start < b.start ? -1 : 1));
}

/** Completed cycles with their length: [{ id, start, note, length }]. */
export function completedCycles() {
  const c = cyclesOldestFirst();
  return c.slice(0, -1).map((x, i) => ({ ...x, length: daysBetween(x.start, c[i + 1].start) }));
}

/** The cycle you're in now: { start, day } or null. Day 1 = first day of bleeding. */
export function currentCycle(today = todayStr()) {
  const c = cyclesOldestFirst();
  if (!c.length) return null;
  const last = c[c.length - 1];
  return { ...last, day: daysBetween(last.start, today) + 1 };
}

/** Summary of the last `n` completed cycles, or null with fewer than 2. */
export function regularity(n = 6) {
  const lengths = completedCycles().slice(-n).map((x) => x.length);
  if (lengths.length < 2) return null;
  const min = Math.min(...lengths);
  const max = Math.max(...lengths);
  return {
    count: lengths.length,
    avg: lengths.reduce((a, b) => a + b, 0) / lengths.length,
    min,
    max,
    spread: max - min,
  };
}

export function isOutsideTypical(length) {
  return length < TYPICAL_MIN_DAYS || length > TYPICAL_MAX_DAYS;
}

/** Add a period start. Returns an error message, or null if saved. */
export function addCycle(start, note) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return 'Pick a date.';
  if (start > todayStr()) return 'That date is in the future.';
  if (db.cycles.some((c) => c.start === start)) return 'You already logged a period starting that day.';
  db.cycles.push({ id: uid(), start, note: note.trim() });
  save();
  return null;
}

export function deleteCycle(id) {
  const i = db.cycles.findIndex((c) => c.id === id);
  if (i < 0) return null;
  const [removed] = db.cycles.splice(i, 1);
  save();
  return removed;
}

export function restoreCycle(entry) {
  db.cycles.push(entry);
  save();
}
