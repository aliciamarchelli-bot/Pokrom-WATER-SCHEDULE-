// App start-up and navigation.
//
// Each screen is a file in js/screens/ with a render(element, params)
// function. The part of the address after "#" picks the screen:
//   #today, #train, #train/hip-thrust, #progress, #cycle, #more,
//   #library, #habits, #pilates, #weight ...
// Using "#" addresses means the phone's back button works and GitHub Pages
// needs no special setup.

import { loadLibrary } from './library.js';
import { loadPilates } from './habits.js';
import { loadTips } from './tips.js';
import { loadMoves } from './moves.js';
import * as today from './screens/today.js';
import * as train from './screens/train.js';
import * as progress from './screens/progress.js';
import * as more from './screens/more.js';
import * as library from './screens/library.js';
import * as cycle from './screens/cycle.js';
import * as habits from './screens/habits.js';
import * as pilates from './screens/pilates.js';
import * as weight from './screens/weight.js';

const screens = { today, train, progress, cycle, more, library, habits, pilates, weight };

// Which bottom tab lights up for each screen.
const tabFor = { library: 'more', habits: 'today', pilates: 'today', weight: 'more' };

const view = document.getElementById('view');

function route() {
  const parts = location.hash.replace(/^#/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const name = screens[parts[0]] ? parts[0] : 'today';
  const tab = tabFor[name] || name;

  for (const a of document.querySelectorAll('.tabs a')) {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }

  // Clear the previous screen's handlers and extras before drawing the next.
  view.onclick = view.oninput = view.onchange = view.onsubmit = null;
  document.body.classList.remove('has-panel');

  screens[name].render(view, parts.slice(1));
  window.scrollTo(0, 0);
}

async function start() {
  try {
    await loadLibrary();
    // The pilates list, the daily tips and the exercise animations are
    // optional: if one fails to load, the rest of the app still works.
    await Promise.all([
      loadPilates().catch((err) => console.warn(err)),
      loadTips().catch((err) => console.warn(err)),
      loadMoves().catch((err) => console.warn(err)),
    ]);
  } catch (err) {
    console.error(err);
    view.innerHTML = `
      <h1>Glow</h1>
      <div class="card warn">
        <p><strong>The exercise library couldn't load.</strong></p>
        <p class="small">If this is the first time opening Glow, connect to the internet once so it can save itself for offline use. If you just edited data/exercises.json, check it for a typo (a missing comma or quote).</p>
      </div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();

  // Offline support: the service worker (sw.js) keeps a copy of the app.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // When a new version has finished downloading it takes over; reload once
    // so you see it now rather than next time. (Not on the very first visit.)
    const hadCopy = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadCopy || reloading) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js')
      .then((reg) => {
        // Phones often keep the app open in the background; look for an
        // update each time you come back to it, not only on a fresh start.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch((err) => console.warn('Offline mode unavailable', err));
  }
}

start();
