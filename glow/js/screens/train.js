// TRAIN screen.
//   #train            -> pick a day, see each exercise with last time's numbers
//   #train/<exercise> -> log sets for one exercise
//
// Built for one hand in a gym: the weight/reps steppers and the big
// "Log set" button sit in a panel at the bottom of the screen, within thumb
// reach. Values are pre-filled from last time so most sets are one tap.

import { db, save, uid } from '../store.js';
import { days, day, exercise, forDay } from '../library.js';
import { todayStr, fmt, relative } from '../dates.js';
import { esc, num, toast, setLine, setsSummary, targetText, range } from '../ui.js';
import { moveHTML, startMoves } from '../moves.js';
import {
  setsFor, setsOn, sessions, previousSession, bestBefore, bestSet, score, suggestedDay,
} from '../stats.js';

let selectedDay = null; // which training day is showing
let logDate = null;     // the date sets are logged against (normally today)
const howtoOpen = new Map(); // exercise id -> whether you left "How to do it" open
const draft = {};       // the numbers currently in the steppers, per date + exercise

let view = null;
let viewParams = [];

/** Used by the Today screen's "Start" button. */
export function pickDay(id) {
  selectedDay = id;
}

export function render(el, params = []) {
  view = el;
  viewParams = params;
  const today = todayStr();
  if (!logDate || logDate > today) logDate = today;
  if (!selectedDay || !day(selectedDay)) selectedDay = suggestedDay() || (days()[0] && days()[0].id);
  if (params[0]) renderLogger(el, params[0]);
  else renderDayList(el);
}

function rerender() {
  render(view, viewParams);
}

// ---------- shared pieces ----------

function dateBar({ compact = false } = {}) {
  const today = todayStr();
  const isToday = logDate === today;
  if (compact && isToday) return '';
  return `
    <div class="date-bar ${isToday ? '' : 'not-today'}">
      <label>Logging for
        <input type="date" value="${logDate}" max="${today}" data-field="log-date">
      </label>
      ${isToday ? '' : '<button type="button" class="btn small" data-action="to-today">Back to today</button>'}
    </div>`;
}

function howToHTML(ex) {
  const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
  const parts = [moveHTML(ex.id)]; // the animation, if there is one for this exercise
  if (ex.equipment.length) parts.push(`<h3>Equipment</h3>${list(ex.equipment)}`);
  if (ex.setup.length) parts.push(`<h3>Setup</h3>${list(ex.setup)}`);
  if (ex.keyPositions.length) parts.push(`<h3>Key positions</h3>${list(ex.keyPositions)}`);
  if (ex.fromVideo) {
    parts.push(`<h3>From your video</h3>${list(ex.fromVideo.notes || [])}
      <a class="go" href="${esc(ex.fromVideo.url)}" target="_blank" rel="noopener">▶ Open the video${ex.fromVideo.by ? ` <span class="muted small">(${esc(ex.fromVideo.by)})</span>` : ''}</a>`);
  }
  if (ex.groups.length) parts.push(`<p class="muted small">Works: ${esc(ex.groups.join(', '))}</p>`);
  if (ex.source === 'video') parts.push('<p class="muted small">Setup and positions written from your video.</p>');
  if (ex.source === 'starter' && ex.fromVideo) parts.push('<p class="muted small">Setup and positions are standard coaching cues; the notes above come from your video.</p>');
  else if (ex.source === 'starter') parts.push('<p class="muted small">Standard exercise, not taken from your videos.</p>');
  if (ex.custom) parts.push('<p class="muted small">You added this one in the app.</p>');
  return parts.join('').trim() || '<p class="muted">No notes for this exercise.</p>';
}
export { howToHTML };

// ---------- day list ----------

