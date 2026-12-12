// WEIGHT screen (reached from More, deliberately not from Today).
//
// Log a weigh-in with a date, set a target, and see a line chart:
//   dots        = each weigh-in
//   solid line  = rolling average (see js/weight.js for how it's worked out)
//   dashed line = your target
// The chart is drawn by hand as an SVG picture, so there is no chart library
// to download and it works offline.

import { db, save } from '../store.js';
import { todayStr, fmt, addDays, daysBetween, relative } from '../dates.js';
import { esc, num, toast } from '../ui.js';
import {
  weightsOldestFirst, latestWeight, withAverages, averageChange, averageLabel, averageWindow,
  weighInEvery, weighInDue, nextWeighIn, parseKg, addWeight, deleteWeight, restoreWeight, setTarget,
} from '../weight.js';

// Which stretch of time the chart shows. Kept while the app is open.
let range = '3m';
const RANGES = { '3m': { label: '3 months', days: 91 }, '1y': { label: '1 year', days: 365 }, all: { label: 'All', days: null } };

let view = null;

export function render(el) {
  view = el;
  const today = todayStr();
  const list = weightsOldestFirst();

  el.innerHTML = `
    <a class="back" href="#more">‹ More</a>
    <h1>Weight</h1>
    ${logHTML(today, list)}
    ${list.length ? chartCardHTML(today, list) : ''}
    ${list.length ? historyHTML(list) : ''}
    ${settingsHTML()}
    <p class="muted small">Weight goes up and down from day to day with water, food and your cycle. The average line shows the direction better than any single weigh-in.</p>`;

  el.onsubmit = (e) => {
    e.preventDefault();
    const form = e.target;
    const data = new FormData(form);
    if (form.dataset.form === 'weigh') {
      let kg;
      try {
        kg = parseKg(data.get('kg'));
      } catch (err) {
        toast(err.message);
        return;
      }
      try {
        const { entry, replaced } = addWeight(String(data.get('date')), kg);
        const undo = () => {
          if (replaced) restoreWeight(replaced, entry.id);
          else deleteWeight(entry.id);
          render(view);
        };
        toast(replaced ? `Updated the weigh-in for ${fmt(entry.date)}` : `Saved: ${num(kg)} kg`, { undo });
        render(view);
      } catch (err) {
        toast(err.message);
      }
    } else if (form.dataset.form === 'target') {
      const text = String(data.get('target') || '').trim();
      if (!text) {
        setTarget(null);
        toast('Target cleared');
        render(view);
        return;
      }
      try {
        setTarget(parseKg(text));
        toast('Target saved');
        render(view);
      } catch (err) {
        toast(err.message);
      }
    }
  };

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const a = btn.dataset.action;
    if (a === 'range') {
      range = btn.dataset.range;
      render(view);
    } else if (a === 'every') {
      db.settings.weighInEvery = Number(btn.dataset.days);
      save();
      render(view);
    } else if (a === 'clear-target') {
      setTarget(null);
      toast('Target cleared');
      render(view);
    } else if (a === 'delete') {
      const removed = deleteWeight(btn.dataset.id);
      render(view);
      if (removed) toast('Weigh-in deleted', { undo: () => { restoreWeight(removed); render(view); } });
    }
  };
}

// ---------- logging ----------

function formHTML(today) {
  const last = latestWeight();
  return `
    <form data-form="weigh">
      <div class="weigh-row">
        <label>Date
          <input type="date" name="date" value="${today}" max="${today}" required>
        </label>
        <label>Weight (kg)
          <input name="kg" inputmode="decimal" autocomplete="off" enterkeyhint="done"
            placeholder="${last ? esc(num(last.kg)) : 'e.g. 63.4'}" aria-describedby="kg-hint">
        </label>
      </div>
      <p id="kg-hint" class="muted small">${last ? `Last time: ${esc(num(last.kg))} kg, ${esc(relative(last.date))}` : 'Same time of day each time gives the fairest comparison, e.g. in the morning before breakfast.'}</p>
      <button class="btn primary big" type="submit">Save weigh-in</button>
    </form>`;
}

