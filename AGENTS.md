# OpenDial

Keep home and newtab identical. Both wrappers import src/dashboard/start.ts.
Keep startup decisions there and pass initial focus explicitly to mountDashboard.
Put shared layout and styles in src/dashboard and reusable UI in src/components.
Preserve Chrome address-bar focus by default and the search-first redirect.
Check Alt+S and both startup modes when changing focus handling.

Run node --test tests/dashboard.test.mjs, npm run compile and npm run build after changes.
Verify both generated pages load the same dashboard assets. Reload the unpacked
extension in Chrome before testing a fresh tab.