function renderDayList(el) {
  const sugg = suggestedDay();
  const d = day(selectedDay);
  const exs = forDay(selectedDay);

  el.innerHTML = `
    <h1>Train</h1>
    ${dateBar()}
    <div class="chips" role="group" aria-label="Training day">
      ${days().map((x) => `
        <button type="button" class="chip ${x.id === selectedDay ? 'on' : ''}" data-action="pick-day" data-day="${esc(x.id)}" aria-pressed="${x.id === selectedDay}">
          ${esc(x.short || x.name)}${x.id === sugg ? '<span class="next-dot" aria-label="suggested next"></span>' : ''}
        </button>`).join('')}
    </div>
    <div class="day-head">
      <h2 class="day-title">${esc(d ? d.name : '')}${selectedDay === sugg ? ' <span class="pill">Suggested next</span>' : ''}</h2>
      <p class="muted small">${esc(d ? d.focus : '')}</p>
    </div>
    <ul class="ex-list">
      ${exs.map(rowHTML).join('') || '<li class="muted">No exercises for this day yet.</li>'}
    </ul>
    <details class="card add-ex">
      <summary>+ Add an exercise to ${esc(d ? d.short || d.name : 'this day')}</summary>
      <form data-form="add-exercise">
        <label>Name <input name="name" required maxlength="60" autocomplete="off" placeholder="e.g. Glute ham raise"></label>
        <label>What you record
          <select name="track">
            <option value="weight-reps">Weight and reps</option>
            <option value="reps">Reps only (bodyweight)</option>
            <option value="seconds">Hold time (seconds)</option>
            <option value="minutes">Cardio (minutes)</option>
          </select>
        </label>
        <button class="btn primary" type="submit">Add exercise</button>
        <p class="muted small">It's saved on this phone and included in backups. To add it permanently with setup notes, add it to data/exercises.json.</p>
      </form>
    </details>`;

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'pick-day') {
      selectedDay = btn.dataset.day;
      rerender();
    } else if (btn.dataset.action === 'to-today') {
      logDate = todayStr();
      rerender();
    }
  };
  el.onchange = onDateChange;
  el.onsubmit = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const name = String(form.get('name') || '').trim();
    if (!name) return;
    db.customExercises.push({ id: `custom-${uid()}`, name, track: String(form.get('track')), days: [selectedDay] });
    save();
    toast(`Added ${name}`);
    rerender();
  };
}

function rowHTML(ex) {
  const prev = previousSession(ex.id, logDate);
  const done = setsOn(ex.id, logDate).length;
  return `
    <li>
      <a class="ex-row" href="#train/${encodeURIComponent(ex.id)}">
        <span class="ex-main">
          <span class="ex-name">${esc(ex.name)}</span>
          <span class="ex-last small">${prev
            ? `Last ${esc(fmt(prev.date, { day: 'numeric', month: 'short' }))}: <strong>${esc(setsSummary(prev.sets, ex))}</strong>`
            : '<span class="muted">Not logged yet</span>'}</span>
        </span>
        <span class="ex-side">
          ${done ? `<span class="badge good">✓ ${done}</span>` : `<span class="muted small">${esc(targetText(ex))}</span>`}
        </span>
      </a>
    </li>`;
}

function onDateChange(e) {
  const input = e.target.closest('[data-field="log-date"]');
  if (!input) return;
  const v = input.value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v <= todayStr()) {
    logDate = v;
    rerender();
  }
}

// ---------- logger ----------

/** If last time you hit the top of the range on every set, it's time to go up. */
function readyToGoUp(ex, prev) {
  if (!prev || ex.track !== 'weight-reps') return null;
  const topKg = Math.max(...prev.sets.map((s) => s.kg || 0));
  const topSets = prev.sets.filter((s) => (s.kg || 0) === topKg);
  const { high } = range(ex.reps);
  if (topSets.length >= ex.sets && topSets.every((s) => s.reps >= high)) {
    return { topKg, nextKg: topKg + (ex.weightStep || 2.5), high };
  }
  return null;
}

function hint(ex, prev) {
  if (!prev) {
    return ex.track === 'weight-reps'
      ? 'First time: pick a weight where you finish each set feeling you could do about 2 more reps with good form.'
      : 'First time: just note where you start.';
  }
  const up = readyToGoUp(ex, prev);
  if (up) {
    return up.topKg > 0
      ? `You hit ${up.high} reps on every set last time. Go up to ${num(up.nextKg)} kg today.`
      : `You hit ${up.high} reps on every set last time. Try holding a weight today.`;
  }
  switch (ex.track) {
    case 'weight-reps': return 'To beat it: same weight, one more rep on at least one set.';
    case 'reps': return 'To beat it: one more rep on at least one set.';
    case 'seconds': return 'To beat it: hold a few seconds longer on one set.';
    case 'minutes': return 'To beat it: a few more minutes, or one level higher.';
    default: return '';
  }
}

