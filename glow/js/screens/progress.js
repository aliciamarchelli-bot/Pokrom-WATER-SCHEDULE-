// PROGRESS screen: are you consistent, and are you getting stronger?
//
// Consistency is counted in WEEKS against your weekly target, not as a daily
// streak: one missed day can't wipe out months of work, which is a common
// reason people give up on trackers.
//
// Strength is your best estimated max (see e1rm in stats.js) in the last
// 4 weeks compared with your first session for each exercise.

import { db } from '../store.js';
import { exercise, groups } from '../library.js';
import { todayStr, fmt, daysBetween, addDays } from '../dates.js';
import { esc, num, sparkline, setLine } from '../ui.js';
import {
  weekCounts, weekStreak, groupsTrained, sessions, bestSet, score, e1rm,
} from '../stats.js';
import { streak, doneInLast, sleepAverage } from '../habits.js';

export function render(el) {
  el.innerHTML = `
    <h1>Progress</h1>
    ${consistencyHTML()}
    ${groupsHTML()}
    ${strengthHTML()}
    ${habitsHTML()}
    ${sleepHTML()}`;
}

// ---------- consistency ----------

function consistencyHTML() {
  const target = db.settings.weeklyTarget;
  const weeks = weekCounts(12);
  const thisWeek = weeks[weeks.length - 1];
  const done = weeks.slice(0, -1);
  const hitWeeks = done.filter((w) => w.count >= target).length;
  const streak = weekStreak(target);
  const max = Math.max(target, ...weeks.map((w) => w.count), 1);

  return `
    <section class="card">
      <h2>Consistency</h2>
      <p class="stat"><strong>${thisWeek.count}</strong> of ${target} workouts this week</p>
      <p class="muted small">
        ${streak ? `On target ${streak} week${streak === 1 ? '' : 's'} in a row · ` : ''}${hitWeeks} of the last ${done.length} weeks on target
      </p>
      <div class="weeks" role="img" aria-label="Workouts per week for the last 12 weeks">
        <span class="target-line" style="bottom:${(target / max) * 100}%"></span>
        ${weeks.map((w, i) => `
          <div class="wk ${w.count >= target ? 'hit' : ''} ${i === weeks.length - 1 ? 'now' : ''}" title="Week of ${esc(fmt(w.start, { day: 'numeric', month: 'short' }))}: ${w.count}">
            <span class="wk-bar" style="height:${(w.count / max) * 100}%"></span>
          </div>`).join('')}
      </div>
      <div class="weeks-labels muted small"><span>${esc(fmt(weeks[0].start, { day: 'numeric', month: 'short' }))}</span><span>dashed line = target</span><span>this week</span></div>
    </section>`;
}

// ---------- muscle groups ----------

function groupsHTML() {
  const list = groups();
  if (!list.length) return '';
  const monday = weekCounts(1)[0].start;
  const hit = groupsTrained(monday);
  return `
    <section class="card">
      <h2>Muscle groups this week</h2>
      <div class="groups">
        ${list.map((g) => `<span class="grp ${hit.has(g) ? 'hit' : ''}">${hit.has(g) ? '✓ ' : ''}${esc(g)}</span>`).join('')}
      </div>
      <p class="muted small">So nothing gets neglected: aim to tick every group by Sunday.</p>
    </section>`;
}

// ---------- strength ----------

/** For exercises no longer in the library, rebuild enough to display them. */
function exerciseOrFallback(id) {
  const ex = exercise(id);
  if (ex) return ex;
  const sample = db.sets.find((s) => s.exerciseId === id);
  let track = 'reps';
  if (sample && sample.secs != null) track = 'seconds';
  else if (sample && sample.kg != null) track = 'weight-reps';
  return { id, name: sample ? sample.name : id, track, groups: [] };
}

/** The number shown for a set's strength, with its unit. */
function strengthOf(set, ex) {
  if (ex.track === 'weight-reps' && set.kg > 0) return { v: e1rm(set.kg, set.reps), unit: 'kg' };
  if (ex.track === 'weight-reps' || ex.track === 'reps') return { v: set.reps, unit: 'reps' };
  return { v: set.secs, unit: 's' };
}

