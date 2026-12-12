// MORE screen: backup and restore, weight, the daily tip, settings and the
// exercise library.

import {
  db, save, APP_VERSION, parseBackup, replaceAll, hasSafetyCopy, undoRestore, isPersisted,
} from '../store.js';
import { fmt, ymd, relative } from '../dates.js';
import { esc, num, toast } from '../ui.js';
import { downloadBackup, canShareFiles, shareBackup, daysSinceBackup } from '../backup.js';
import { latestWeight, weighInDue } from '../weight.js';
import { tipFor, tipClosedToday, reopenTip } from '../tips.js';

let view = null;

export function render(el) {
  view = el;
  const n = daysSinceBackup();
  const last = n === null ? 'never' : n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
  const custom = db.customExercises;
  const lastW = latestWeight();
  const weightLine = !lastW ? 'No weigh-ins yet.'
    : `Last weigh-in: ${esc(num(lastW.kg))} kg, ${esc(relative(lastW.date))}.${weighInDue() ? ' <strong>Weigh-in due.</strong>' : ''}`;

  el.innerHTML = `
    <h1>More</h1>

    <section class="card">
      <h2>Backup</h2>
      <p>Last backup: <strong>${last}</strong></p>
      <p class="muted small">Everything you log is stored only in this browser on this phone. If the browser's data is cleared, it's gone. Save a backup every week or two and keep the file somewhere safe (Google Drive, or send it to yourself on WhatsApp or by email).</p>
      <div class="stack">
        ${canShareFiles() ? '<button type="button" class="btn primary" data-action="share">Send backup to… (Drive, WhatsApp, email)</button>' : ''}
        <button type="button" class="btn ${canShareFiles() ? '' : 'primary'}" data-action="download">Save backup file</button>
        <label class="btn">Restore from a backup file
          <input type="file" accept=".json,application/json" data-field="restore" hidden>
        </label>
        ${hasSafetyCopy() ? '<button type="button" class="btn ghost" data-action="undo-restore">Undo the last restore</button>' : ''}
      </div>
    </section>

    <section class="card">
      <h2>Body weight</h2>
      <p class="small">${weightLine}</p>
      <a class="btn" href="#weight">Open weight ›</a>
    </section>

    ${tipFor() ? `
      <section class="card">
        <h2>Daily tip</h2>
        ${tipClosedToday()
          ? '<button type="button" class="btn" data-action="show-tip">Show today\'s tip again</button>'
          : '<p class="small">Today\'s tip is at the top of the Today screen.</p>'}
      </section>` : ''}

    <section class="card">
      <h2>Weekly workout target</h2>
      <div class="inline-stepper">
        <button type="button" class="btn" data-action="target" data-delta="-1" aria-label="Lower target">−</button>
        <span class="stat"><strong>${db.settings.weeklyTarget}</strong> per week</span>
        <button type="button" class="btn" data-action="target" data-delta="1" aria-label="Raise target">+</button>
      </div>
    </section>

    <section class="card">
      <h2>Exercises</h2>
      <a class="btn" href="#library">Open the exercise library</a>
      ${custom.length ? `
        <h3>Added by you</h3>
        <ul class="plain-list">
          ${custom.map((c) => `<li><span>${esc(c.name)}</span><button type="button" class="btn small ghost" data-action="remove-custom" data-id="${esc(c.id)}">Remove</button></li>`).join('')}
        </ul>` : ''}
    </section>

    <section class="card">
      <h2>Storage on this phone</h2>
      <p id="persist-status" class="small">Checking…</p>
      <p class="muted small">To make storage safer, add Glow to your home screen: in Safari tap Share › Add to Home Screen, in Chrome tap ⋮ › Add to Home screen. It then opens like an app and works offline.</p>
    </section>

    <p class="muted small center">Glow ${APP_VERSION}<span id="copy-version"></span> · ${db.sets.length} sets logged</p>`;

  // Which offline copy this phone is running (the number in sw.js VERSION).
  if (window.caches) {
    caches.keys().then((keys) => {
      const nums = keys.map((k) => /^glow-v(\d+)$/.exec(k)).filter(Boolean).map((m) => Number(m[1]));
      const elV = el.querySelector('#copy-version');
      if (nums.length && elV) elV.textContent = ` (v${Math.max(...nums)})`;
    }).catch(() => {});
  }

  isPersisted().then((p) => {
    const elStatus = el.querySelector('#persist-status');
    if (!elStatus) return;
    elStatus.textContent = p === true
      ? 'Protected: the browser has agreed not to clear Glow\'s data automatically.'
      : p === false
        ? 'Not protected yet: the browser may clear Glow\'s data if the phone runs low on space. Back up regularly.'
        : 'This browser doesn\'t say whether the data is protected. Back up regularly.';
  });

  el.onclick = (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'download') {
      downloadBackup();
      render(el);
    } else if (action === 'share') {
      shareBackup().then(() => render(el));
    } else if (action === 'show-tip') {
      reopenTip();
      location.hash = '#today';
    } else if (action === 'undo-restore') {
      if (undoRestore()) toast('Restore undone: your previous data is back.');
      render(el);
    } else if (action === 'target') {
      const v = db.settings.weeklyTarget + Number(btn.dataset.delta);
      db.settings.weeklyTarget = Math.min(7, Math.max(1, v));
      save();
      render(el);
    } else if (action === 'remove-custom') {
      const c = db.customExercises.find((x) => x.id === btn.dataset.id);
      if (c && confirm(`Remove "${c.name}"? Sets you've logged for it stay in your history.`)) {
        db.customExercises = db.customExercises.filter((x) => x.id !== c.id);
        save();
        render(el);
      }
    }
  };

  el.onchange = async (e) => {
    const input = e.target.closest('[data-field="restore"]');
    if (!input || !input.files.length) return;
    const file = input.files[0];
    input.value = '';
    try {
      const { data, exportedAt } = parseBackup(await file.text());
      const when = exportedAt ? fmt(ymd(new Date(exportedAt)), { day: 'numeric', month: 'long', year: 'numeric' }) : 'an unknown date';
      const parts = [
        `${data.sets.length} logged sets`,
        `${Object.keys(data.habitLog || {}).length} days of habits`,
        `${(data.cycles || []).length} period starts`,
      ];
      if (Array.isArray(data.weights)) parts.push(`${data.weights.length} weigh-ins`);
      const ok = confirm(`Replace ALL data on this phone with the backup from ${when}?\n\nIt contains ${parts.join(', ')}. Your current data will be kept aside so you can undo this.`);
      if (!ok) return;
      replaceAll(data);
      toast('Backup restored');
      render(view);
    } catch (err) {
      alert(err.message);
    }
  };
}