function draftFor(ex, prev, todays) {
  const key = `${logDate}:${ex.id}`;
  if (draft[key]) return draft[key];
  const { low } = range(ex.reps);
  const src = todays[todays.length - 1] || (prev && prev.sets[0]) || null;
  const d = {
    kg: src && src.kg != null ? src.kg : 0,
    reps: src && src.reps != null ? src.reps : low,
    secs: src && src.secs != null ? src.secs : low,
    mins: src && src.secs != null ? Math.round(src.secs / 60) : low,
  };
  const up = !todays.length && readyToGoUp(ex, prev);
  if (up && up.topKg > 0) {
    d.kg = up.nextKg;
    d.reps = low;
  }
  draft[key] = d;
  return d;
}

function stepper(field, label, value, delta, aria) {
  return `
    <div class="stepper stepper-${field}">
      <span class="stepper-label">${label}</span>
      <div class="stepper-row">
        <button type="button" data-action="step" data-field="${field}" data-delta="${-delta}" aria-label="Less ${aria}">−</button>
        <input type="number" inputmode="decimal" step="any" min="0" data-field="${field}" value="${num(value)}" aria-label="${aria}">
        <button type="button" data-action="step" data-field="${field}" data-delta="${delta}" aria-label="More ${aria}">+</button>
      </div>
    </div>`;
}

function steppersFor(ex, d) {
  switch (ex.track) {
    case 'weight-reps':
      return stepper('kg', 'kg', d.kg, ex.weightStep || 2.5, 'weight in kilograms') + stepper('reps', 'reps', d.reps, 1, 'reps');
    case 'reps':
      return stepper('reps', 'reps', d.reps, 1, 'reps');
    case 'seconds':
      return stepper('secs', 'seconds', d.secs, 5, 'seconds');
    case 'minutes':
      return stepper('mins', 'minutes', d.mins, 1, 'minutes');
    default:
      return '';
  }
}

function nextInDay(ex) {
  const list = forDay(selectedDay);
  const i = list.findIndex((x) => x.id === ex.id);
  return i >= 0 && i < list.length - 1 ? list[i + 1] : null;
}

function renderLogger(el, exId) {
  const ex = exercise(exId);
  if (!ex) {
    el.innerHTML = '<p>That exercise isn\'t in the library any more.</p><p><a href="#train">Back to Train</a></p>';
    return;
  }
  if (!ex.days.includes(selectedDay) && ex.days[0]) selectedDay = ex.days[0];

  const prev = previousSession(ex.id, logDate);
  const best = bestBefore(ex, logDate);
  const todays = setsOn(ex.id, logDate);
  const d = draftFor(ex, prev, todays);
  const next = nextInDay(ex);
  const prevBest = prev ? score(bestSet(prev.sets, ex), ex) : null;
  const history = sessions(ex.id).filter((s) => s.date < logDate).slice(0, 10);
  const dayName = day(selectedDay) ? day(selectedDay).name : 'Train';
  // Open "How to do it" the first time you meet an exercise; after that it
  // stays the way you left it.
  const openHowTo = howtoOpen.has(ex.id) ? howtoOpen.get(ex.id) : !prev && !todays.length;

  el.innerHTML = `
    <a class="back" href="#train">‹ ${esc(dayName)}</a>
    <h1>${esc(ex.name)}</h1>
    ${dateBar({ compact: true })}
    <p class="muted">Target ${esc(targetText(ex))}</p>

    <section class="card beat" aria-label="Numbers to beat">
      <h2>To beat${prev ? ` <span class="beat-date">· ${esc(fmt(prev.date))} (${esc(relative(prev.date))})</span>` : ''}</h2>
      <p class="beat-line">${prev ? esc(setsSummary(prev.sets, ex)) : 'Nothing logged yet'}</p>
      ${best ? `<p class="small">Best ever: <strong>${esc(setLine(best, ex))}</strong></p>` : ''}
      <p class="hint">${esc(hint(ex, prev))}</p>
    </section>

    <h2>${logDate === todayStr() ? 'Today' : esc(fmt(logDate))}</h2>
    <ol class="set-list">
      ${todays.map((s, i) => `
        <li>
          <span class="set-n">${i + 1}</span>
          <span class="set-v">${esc(setLine(s, ex))}${prevBest != null && score(s, ex) > prevBest ? ' <span class="up" title="Beat last time">↑</span>' : ''}</span>
          <button type="button" class="icon-btn" data-action="delete-set" data-id="${esc(s.id)}" aria-label="Delete set ${i + 1}">×</button>
        </li>`).join('') || '<li class="empty muted">No sets yet. Use the panel below.</li>'}
    </ol>

    <details class="howto card"${openHowTo ? ' open' : ''}>
      <summary>How to do it</summary>
      ${howToHTML(ex)}
    </details>
    ${history.length ? `
      <details class="card">
        <summary>History (${history.length} earlier session${history.length === 1 ? '' : 's'})</summary>
        <ul class="history">
          ${history.map((h) => `<li><span class="muted">${esc(fmt(h.date, { day: 'numeric', month: 'short', year: '2-digit' }))}</span> ${esc(setsSummary(h.sets, ex))}</li>`).join('')}
        </ul>
      </details>` : ''}

    <div class="log-panel">
      <div class="log-inner">
        <div class="steppers">${steppersFor(ex, d)}</div>
        <div class="log-actions">
          <button type="button" class="btn primary big" data-action="log">Log set ${todays.length + 1}</button>
          ${next ? `<a class="btn next" href="#train/${encodeURIComponent(next.id)}" aria-label="Next exercise: ${esc(next.name)}">Next ›</a>` : '<a class="btn next" href="#train">Done</a>'}
        </div>
      </div>
    </div>`;

  document.body.classList.add('has-panel');
  const howto = el.querySelector('details.howto');
  howto.addEventListener('toggle', () => howtoOpen.set(ex.id, howto.open));
  startMoves(el);

  el.oninput = (e) => {
    const input = e.target.closest('input[data-field]');
    if (!input || input.dataset.field === 'log-date') return;
    const v = parseFloat(input.value);
    d[input.dataset.field] = Number.isFinite(v) && v >= 0 ? v : 0;
  };
  el.onchange = onDateChange;

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'step') {
      const field = btn.dataset.field;
      const value = Math.max(0, Math.round(((d[field] || 0) + parseFloat(btn.dataset.delta)) * 100) / 100);
      d[field] = value;
      el.querySelector(`input[data-field="${field}"]`).value = num(value);
    } else if (action === 'log') {
      logSet(ex, d, prev, best, todays);
    } else if (action === 'delete-set') {
      deleteSet(btn.dataset.id);
    } else if (action === 'to-today') {
      logDate = todayStr();
      rerender();
    }
  };
}

