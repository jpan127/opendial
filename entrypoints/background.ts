/**
 * Ctrl+L belongs to Chrome. Once the omnibox has focus the dashboard receives
 * no keydown event, so a page listener cannot intercept a second Ctrl+L.
 * Register Alt+S in wxt.config.ts so Chrome wakes this worker even then.
 * runtime.sendMessage reaches extension pages across windows. SearchBar checks
 * the originating tab ID before moving focus or navigating. Never navigate
 * arbitrary active tabs here: the shortcut should do nothing on other sites.
 */
import { browser } from 'wxt/browser';

export default defineBackground(() => {
  browser.commands.onCommand.addListener((command, tab) => {
    if (command !== 'focus-search' || tab?.id == null) return;
    // Extension pages receive runtime messages. Only the matching tab acts.
    void browser.runtime.sendMessage({ command, tabId: tab.id }).catch(() => {
      // No OpenDial dashboard is open.
    });
  });
});