function strengthHTML() {
  const today = todayStr();
  const ids = [...new Set(db.sets.map((s) => s.exerciseId))];
  const rows = [];

  for (const id of ids) {
    const ex = exerciseOrFallback(id);
    if (ex.track === 'minutes') continue;
    const ss = sessions(id); // newest first
    if (!ss.length) continue;
    const bests = ss.map((x) => bestSet(x.sets, ex));
    const series = bests.map((b) => score(b, ex)).reverse(); // oldest -> newest
    const recent = ss
      .map((x, i) => ({ date: x.date, best: bests[i] }))
      .filter((x) => daysBetween(x.date, today) <= 28);
    const recentBest = recent.length ? bestSet(recent.map((r) => r.best), ex) : null;
    const first = bests[bests.length - 1];

    let change = '';
    if (ss.length > 1 && recentBest) {
      const a = strengthOf(first, ex);
      const b = strengthOf(recentBest, ex);
      if (a.unit === b.unit && a.v > 0) {
        const pct = Math.round(((b.v - a.v) / a.v) * 100);
        change = `<span class="str-change ${pct > 0 ? 'up' : pct < 0 ? 'down' : ''}">${pct > 0 ? '+' : ''}${pct}%</span>`;
      } else if (a.unit !== b.unit) {
        change = '<span class="str-change up">added weight</span>';
      }
    }

    let detail;
    if (ss.length === 1) detail = 'First session logged. The trend appears after the next one.';
    else if (!recentBest) detail = `Not trained in the last 4 weeks · last ${fmt(ss[0].date, { day: 'numeric', month: 'short' })}`;
    else {
      const b = strengthOf(recentBest, ex);
      const est = b.unit === 'kg' ? ` (est. max ${num(Math.round(b.v * 2) / 2)} kg)` : '';
      detail = `Best recently: ${setLine(recentBest, ex)}${est} · ${ss.length} sessions`;
    }

    rows.push({ last: ss[0].date, html: `
      <li>
        <a class="str-row" href="#train/${encodeURIComponent(id)}">
          <span class="str-main">
            <span class="str-name">${esc(ex.name)}</span>
            <span class="muted small">${esc(detail)}</span>
          </span>
          <span class="str-side">${sparkline(series.slice(-12))}${change}</span>
        </a>
      </li>` });
  }

  rows.sort((a, b) => (a.last < b.last ? 1 : -1));

  return `
    <section class="card">
      <h2>Strength</h2>
      ${rows.length
        ? `<ul class="str-list">${rows.map((r) => r.html).join('')}</ul>
           <p class="muted small">% = your best in the last 4 weeks compared with your first session. For weights it uses an estimated max (Epley formula), so 40 kg × 10 and 45 kg × 6 compare fairly.</p>`
        : '<p class="muted">Log a workout and your strength trends will appear here.</p>'}
    </section>`;
}

// ---------- habits ----------

function habitsHTML() {
  if (!db.habits.length) return '';
  return `
    <section class="card">
      <h2>Habits: last 30 days</h2>
      <ul class="bar-list">
        ${db.habits.map((h) => {
          const n = doneInLast(h.id, 30);
          const s = streak(h.id);
          return `
            <li>
              <span class="bar-label">${esc(h.name)}<span class="muted small">${s ? ` · ${s}-day streak` : ''}</span></span>
              <span class="bar-track"><span class="bar-fill" style="width:${(n / 30) * 100}%"></span></span>
              <span class="bar-n small">${n}/30</span>
            </li>`;
        }).join('')}
      </ul>
    </section>`;
}

// ---------- sleep ----------

function sleepHTML() {
  const today = todayStr();
  const week = sleepAverage(7);
  const nights = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const values = nights.map((d) => (typeof db.sleep[d] === 'number' ? db.sleep[d] : null));
  if (values.every((v) => v === null)) {
    return '<section class="card"><h2>Sleep</h2><p class="muted">Log last night\'s sleep on Today and your average appears here.</p></section>';
  }
  const max = Math.max(9, ...values.filter((v) => v !== null));
  return `
    <section class="card">
      <h2>Sleep</h2>
      ${week ? `<p class="stat"><strong>${num(Math.round(week.avg * 10) / 10)}h</strong> average, last 7 nights <span class="muted small">(${week.count} logged)</span></p>` : ''}
      <div class="sleep-bars" role="img" aria-label="Hours slept, last 14 nights">
        <span class="target-line" style="bottom:${(7 / max) * 100}%"></span>
        ${values.map((v, i) => `<span class="sb ${v !== null && v >= 7 ? 'ok' : ''}" title="${esc(fmt(nights[i]))}: ${v === null ? 'not logged' : `${num(v)}h`}" style="height:${v === null ? 0 : (v / max) * 100}%"></span>`).join('')}
      </div>
      <p class="muted small">Last 14 nights. Dashed line = 7 hours.</p>
    </section>`;
}
