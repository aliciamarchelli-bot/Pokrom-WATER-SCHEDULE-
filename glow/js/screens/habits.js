// HABITS screen (#habits): tick or untick past days, and edit your habit list.

import { db, save, uid } from '../store.js';
import { todayStr, addDays, fmt } from '../dates.js';
import { esc, toast } from '../ui.js';
import { isDone, toggleHabit, streak } from '../habits.js';

let weekOffset = 0; // 0 = the last 7 days, 1 = the 7 days before that, ...
let view = null;

export function render(el) {
  view = el;
  const today = todayStr();
  const end = addDays(today, -7 * weekOffset);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));

  el.innerHTML = `
    <a class="back" href="#today">‹ Today</a>
    <h1>Habits</h1>

    <section class="card grid-card">
      <div class="grid-nav">
        <button type="button" class="btn small" data-action="older" aria-label="Earlier week">‹ Earlier</button>
        <span class="small muted">${esc(fmt(dates[0], { day: 'numeric', month: 'short' }))} – ${esc(fmt(dates[6], { day: 'numeric', month: 'short' }))}</span>
        <button type="button" class="btn small" data-action="newer" ${weekOffset === 0 ? 'disabled' : ''} aria-label="Later week">Later ›</button>
      </div>
      <table class="habit-grid">
        <thead><tr>${dates.map((d) => `<th class="${d === today ? 'is-today' : ''}">${esc(fmt(d, { weekday: 'narrow' }))}<br><span>${Number(d.slice(8))}</span></th>`).join('')}</tr></thead>
        <tbody>
          ${db.habits.map((h) => `
            <tr class="hg-name"><th scope="rowgroup" colspan="7">${esc(h.name)}<span class="muted small"> · ${streak(h.id)}</span></th></tr>
            <tr>
              ${dates.map((d) => `<td><button type="button" class="cell ${isDone(h.id, d) ? 'on' : ''}" data-action="toggle" data-habit="${esc(h.id)}" data-date="${d}" aria-pressed="${isDone(h.id, d)}" aria-label="${esc(h.name)}, ${esc(fmt(d))}">${isDone(h.id, d) ? '✓' : ''}</button></td>`).join('')}
            </tr>`).join('')}
        </tbody>
      </table>
      <p class="muted small">Tap a square to fix a day you forgot. The number after each name is its current streak.</p>
    </section>

    <section class="card">
      <h2>Edit your habits</h2>
      <p class="muted small">Keep the list short. Renaming keeps the history; removing hides it.</p>
      <ul class="habit-edit">
        ${db.habits.map((h, i) => `
          <li>
            <input value="${esc(h.name)}" data-field="rename" data-id="${esc(h.id)}" maxlength="50" aria-label="Habit name">
            <button type="button" class="icon-btn" data-action="up" data-index="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
            <button type="button" class="icon-btn" data-action="remove" data-id="${esc(h.id)}" aria-label="Remove ${esc(h.name)}">×</button>
          </li>`).join('')}
      </ul>
      <form data-form="add-habit" class="add-habit">
        <input name="name" maxlength="50" placeholder="New habit, e.g. 10 min outside" autocomplete="off" aria-label="New habit">
        <button class="btn primary" type="submit">Add</button>
      </form>
    </section>`;

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const a = btn.dataset.action;
    if (a === 'toggle') {
      toggleHabit(btn.dataset.habit, btn.dataset.date);
      render(view);
    } else if (a === 'older') {
      weekOffset++;
      render(view);
    } else if (a === 'newer' && weekOffset > 0) {
      weekOffset--;
      render(view);
    } else if (a === 'up') {
      const i = Number(btn.dataset.index);
      [db.habits[i - 1], db.habits[i]] = [db.habits[i], db.habits[i - 1]];
      save();
      render(view);
    } else if (a === 'remove') {
      const h = db.habits.find((x) => x.id === btn.dataset.id);
      if (h && confirm(`Remove "${h.name}"? Its past ticks stay in your backup but won't show.`)) {
        db.habits = db.habits.filter((x) => x.id !== h.id);
        save();
        render(view);
      }
    }
  };

  el.onchange = (e) => {
    const input = e.target.closest('[data-field="rename"]');
    if (!input) return;
    const h = db.habits.find((x) => x.id === input.dataset.id);
    const name = input.value.trim();
    if (h && name) {
      h.name = name;
      save();
      toast('Renamed');
    }
  };

  el.onsubmit = (e) => {
    e.preventDefault();
    const name = String(new FormData(e.target).get('name') || '').trim();
    if (!name) return;
    db.habits.push({ id: `h-${uid()}`, name });
    save();
    render(view);
  };
}
