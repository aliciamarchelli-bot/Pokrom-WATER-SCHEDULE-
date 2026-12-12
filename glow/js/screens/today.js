// TODAY screen: the first thing you see. Kept short on purpose:
// this week's workouts, one button to start, and a backup reminder.

import { db } from '../store.js';
import { day } from '../library.js';
import { todayStr, fmt, addDays } from '../dates.js';
import { esc } from '../ui.js';
import { weekCounts, workoutDates, suggestedDay, allSetsOn } from '../stats.js';
import { pickDay } from './train.js';
import { backupDue, daysSinceBackup, downloadBackup, canShareFiles, shareBackup } from '../backup.js';

export function render(el) {
  const today = todayStr();
  el.innerHTML = `
    <p class="muted date-line">${esc(fmt(today, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
    <h1>Today</h1>
    ${trainingHTML(today)}
    ${backupHTML()}`;

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'start') {
      pickDay(btn.dataset.day);
      location.hash = '#train';
    } else if (btn.dataset.action === 'backup') {
      if (canShareFiles()) shareBackup().then(() => render(el));
      else {
        downloadBackup();
        render(el);
      }
    }
  };
}

function trainingHTML(today) {
  const target = db.settings.weeklyTarget;
  const week = weekCounts(1)[0];
  const dates = workoutDates();
  const sugg = suggestedDay();
  const d = sugg ? day(sugg) : null;
  const setsToday = allSetsOn(today).length;
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const dots = labels.map((label, i) => {
    const date = addDays(week.start, i);
    const cls = [dates.has(date) ? 'done' : '', date === today ? 'today' : '', date > today ? 'future' : ''].join(' ');
    return `<span class="wd ${cls}" title="${esc(fmt(date))}"><span class="wd-dot"></span><span class="wd-l">${label}</span></span>`;
  }).join('');

  return `
    <section class="card">
      <div class="week-dots" aria-label="Workouts this week">${dots}</div>
      <p class="stat"><strong>${week.count}</strong> of ${target} workouts this week</p>
      ${setsToday ? `<p class="good-text">✓ Trained today: ${setsToday} set${setsToday === 1 ? '' : 's'} logged</p>` : ''}
      ${d ? `<button type="button" class="btn primary big" data-action="start" data-day="${esc(d.id)}">${setsToday ? 'Continue' : 'Start'}: ${esc(d.name)}</button>` : ''}
      <a class="btn ghost" href="#train">Choose a different day</a>
    </section>`;
}

function backupHTML() {
  if (!backupDue()) return '';
  const n = daysSinceBackup();
  return `
    <section class="card warn">
      <p><strong>${n === null ? 'No backup yet.' : `Last backup ${n} days ago.`}</strong> Your data is only on this phone.</p>
      <button type="button" class="btn" data-action="backup">Back up now</button>
    </section>`;
}