function logSet(ex, d, prev, best, todays) {
  const set = {
    id: uid(),
    date: logDate,
    exerciseId: ex.id,
    name: ex.name,
    day: ex.days.includes(selectedDay) ? selectedDay : ex.days[0] || null,
    kg: null,
    reps: null,
    secs: null,
    at: Date.now(),
  };
  if (ex.track === 'weight-reps') {
    set.kg = d.kg || 0;
    set.reps = Math.round(d.reps || 0);
    if (set.reps < 1) return toast('Add at least 1 rep first.');
  } else if (ex.track === 'reps') {
    set.reps = Math.round(d.reps || 0);
    if (set.reps < 1) return toast('Add at least 1 rep first.');
  } else if (ex.track === 'seconds') {
    set.secs = Math.round(d.secs || 0);
    if (set.secs < 1) return toast('Add the seconds first.');
  } else if (ex.track === 'minutes') {
    set.secs = Math.round((d.mins || 0) * 60);
    if (set.secs < 60) return toast('Add the minutes first.');
  }

  // Compare before saving, so the message is about this set.
  const s = score(set, ex);
  const bestSoFar = Math.max(
    best ? score(best, ex) : -1,
    ...todays.map((t) => score(t, ex)),
  );
  const prevBest = prev ? score(bestSet(prev.sets, ex), ex) : null;
  // Heaviest weight used before this set (earlier days and earlier today).
  const heaviest = Math.max(
    0,
    ...setsFor(ex.id).filter((t) => t.date < logDate).map((t) => t.kg || 0),
    ...todays.map((t) => t.kg || 0),
  );
  const n = todays.length + 1;

  db.sets.push(set);
  save();

  if (best && s > bestSoFar) toast(`Set ${n}: new personal best!`);
  else if (ex.track === 'weight-reps' && best && set.kg > heaviest) toast(`Set ${n}: heaviest weight yet ↑`);
  else if (prevBest != null && s > prevBest) toast(`Set ${n}: beat last time ↑`);
  else toast(`Set ${n} logged`);
  rerender();
  // Bring the set you just logged into view above the bottom panel.
  const last = view.querySelector('.set-list li:last-child');
  if (last) last.scrollIntoView({ block: 'nearest' });
}

function deleteSet(id) {
  const i = db.sets.findIndex((s) => s.id === id);
  if (i < 0) return;
  const [removed] = db.sets.splice(i, 1);
  save();
  rerender();
  toast('Set deleted', {
    undo: () => {
      db.sets.push(removed);
      save();
      rerender();
    },
  });
}
