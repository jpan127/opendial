/**
 * One dashboard, two document URLs. Chrome gives a new-tab override's
 * address bar first focus, which preserves native URL history and autofill.
 * Keep that document in place by default. Do not add unconditional autofocus.
 *
 * Search-first startup and the Alt+S fallback both navigate to home.html.
 * That separate extension document lets React focus the search input on mount.
 * Use replace so Back does not revisit the override and redirect again.
 * Always honour home.html before reading settings: a one-time Alt+S request
 * must work even when the saved preference is address-bar first.
 *
 * WXT builds identical wrappers (scripts/verify-dashboard.mjs). Keep all
 * page-specific startup decisions here and pass focus explicitly to React.
 */
import { getLocal, STORAGE_KEYS } from '@/src/lib/storage';
import { takeSearchRequest } from './searchFocus';
import { mountDashboard } from './mountDashboard';

async function start() {
  if (location.pathname === '/home.html') {
    mountDashboard({ initialFocus: 'search' });
    return;
  }
  if (takeSearchRequest()) {
    location.replace(new URL('home.html', location.href).href);
    return;
  }
  const searchFirst = await getLocal(STORAGE_KEYS.searchFirst, false).catch(() => false);
  if (searchFirst === true) {
    location.replace(new URL('home.html', location.href).href);
    return;
  }
  mountDashboard({ initialFocus: 'address-bar' });
}

void start();
