// CYCLE screen: log the first day of each period with an optional note,
// see your cycle lengths and how regular they are.

import { todayStr, fmt, daysBetween } from '../dates.js';
import { esc, num, toast } from '../ui.js';
import {
  cyclesOldestFirst, currentCycle, regularity, isOutsideTypical, addCycle, deleteCycle, restoreCycle,
  TYPICAL_MIN_DAYS, TYPICAL_MAX_DAYS, IRREGULAR_SPREAD_DAYS,
} from '../cycle.js';

let view = null;

export function render(el) {
  view = el;
  const today = todayStr();
  const current = currentCycle(today);
  const reg = regularity();
  const all = cyclesOldestFirst();
  // Newest first for the history list, with the length of each completed cycle.
  const history = all.map((c, i) => ({
    ...c,
    length: i < all.length - 1 ? daysBetween(c.start, all[i + 1].start) : null,
  })).reverse();

  el.innerHTML = `
    <h1>Cycle</h1>

    <section class="card">
      ${current
        ? `<p class="stat"><strong>Day ${current.day}</strong> of this cycle</p>
           <p class="muted small">Started ${esc(fmt(current.start, { weekday: 'short', day: 'numeric', month: 'long' }))}</p>`
        : '<p>No period logged yet. Log the first day of your next period below.</p>'}
      ${current && current.day > TYPICAL_MAX_DAYS ? `
        <div class="note-box">
          <p>It's been ${current.day - 1} days since your last period started, which is longer than the typical ${TYPICAL_MIN_DAYS}–${TYPICAL_MAX_DAYS} days.</p>
          <p>If you could be pregnant, a pregnancy test is a sensible first step. If it's negative and your period still hasn't come, check in with your doctor.</p>
          <p class="muted small">If a period started and you didn't log it, add it below.</p>
        </div>` : ''}
    </section>

    <section class="card">
      <h2>Log a period start</h2>
      <form data-form="cycle">
        <label>First day of bleeding
          <input type="date" name="start" value="${today}" max="${today}" required>
        </label>
        <label>Note <span class="muted">(optional)</span>
          <input name="note" maxlength="140" autocomplete="off" placeholder="e.g. heavier than usual, cramps, spotting before">
        </label>
        <button class="btn primary big" type="submit">Save</button>
      </form>
    </section>

    <section class="card">
      <h2>Regularity</h2>
      ${reg ? `
        <p class="stat"><strong>${num(Math.round(reg.avg * 10) / 10)}</strong> days on average</p>
        <p class="small">Last ${reg.count} cycles: shortest ${reg.min}, longest ${reg.max} days (they vary by ${reg.spread} day${reg.spread === 1 ? '' : 's'}).</p>
        ${reg.spread >= IRREGULAR_SPREAD_DAYS ? `
          <div class="note-box"><p>Your recent cycles vary by ${reg.spread} days. That much variation is usually described as irregular, so it's worth mentioning to your doctor.</p></div>` : ''}
      ` : '<p class="muted">Shows once you have logged three period starts (two complete cycles).</p>'}
    </section>

    ${history.length ? `
      <section class="card">
        <h2>History</h2>
        <ul class="cycle-list">
          ${history.map((c) => `
            <li>
              <span class="cyc-main">
                <strong>${esc(fmt(c.start, { day: 'numeric', month: 'short', year: 'numeric' }))}</strong>
                <span class="small ${c.length != null && isOutsideTypical(c.length) ? 'warn-text' : 'muted'}">
                  ${c.length == null ? 'current cycle' : `${c.length} days${isOutsideTypical(c.length) ? ` · outside the typical ${TYPICAL_MIN_DAYS}–${TYPICAL_MAX_DAYS}` : ''}`}
                </span>
                ${c.note ? `<span class="small">${esc(c.note)}</span>` : ''}
              </span>
              <button type="button" class="icon-btn" data-action="delete" data-id="${esc(c.id)}" aria-label="Delete entry for ${esc(fmt(c.start))}">×</button>
            </li>`).join('')}
        </ul>
      </section>` : ''}

    <p class="muted small">This log is for noticing patterns. It doesn't diagnose anything. Any change in your cycle (missing, irregular, much heavier or lighter) means see a doctor, not train harder.</p>`;

  el.onsubmit = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const error = addCycle(String(form.get('start')), String(form.get('note') || ''));
    if (error) return toast(error);
    toast('Period start saved');
    render(view);
  };

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action="delete"]');
    if (!btn) return;
    const removed = deleteCycle(btn.dataset.id);
    render(view);
    if (removed) {
      toast('Entry deleted', { undo: () => { restoreCycle(removed); render(view); } });
    }
  };
}

