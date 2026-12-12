// TODAY screen: the first thing you see. Everything here is one tap:
// start your workout, tick habits, mark the pilates day, log sleep.
// At the top: the daily tip, which you can close for the day.
// Weight is deliberately NOT on this screen (it's under More).

import { db, save } from '../store.js';
import { day } from '../library.js';
import { todayStr, fmt, addDays } from '../dates.js';
import { esc, num, toast } from '../ui.js';
import { weekCounts, workoutDates, suggestedDay, allSetsOn } from '../stats.js';
import { pickDay } from './train.js';
import { backupDue, daysSinceBackup, downloadBackup, canShareFiles, shareBackup } from '../backup.js';
import {
  isDone, toggleHabit, streak, lastSleep, nextPilatesDay, pilatesDoneToday, pilatesChallenge,
  togglePilates, pilatesDoneCount,
} from '../habits.js';
import { currentCycle } from '../cycle.js';
import { tipFor, categoryName, tipClosedToday, closeTip, reopenTip } from '../tips.js';

let view = null;

export function render(el) {
  view = el;
  const today = todayStr();
  el.innerHTML = `
    <p class="muted date-line">${esc(fmt(today, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
    <h1>Today</h1>
    ${tipHTML(today)}
    ${trainingHTML(today)}
    ${habitsHTML(today)}
    ${pilatesHTML(today)}
    <div class="duo">
      ${sleepHTML(today)}
      ${cycleHTML(today)}
    </div>
    ${backupHTML()}`;

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const a = btn.dataset.action;
    if (a === 'close-tip') {
      closeTip(today);
      render(view);
      toast('Tip hidden until tomorrow', { undo: () => { reopenTip(); render(view); } });
    } else if (a === 'start') {
      pickDay(btn.dataset.day);
      location.hash = '#train';
    } else if (a === 'habit') {
      toggleHabit(btn.dataset.id, today);
      render(view);
    } else if (a === 'pilates-done') {
      togglePilates(btn.dataset.day, today);
      toast(`Pilates day ${btn.dataset.day} done`, {
        undo: () => { togglePilates(btn.dataset.day, today); render(view); },
      });
      render(view);
    } else if (a === 'sleep') {
      const current = typeof db.sleep[today] === 'number' ? db.sleep[today] : (lastSleep() ?? 7);
      const base = typeof db.sleep[today] === 'number' ? current + Number(btn.dataset.delta) : current;
      db.sleep[today] = Math.min(14, Math.max(0, base));
      save();
      render(view);
    } else if (a === 'backup') {
      if (canShareFiles()) shareBackup().then(() => render(view));
      else {
        downloadBackup();
        render(view);
      }
    }
  };
}

function tipHTML(today) {
  const tip = tipFor(today);
  if (!tip || tipClosedToday(today)) return '';
  return `
    <section class="card tip" aria-label="Today's tip">
      <div class="tip-head">
        <h2>Today's tip · ${esc(categoryName(tip.category))}</h2>
        <button type="button" class="icon-btn" data-action="close-tip" aria-label="Hide today's tip">×</button>
      </div>
      <p class="tip-text">${esc(tip.text)}</p>
      ${tip.source ? `<details class="tip-src"><summary>Where this comes from</summary><p class="small">${esc(tip.source)}</p></details>` : ''}
    </section>`;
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

function habitsHTML(today) {
  if (!db.habits.length) {
    return '<section class="card"><h2>Habits</h2><a class="btn" href="#habits">Add your daily habits</a></section>';
  }
  const doneCount = db.habits.filter((h) => isDone(h.id, today)).length;
  return `
    <section class="card">
      <h2>Habits <span class="h2-count">${doneCount}/${db.habits.length}</span></h2>
      <ul class="habit-list">
        ${db.habits.map((h) => {
          const done = isDone(h.id, today);
          const s = streak(h.id, today);
          return `
            <li>
              <button type="button" class="habit ${done ? 'on' : ''}" data-action="habit" data-id="${esc(h.id)}" aria-pressed="${done}">
                <span class="check" aria-hidden="true">${done ? '✓' : ''}</span>
                <span class="habit-name">${esc(h.name)}</span>
                <span class="habit-streak small">${s ? `${s} day${s === 1 ? '' : 's'}` : ''}</span>
              </button>
            </li>`;
        }).join('')}
      </ul>
      <a class="small" href="#habits">Fix past days or edit habits ›</a>
    </section>`;
}

function pilatesHTML(today) {
  const ch = pilatesChallenge();
  if (!ch) return '';
  const doneToday = pilatesDoneToday(today);
  const next = nextPilatesDay();
  const count = pilatesDoneCount();

  if (doneToday) {
    return `
      <section class="card">
        <h2>Pilates challenge <span class="h2-count">${count}/${ch.days.length}</span></h2>
        <p class="good-text">✓ Day ${doneToday.day} done today: ${esc(doneToday.focus)}</p>
        <a class="small" href="#pilates">See all days ›</a>
      </section>`;
  }
  if (!next) {
    return `
      <section class="card">
        <h2>Pilates challenge</h2>
        <p class="good-text">✓ All ${ch.days.length} days done.</p>
        <a class="small" href="#pilates">See all days ›</a>
      </section>`;
  }
  return `
    <section class="card">
      <h2>Pilates challenge <span class="h2-count">${count}/${ch.days.length}</span></h2>
      <p><strong>Day ${next.day}: ${esc(next.focus)}</strong></p>
      <p class="muted small">${next.minutes} min · ${esc(next.equipment)}</p>
      <div class="row-2">
        <a class="btn" href="${esc(next.url)}" target="_blank" rel="noopener">▶ Watch</a>
        <button type="button" class="btn primary" data-action="pilates-done" data-day="${next.day}">Mark done</button>
      </div>
      <a class="small" href="#pilates">${count ? 'See all days ›' : 'Already on a later day? Tick earlier days ›'}</a>
    </section>`;
}

function sleepHTML(today) {
  const logged = typeof db.sleep[today] === 'number';
  const value = logged ? db.sleep[today] : null;
  return `
    <section class="card mini">
      <h2>Sleep last night</h2>
      <div class="mini-stepper">
        <button type="button" data-action="sleep" data-delta="-0.5" aria-label="Less sleep">−</button>
        <span class="mini-value ${logged ? '' : 'muted'}">${logged ? `${num(value)}h` : '–'}</span>
        <button type="button" data-action="sleep" data-delta="0.5" aria-label="More sleep">+</button>
      </div>
      ${logged ? '' : '<p class="muted small">Tap − or + to log</p>'}
    </section>`;
}

function cycleHTML(today) {
  const c = currentCycle(today);
  return `
    <a class="card mini mini-link" href="#cycle">
      <h2>Cycle</h2>
      ${c ? `<p class="mini-value">Day ${c.day}</p>` : '<p class="small">Log a period start ›</p>'}
    </a>`;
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