function logHTML(today, list) {
  if (!list.length) {
    return `<section class="card"><h2>Your first weigh-in</h2>${formHTML(today)}</section>`;
  }
  if (weighInDue(today)) {
    const every = weighInEvery() === 1 ? 'daily' : 'weekly';
    return `<section class="card due"><h2>Time for your ${every} weigh-in</h2>${formHTML(today)}</section>`;
  }
  const next = nextWeighIn();
  return `
    <section class="card">
      <h2>Next weigh-in: ${esc(fmt(next, { weekday: 'short', day: 'numeric', month: 'short' }))}</h2>
      <details class="tap-open">
        <summary>Log a weigh-in now ›</summary>
        ${formHTML(today)}
      </details>
    </section>`;
}

// ---------- numbers and chart ----------

function chartCardHTML(today, list) {
  const points = withAverages(list);
  const last = points[points.length - 1];
  const target = db.settings.targetWeight;
  const change = averageChange();
  const weeks = averageWindow() / 7;
  const changeText = change == null ? ''
    : `<p class="muted small">Average change over the last ${weeks === 1 ? 'week' : `${weeks} weeks`}: <strong>${Math.abs(change) < 0.05 ? 'no change' : `${change > 0 ? '+' : '−'}${num(Math.abs(Math.round(change * 10) / 10))} kg`}</strong></p>`;

  let targetText = 'Not set';
  if (typeof target === 'number') {
    const gap = Math.round((last.avg - target) * 10) / 10;
    targetText = `${num(target)} kg`;
    targetText += `<span class="muted small">${Math.abs(gap) < 0.05 ? 'average at target' : `average ${num(Math.abs(gap))} kg ${gap > 0 ? 'above' : 'below'}`}</span>`;
  }

  return `
    <section class="card">
      <div class="wstats">
        <div><span class="wlabel">Latest</span><strong>${esc(num(last.kg))} kg</strong><span class="muted small">${esc(relative(last.date))}</span></div>
        <div><span class="wlabel">${esc(averageLabel())}</span><strong>${esc(num(Math.round(last.avg * 10) / 10))} kg</strong></div>
        <div><span class="wlabel">Target</span><strong>${targetText}</strong></div>
      </div>
      ${changeText}
      <div class="chips range-chips" role="group" aria-label="Chart time range">
        ${Object.entries(RANGES).map(([id, r]) => `<button type="button" class="chip ${range === id ? 'on' : ''}" data-action="range" data-range="${id}" aria-pressed="${range === id}">${r.label}</button>`).join('')}
      </div>
      ${chartSVG(today, points, target)}
      <div class="legend small muted">
        <span><span class="key-dot"></span>weigh-ins</span>
        <span><span class="key-line"></span>${esc(averageLabel())}</span>
        ${typeof target === 'number' ? '<span><span class="key-dash"></span>target</span>' : ''}
      </div>
    </section>`;
}

/** Round step for the kg labels on the side of the chart. */
function niceStep(span) {
  for (const step of [0.5, 1, 2, 5, 10, 20, 50]) if (span / step <= 4) return step;
  return 100;
}

