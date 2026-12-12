// Small display helpers shared by every screen.

/**
 * Make text safe to put inside HTML. Use this on anything you typed
 * (exercise names, notes) so a "<" or "&" can't break the page.
 */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

/** Trim trailing zeros: 40 -> "40", 42.5 -> "42.5". */
export function num(n) {
  return String(Math.round(n * 100) / 100);
}

export function kgText(kg) {
  return kg > 0 ? `${num(kg)} kg` : 'BW';
}

/** One set as text, e.g. "40 kg × 10", "45 s", "25 min". */
export function setLine(set, ex) {
  switch (ex.track) {
    case 'weight-reps': return `${kgText(set.kg)} × ${set.reps}`;
    case 'reps': return `${set.reps} reps`;
    case 'seconds': return `${set.secs} s`;
    case 'minutes': return `${num(set.secs / 60)} min`;
    default: return '';
  }
}

/** A whole session in one line, e.g. "40 kg × 10, 10, 9". */
export function setsSummary(sets, ex) {
  if (!sets.length) return '';
  if (ex.track === 'weight-reps') {
    const sameWeight = sets.every((s) => s.kg === sets[0].kg);
    if (sameWeight) return `${kgText(sets[0].kg)} × ${sets.map((s) => s.reps).join(', ')}`;
    return sets.map((s) => `${s.kg > 0 ? num(s.kg) : 'BW'}×${s.reps}`).join(' · ');
  }
  if (ex.track === 'reps') return `${sets.map((s) => s.reps).join(', ')} reps`;
  if (ex.track === 'seconds') return `${sets.map((s) => s.secs).join(', ')} s`;
  if (ex.track === 'minutes') return sets.map((s) => `${num(s.secs / 60)} min`).join(' + ');
  return '';
}

/** Target as text, e.g. "3 × 8–12 each side". */
export function targetText(ex) {
  const unit = ex.track === 'seconds' ? ' s' : ex.track === 'minutes' ? ' min' : '';
  const reps = String(ex.reps).replace('-', '–');
  const sets = ex.track === 'minutes' ? '' : `${ex.sets} × `;
  return `${sets}${reps}${unit}${ex.perSide ? ' each side' : ''}`;
}

/** Top and bottom of a rep range: "8-12" -> { low: 8, high: 12 }. */
export function range(text) {
  const parts = String(text).split('-').map(Number);
  const low = parts[0] || 0;
  return { low, high: parts[1] || low };
}

// ---------- Toast: a short message at the bottom of the screen ----------

let toastTimer = null;

/**
 * Show a short message. Pass { undo: fn } to add an Undo button.
 * It never blocks the screen and disappears on its own.
 */
export function toast(message, { undo = null, ms = 4000 } = {}) {
  const el = document.getElementById('toast');
  el.innerHTML = `<span>${esc(message)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  el.hidden = false;
  if (undo) {
    el.querySelector('button').onclick = () => {
      el.hidden = true;
      undo();
    };
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

/** A tiny line chart (no axes) for trends, as an SVG string. */
export function sparkline(values, { width = 96, height = 28 } = {}) {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(height - 3 - ((v - min) / span) * (height - 6)).toFixed(1)}`);
  return `<svg class="spark" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
