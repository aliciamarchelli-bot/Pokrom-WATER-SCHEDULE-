// Storage: everything you log lives in ONE object, saved in your browser's
// localStorage under the key "glow.data". Nothing is sent anywhere.
//
// Why localStorage: it is built into every browser, needs no setup, and is
// simple to read and back up. Its limit (about 5 MB) holds many years of
// workout logs for one person: each logged set is roughly 120 bytes.
//
// Every screen reads and changes `db` directly, then calls save().

export const APP_VERSION = '1.1.0';
const KEY = 'glow.data';
const SAFETY_KEY = 'glow.data.beforeRestore';

/** The shape of a brand-new, empty data object. */
function defaults() {
  return {
    schemaVersion: 1,
    // Every set you log: { id, date, exerciseId, name, day, kg, reps, secs, at }
    //   kg   = weight lifted (0 = bodyweight), reps = repetitions,
    //   secs = duration for timed exercises and cardio, at = time logged.
    sets: [],
    // Exercises you add yourself in the app: { id, name, track, days, ... }
    customExercises: [],
    // Your daily habits (edit them in the app: Today › Edit habits).
    habits: [
      { id: 'ginger', name: 'Ginger shot' },
      { id: 'creatine', name: 'Creatine' },
      { id: 'folic', name: 'Folic acid' },
      { id: 'acupressure', name: 'Acupressure: abdomen and neck' },
      { id: 'wall-press', name: 'Wall head press, 5 min' },
    ],
    // Which habits were done each day: { "2026-12-12": ["ginger", "creatine"] }
    habitLog: {},
    // Hours slept the night before each date: { "2026-12-12": 7.5 }
    sleep: {},
    // Pilates challenge days done, with the date (null = ticked from the
    // list, date unknown): { "1": null, "4": "2026-12-12" }
    pilates: { done: {} },
    // Period start dates: [{ id, start: "2026-12-01", note }]
    cycles: [],
    // Weigh-ins, one per date: [{ id, date: "2026-12-12", kg: 63.4 }]
    weights: [],
    settings: {
      weeklyTarget: 4,     // workouts per week you're aiming for
      lastExportAt: null,  // when you last saved a backup
      targetWeight: null,  // kg, or null when not set
      weighInEvery: 7,     // days between weigh-ins: 7 = weekly, 1 = daily
    },
  };
}

/**
 * Combine saved data with the defaults, so a newer version of the app that
 * adds a field still works with data saved by an older version.
 */
function withDefaults(saved) {
  const base = defaults();
  const out = { ...base, ...saved };
  for (const key of Object.keys(base)) {
    const b = base[key];
    if (b && typeof b === 'object' && !Array.isArray(b)) {
      out[key] = { ...b, ...(saved[key] || {}) };
    }
  }
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? withDefaults(JSON.parse(raw)) : defaults();
  } catch (err) {
    console.error('Could not read saved data', err);
    return defaults();
  }
}

/** All your data. Screens read and change this, then call save(). */
export const db = load();

let saveFailed = false;

/** Write db to localStorage. Returns false if the browser refused. */
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
    saveFailed = false;
    requestPersistence();
    return true;
  } catch (err) {
    console.error('Could not save', err);
    if (!saveFailed) {
      alert('Glow could not save. Your browser storage may be full or blocked (private browsing?). Save a backup file from the More tab now.');
    }
    saveFailed = true;
    return false;
  }
}

/** Short unique id for a new record. */
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------- Backup files ----------

/** The text of a backup file: all of db plus when it was made. */
export function backupText() {
  return JSON.stringify(
    { app: 'glow', appVersion: APP_VERSION, exportedAt: new Date().toISOString(), data: db },
    null,
    2,
  );
}

export function backupFileName() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `glow-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

export function markExported() {
  db.settings.lastExportAt = new Date().toISOString();
  save();
}

/** Read a backup file's text. Throws a readable error if it isn't one. */
export function parseBackup(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error('That file is not a Glow backup (it is not valid JSON).');
  }
  const data = obj && obj.data ? obj.data : obj;
  if (!data || !Array.isArray(data.sets)) {
    throw new Error('That file is not a Glow backup (no workout data found).');
  }
  return { data, exportedAt: obj.exportedAt || null };
}

/**
 * Replace everything with data from a backup. The current data is first
 * copied to a safety slot, so a restore by mistake can be undone.
 */
export function replaceAll(newData) {
  try {
    localStorage.setItem(SAFETY_KEY, JSON.stringify(db));
  } catch {
    /* no room for a safety copy; carry on */
  }
  const merged = withDefaults(newData);
  for (const key of Object.keys(db)) delete db[key];
  Object.assign(db, merged);
  return save();
}

export function hasSafetyCopy() {
  return localStorage.getItem(SAFETY_KEY) !== null;
}

export function undoRestore() {
  const raw = localStorage.getItem(SAFETY_KEY);
  if (!raw) return false;
  const merged = withDefaults(JSON.parse(raw));
  for (const key of Object.keys(db)) delete db[key];
  Object.assign(db, merged);
  localStorage.removeItem(SAFETY_KEY);
  return save();
}

// ---------- Asking the browser not to clear our data ----------

let persistAsked = false;

/**
 * Ask the browser to treat this site's storage as "persistent", so it isn't
 * cleared automatically when the phone runs low on space. The browser decides;
 * installing the app to your home screen makes a yes more likely.
 */
export async function requestPersistence() {
  if (persistAsked || !navigator.storage || !navigator.storage.persist) return;
  persistAsked = true;
  try {
    await navigator.storage.persist();
  } catch {
    /* not supported: ignore */
  }
}

/** true / false, or null if the browser can't tell us. */
export async function isPersisted() {
  if (!navigator.storage || !navigator.storage.persisted) return null;
  try {
    return await navigator.storage.persisted();
  } catch {
    return null;
  }
}
