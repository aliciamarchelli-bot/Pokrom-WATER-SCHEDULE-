// LIBRARY screen: read-only view of data/exercises.json.
//   #library            -> every exercise, grouped by day
//   #library/<exercise> -> setup and key positions for one exercise

import { days, forDay, exercise, videoSources } from '../library.js';
import { esc, targetText } from '../ui.js';
import { howToHTML } from './train.js';
import { startMoves } from '../moves.js';

export function render(el, params = []) {
  el.onclick = null;
  if (params[0]) return renderOne(el, params[0]);

  el.innerHTML = `
    <a class="back" href="#more">‹ More</a>
    <h1>Exercise library</h1>
    ${days().map((d) => `
      <section class="card">
        <h2>${esc(d.name)}</h2>
        <p class="muted small">${esc(d.focus)}</p>
        <ul class="plain-list">
          ${forDay(d.id).map((ex) => `
            <li><a href="#library/${encodeURIComponent(ex.id)}">${esc(ex.name)}</a><span class="muted small">${esc(targetText(ex))}</span></li>`).join('')}
        </ul>
      </section>`).join('')}
    ${videoSources().length ? `
      <section class="card">
        <h2>Your video links</h2>
        <ul class="sources">
          ${videoSources().map((v) => `<li><strong>${esc(v.note)}</strong><br><span class="muted small">${esc(v.status)}</span></li>`).join('')}
        </ul>
      </section>` : ''}`;
}

function renderOne(el, id) {
  const ex = exercise(id);
  if (!ex) {
    el.innerHTML = '<p>Not found.</p><p><a href="#library">Back to the library</a></p>';
    return;
  }
  const dayNames = ex.days.map((d) => (days().find((x) => x.id === d) || {}).name).filter(Boolean);
  el.innerHTML = `
    <a class="back" href="#library">‹ Library</a>
    <h1>${esc(ex.name)}</h1>
    <p class="muted">${esc(targetText(ex))} · ${esc(dayNames.join(', '))}</p>
    <section class="card howto-open">${howToHTML(ex)}</section>
    <a class="btn primary big" href="#train/${encodeURIComponent(ex.id)}">Log this exercise</a>`;
  startMoves(el);
}
