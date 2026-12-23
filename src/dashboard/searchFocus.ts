import { browser } from 'wxt/browser';

// Session storage survives same-tab navigation without changing the user's
// saved preference. Consume this request once, before mounting any widgets.
const key = 'opendial.returnToSearch';

export function takeSearchRequest(): boolean {
  if (sessionStorage.getItem(key) !== '1') return false;
  sessionStorage.removeItem(key);
  return true;
}

// Chrome's Commands API requires Ctrl or Alt for ordinary keys. Page-only
// shortcuts such as / cannot run while Chrome owns the keyboard. Both
// tabs.update('chrome://newtab/') and location.replace('newtab.html') can
// display the right page without moving native keyboard focus. Test by
// typing in each direction, not by checking the URL or focus ring alone.
// Keep Alt+S one-way. Navigating to the override from a focused search input
// leaves keystrokes on the page. Only Chrome's native Alt+D or Ctrl+L reliably
// returns focus to the omnibox. Mirror that pairing in the shortcuts panel.
export async function navigateToSearch(tabId: number, fromSearchPage: boolean) {
  if (!fromSearchPage) {
    location.replace(new URL('home.html', location.href).href);
    return;
  }

  // After Ctrl+L on home.html, even navigating to home.html with a new query
  // leaves keyboard input in Chrome. Re-enter Chrome's real new-tab route,
  // then let start.ts replace that page with home.html before rendering.
  // tabs.update can add a Back entry. Never open another tab or change defaults.
  sessionStorage.setItem(key, '1');
  try {
    await browser.tabs.update(tabId, { url: 'chrome://newtab/' });
  } catch (error) {
    sessionStorage.removeItem(key);
    throw error;
  }
}