function chartSVG(today, points, target) {
  const W = 300; // drawn at about this width on a phone, so labels stay readable
  const H = 200;
  const L = 40; // room for the kg labels
  const R = 12;
  const T = 12;
  const B = 26; // room for the date labels

  const days = RANGES[range].days;
  const from = days ? addDays(today, -(days - 1)) : points[0].date;
  const shown = points.filter((p) => p.date >= from);
  if (!shown.length) {
    return `<p class="muted">No weigh-ins in the last ${RANGES[range].label.toLowerCase()}. Pick a longer range above.</p>`;
  }

  // Dates along the bottom: from the first weigh-in shown up to today,
  // and at least a week wide so a single point isn't squashed to the edge.
  let xStart = shown[0].date;
  if (daysBetween(xStart, today) < 6) xStart = addDays(today, -6);
  const xSpan = daysBetween(xStart, today);
  const x = (date) => L + (daysBetween(xStart, date) / xSpan) * (W - L - R);

  // Weights up the side: fit the dots, the average and the target.
  const values = shown.flatMap((p) => [p.kg, p.avg]);
  if (typeof target === 'number') values.push(target);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (hi - lo < 2) {
    const mid = (hi + lo) / 2;
    lo = mid - 1;
    hi = mid + 1;
  }
  const pad = (hi - lo) * 0.08;
  lo -= pad;
  hi += pad;
  const y = (kg) => T + ((hi - kg) / (hi - lo)) * (H - T - B);

  const step = niceStep(hi - lo);
  const ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(Math.round(v * 10) / 10);

  const grid = ticks.map((v) => `
    <line class="w-grid" x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>
    <text class="w-axis" x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${num(v)}</text>`).join('');

  const targetLine = typeof target === 'number' ? `
    <line class="w-target" x1="${L}" x2="${W - R}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}"/>` : '';

  const avgLine = shown.length > 1
    ? `<polyline class="w-avg" points="${shown.map((p) => `${x(p.date).toFixed(1)},${y(p.avg).toFixed(1)}`).join(' ')}"/>`
    : '';

  const dots = shown.map((p) => `<circle class="w-dot" cx="${x(p.date).toFixed(1)}" cy="${y(p.kg).toFixed(1)}" r="4"><title>${esc(fmt(p.date))}: ${esc(num(p.kg))} kg</title></circle>`).join('');

  const dateLabel = (date) => esc(fmt(date, { day: 'numeric', month: 'short' }));
  const last = shown[shown.length - 1];
  const summary = `Weight chart. Latest ${num(last.kg)} kg on ${fmt(last.date)}. ${averageLabel()} ${num(Math.round(last.avg * 10) / 10)} kg.${typeof target === 'number' ? ` Target ${num(target)} kg.` : ''}`;

  return `
    <svg class="wchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(summary)}">
      ${grid}
      ${targetLine}
      ${avgLine}
      ${dots}
      <text class="w-axis" x="${L}" y="${H - 8}" text-anchor="start">${dateLabel(xStart)}</text>
      <text class="w-axis" x="${W - R}" y="${H - 8}" text-anchor="end">${dateLabel(today)}</text>
    </svg>`;
}

// ---------- list of weigh-ins ----------

function historyHTML(list) {
  const newest = [...list].reverse();
  return `
    <details class="card tap-open">
      <summary>All weigh-ins (${list.length}) ›</summary>
      <ul class="cycle-list">
        ${newest.map((w) => `
          <li>
            <span class="cyc-main">
              <strong>${esc(num(w.kg))} kg</strong>
              <span class="small muted">${esc(fmt(w.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</span>
            </span>
            <button type="button" class="icon-btn" data-action="delete" data-id="${esc(w.id)}" aria-label="Delete weigh-in for ${esc(fmt(w.date))}">×</button>
          </li>`).join('')}
      </ul>
    </details>`;
}

// ---------- settings ----------

function settingsHTML() {
  const target = db.settings.targetWeight;
  const every = weighInEvery();
  return `
    <section class="card">
      <h2>Target weight</h2>
      <form data-form="target" class="add-habit">
        <input name="target" inputmode="decimal" autocomplete="off" aria-label="Target weight in kg"
          value="${typeof target === 'number' ? esc(num(target)) : ''}" placeholder="kg">
        <button class="btn" type="submit">Save</button>
      </form>
      ${typeof target === 'number' ? '<button type="button" class="btn ghost small" data-action="clear-target">Clear target</button>' : ''}

      <h2>How often to weigh in</h2>
      <div class="chips" role="group" aria-label="How often to weigh in">
        <button type="button" class="chip ${every === 7 ? 'on' : ''}" data-action="every" data-days="7" aria-pressed="${every === 7}">Weekly</button>
        <button type="button" class="chip ${every === 1 ? 'on' : ''}" data-action="every" data-days="1" aria-pressed="${every === 1}">Daily</button>
      </div>
      <p class="muted small">Sets when the next weigh-in is due and how long the average covers: 4 weeks when weekly, 7 days when daily.</p>
    </section>`;
}
