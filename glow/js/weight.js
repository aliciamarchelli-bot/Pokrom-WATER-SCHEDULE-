// Body weight: weigh-ins, the rolling average and the weigh-in schedule.
//
// Weigh-ins are stored in db.weights as { id, date, kg }, one per date.
// Logging a second weight for the same date replaces the first.
//
// Why a rolling average: your weight moves up and down from day to day with
// water, food and where you are in your cycle. The average of all weigh-ins
// in a window of days shows the direction much better than any single number.
// The window depends on how often you weigh in:
//   weekly -> 4 weeks (about 4 weigh-ins)
//   daily  -> 7 days
// The window covers the weigh-in's own date and the days before it.

import { db, save, uid } from './store.js';
import { addDays, daysBetween, todayStr } from './dates.js';

export const MIN_KG = 20;
export const MAX_KG = 300;

/** How many days between weigh-ins: 7 (weekly, the default) or 1 (daily). */
export function weighInEvery() {
  return db.settings.weighInEvery === 1 ? 1 : 7;
}

/** Days covered by the rolling average, matching the weigh-in schedule. */
export function averageWindow() {
  return weighInEvery() === 1 ? 7 : 28;
}

export function averageLabel() {
  return weighInEvery() === 1 ? '7-day average' : '4-week average';
}

/** Weigh-ins, oldest first. */
export function weightsOldestFirst() {
  return [...(db.weights || [])].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function latestWeight() {
  const list = weightsOldestFirst();
  return list.length ? list[list.length - 1] : null;
}

/**
 * Each weigh-in with the rolling average up to that date:
 * [{ date, kg, avg }], oldest first.
 */
export function withAverages(list = weightsOldestFirst(), windowDays = averageWindow()) {
  return list.map((w) => {
    const from = addDays(w.date, -(windowDays - 1));
    const inWindow = list.filter((x) => x.date >= from && x.date <= w.date);
    const avg = inWindow.reduce((sum, x) => sum + x.kg, 0) / inWindow.length;
    return { date: w.date, kg: w.kg, avg };
  });
}

/**
 * How much the average moved over the last window (e.g. 4 weeks), or null if
 * there is no weigh-in from that long ago to compare with.
 */
export function averageChange(windowDays = averageWindow()) {
  const points = withAverages(weightsOldestFirst(), windowDays);
  if (points.length < 2) return null;
  const last = points[points.length - 1];
  const cutoff = addDays(last.date, -windowDays);
  const before = points.filter((p) => p.date <= cutoff);
  if (!before.length) return null;
  return last.avg - before[before.length - 1].avg;
}

/** Days since the last weigh-in, or null if there has never been one. */
export function daysSinceWeighIn(today = todayStr()) {
  const last = latestWeight();
  return last ? daysBetween(last.date, today) : null;
}

/** True when it's time to weigh in again (or you never have). */
export function weighInDue(today = todayStr()) {
  const n = daysSinceWeighIn(today);
  return n === null || n >= weighInEvery();
}

/** The date the next weigh-in is due, or null if never weighed. */
export function nextWeighIn() {
  const last = latestWeight();
  return last ? addDays(last.date, weighInEvery()) : null;
}

/**
 * Read a weight typed in a form: accepts "63.4" or "63,4".
 * Returns the number, or throws a readable error.
 */
export function parseKg(text) {
  const kg = Number(String(text).trim().replace(',', '.'));
  if (!Number.isFinite(kg) || String(text).trim() === '') throw new Error('Type your weight in kg, e.g. 63.4');
  if (kg < MIN_KG || kg > MAX_KG) throw new Error(`That doesn't look right: enter a weight between ${MIN_KG} and ${MAX_KG} kg.`);
  return Math.round(kg * 10) / 10;
}

/**
 * Save a weigh-in. Returns { entry, replaced } where `replaced` is the
 * weigh-in it overwrote on the same date (for Undo), or null.
 */
export function addWeight(date, kg, today = todayStr()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('Pick a date.');
  if (date > today) throw new Error('That date is in the future.');
  const replaced = (db.weights || []).find((w) => w.date === date) || null;
  db.weights = (db.weights || []).filter((w) => w.date !== date);
  const entry = { id: uid(), date, kg };
  db.weights.push(entry);
  save();
  return { entry, replaced };
}

export function deleteWeight(id) {
  const entry = (db.weights || []).find((w) => w.id === id) || null;
  db.weights = (db.weights || []).filter((w) => w.id !== id);
  save();
  return entry;
}

/** Put back a deleted or replaced weigh-in (used by Undo). */
export function restoreWeight(entry, removeId = null) {
  db.weights = (db.weights || []).filter((w) => w.id !== removeId && w.date !== entry.date);
  db.weights.push(entry);
  save();
}

/** Save or clear the target weight (null clears it). */
export function setTarget(kg) {
  db.settings.targetWeight = kg;
  save();
}
