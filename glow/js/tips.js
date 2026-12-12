// The daily tip shown at the top of the Today screen.
//
// Tips live in data/daily-tips.json so you can edit them without touching
// code. Each day shows one: the day of the year (1 to 366) modulo the number
// of active tips. So everyone sees the same tip on the same date, and the
// tips go round in the order they are listed in the file.
//
// When you close the card, today's date is saved under its own key,
// "glow.tipLastSeen", so the tip stays hidden for the rest of the day and a
// new one appears tomorrow. It is kept apart from your logged data on purpose:
// it isn't worth backing up, and restoring a backup shouldn't bring a closed
// tip back.

import { dayOfYear, parse, todayStr } from './dates.js';

const SEEN_KEY = 'glow.tipLastSeen';

let file = null;

export async function loadTips() {
  const res = await fetch('data/daily-tips.json');
  if (!res.ok) throw new Error(`daily-tips.json: HTTP ${res.status}`);
  file = await res.json();
}

/** Tips not switched off with "active": false. */
export function activeTips() {
  if (!file || !Array.isArray(file.tips)) return [];
  return file.tips.filter((t) => t && t.text && t.active !== false);
}

/** The tip for a date ("YYYY-MM-DD"), or null if there are no tips. */
export function tipFor(date = todayStr()) {
  const tips = activeTips();
  if (!tips.length) return null;
  return tips[dayOfYear(parse(date)) % tips.length];
}

/** The readable name of a tip's category, e.g. "Sleep". */
export function categoryName(id) {
  const c = file && Array.isArray(file.categories) ? file.categories.find((x) => x.id === id) : null;
  return c ? c.name : 'Tip';
}

/** True if you closed the tip card today. */
export function tipClosedToday(today = todayStr()) {
  try {
    return localStorage.getItem(SEEN_KEY) === today;
  } catch {
    return false;
  }
}

export function closeTip(today = todayStr()) {
  try {
    localStorage.setItem(SEEN_KEY, today);
  } catch {
    /* storage blocked: the card simply comes back next time */
  }
}

/** Bring today's tip back (used by Undo and by the More screen). */
export function reopenTip() {
  try {
    localStorage.removeItem(SEEN_KEY);
  } catch {
    /* ignore */
  }
}
