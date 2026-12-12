// PILATES screen (#pilates): all 25 challenge days, tap to tick off.

import { db } from '../store.js';
import { fmt } from '../dates.js';
import { esc, toast } from '../ui.js';
import { pilatesChallenge, togglePilates, pilatesDoneCount, nextPilatesDay, isPilatesDone } from '../habits.js';

let view = null;

export function render(el) {
  view = el;
  const ch = pilatesChallenge();
  if (!ch) {
    el.innerHTML = '<a class="back" href="#today">‹ Today</a><p>The challenge list couldn\'t load.</p>';
    return;
  }
  const next = nextPilatesDay();
  el.innerHTML = `
    <a class="back" href="#today">‹ Today</a>
    <h1>${esc(ch.name)}</h1>
    <p class="stat"><strong>${pilatesDoneCount()}</strong> of ${ch.days.length} days done</p>
    <p class="small"><a href="${esc(ch.playlistUrl)}" target="_blank" rel="noopener">Open the playlist on YouTube</a></p>
    <p class="muted small">Tick days you did before using Glow here. For today's session, use "Mark done" on Today so it's recorded with the date.</p>
    <ul class="pilates-list">
      ${ch.days.map((d) => {
        const done = isPilatesDone(d.day);
        const doneOn = db.pilates.done[d.day];
        return `
          <li class="${done ? 'is-done' : ''} ${next && next.day === d.day ? 'is-next' : ''}">
            <button type="button" class="check ${done ? 'on' : ''}" data-action="toggle" data-day="${d.day}" aria-pressed="${done}" aria-label="Day ${d.day} done">${done ? '✓' : d.day}</button>
            <span class="pl-main">
              <strong>Day ${d.day}: ${esc(d.focus)}</strong>
              <span class="small muted">${d.minutes} min · ${esc(d.equipment)}${doneOn ? ` · done ${esc(fmt(doneOn, { day: 'numeric', month: 'short' }))}` : done ? ' · done' : ''}</span>
            </span>
            <a class="btn small" href="${esc(d.url)}" target="_blank" rel="noopener" aria-label="Watch day ${d.day} on YouTube">▶</a>
          </li>`;
      }).join('')}
    </ul>`;

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action="toggle"]');
    if (!btn) return;
    // Ticks here are for catching up, so the date is left unknown. Use
    // "Mark done" on Today to record a session you did today.
    togglePilates(btn.dataset.day, null);
    render(view);
    if (isPilatesDone(btn.dataset.day)) toast(`Day ${btn.dataset.day} ticked`);
  };
}
