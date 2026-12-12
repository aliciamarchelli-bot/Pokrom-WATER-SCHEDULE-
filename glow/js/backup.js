// Saving your data to a file, and sending it with the phone's share sheet.

import { backupText, backupFileName, markExported, db } from './store.js';
import { daysBetween, todayStr, ymd } from './dates.js';
import { toast } from './ui.js';

/** Download a .json backup file (goes to your Downloads / Files). */
export function downloadBackup() {
  const blob = new Blob([backupText()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  markExported();
  toast('Backup file saved');
}

function backupFile() {
  return new File([backupText()], backupFileName(), { type: 'application/json' });
}

/** True if this phone can share files (e.g. to Google Drive, WhatsApp, email). */
export function canShareFiles() {
  try {
    return Boolean(navigator.canShare && navigator.canShare({ files: [backupFile()] }));
  } catch {
    return false;
  }
}

export async function shareBackup() {
  try {
    await navigator.share({ files: [backupFile()], title: 'Glow backup' });
    markExported();
    toast('Backup shared');
  } catch (err) {
    if (err && err.name === 'AbortError') return; // you closed the share sheet
    toast('Sharing didn\'t work. Use "Save backup file" instead.');
  }
}

/** Days since the last backup, or null if never. */
export function daysSinceBackup() {
  if (!db.settings.lastExportAt) return null;
  return daysBetween(ymd(new Date(db.settings.lastExportAt)), todayStr());
}

/** Show a reminder when there is data and no backup in the last 14 days. */
export function backupDue() {
  const hasData = db.sets.length > 0
    || Object.keys(db.habitLog || {}).length > 0
    || Object.keys(db.sleep || {}).length > 0
    || (db.cycles || []).length > 0
    || (db.weights || []).length > 0;
  const n = daysSinceBackup();
  return hasData && (n === null || n >= 14);
}
