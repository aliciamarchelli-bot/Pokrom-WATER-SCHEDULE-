// The exercise library: loads data/exercises.json once when the app starts,
// and adds any exercises you created yourself in the app.

import { db } from './store.js';

let lib = { days: [], groups: [], exercises: [], videoSources: [] };

export async function loadLibrary() {
  const res = await fetch('data/exercises.json');
  if (!res.ok) throw new Error(`exercises.json: HTTP ${res.status}`);
  lib = await res.json();
}

/** Training days, in the order they appear in exercises.json. */
export function days() {
  return lib.days;
}

/** Days that take part in the "suggested next day" rotation. */
export function rotationDays() {
  return lib.days.filter((d) => d.inRotation !== false);
}

export function day(id) {
  return lib.days.find((d) => d.id === id) || null;
}

/** Muscle groups used for the weekly "nothing neglected" check. */
export function groups() {
  return lib.groups || [];
}

export function videoSources() {
  return lib.videoSources || [];
}

/** Fill in fields a custom exercise may not have. */
function normalise(ex) {
  return {
    days: [],
    groups: [],
    equipment: [],
    setup: [],
    keyPositions: [],
    sets: 3,
    reps: ex.track === 'minutes' ? '20-30' : ex.track === 'seconds' ? '20-40' : '8-12',
    weightStep: 2.5,
    ...ex,
  };
}

/** Library exercises followed by your own. */
export function allExercises() {
  return [
    ...lib.exercises.map(normalise),
    ...db.customExercises.map((c) => normalise({ ...c, custom: true, source: 'custom' })),
  ];
}

export function exercise(id) {
  return allExercises().find((e) => e.id === id) || null;
}

/** Exercises for one day, in file order (your own ones last). */
export function forDay(dayId) {
  return allExercises().filter((e) => e.days.includes(dayId));
}
