import { useEffect, useState, type RefObject } from 'react';
import { browser } from 'wxt/browser';

// Chrome exposes page focus, not omnibox focus. The toolbar, DevTools and
// other windows can also blur a visible page. Suggest a destination without
// claiming to know which Chrome control is active. activeElement alone can
// still be the search input after Alt+D, so always check hasFocus() first.
function destination(input: HTMLInputElement | null) {
  if (document.hidden) return null;
  if (!document.hasFocus()) return 'search';
  return input && document.activeElement === input ? 'address' : null;
}

export function FocusTip({ input }: { input: RefObject<HTMLInputElement | null> }) {
  const [target, setTarget] = useState<ReturnType<typeof destination>>(null);
  const [shortcut, setShortcut] = useState('');

  useEffect(() => {
    const sync = () => setTarget(destination(input.current));
    // Only Chrome knows the effective shortcut. Users can rebind Alt+S,
    // and a conflicting binding may leave the command unassigned.
    const readShortcut = async () => {
      const commands = await browser.commands.getAll();
      setShortcut(commands.find(item => item.name === 'focus-search')?.shortcut ?? '');
    };
    const refresh = () => {
      sync();
      if (!document.hidden) void readShortcut().catch(() => setShortcut(''));
    };
    refresh();
    window.addEventListener('focus', sync, true);
    window.addEventListener('blur', sync, true);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', sync, true);
      window.removeEventListener('blur', sync, true);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [input]);

  if (!target || (target === 'search' && !shortcut)) return null;
  const address = target === 'address';
  const keys = address ? ['Alt', 'D'] : shortcut.split('+');
  return (
    <span className="focus-tip" data-target={target} key={target}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        {address ? <path d="M5 19 19 5M6 5h13v13" /> :
          <><circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" /></>}
      </svg>
      <span className="focus-tip-copy">
        Press{' '}
        <span className="focus-tip-keys">
          {keys.map((key, index) => (
            <span key={key}>
              {index > 0 && <span className="focus-tip-plus">+</span>}
              <kbd>{key.trim()}</kbd>
            </span>
          ))}
        </span>{' '}
        {address
          ? <>to switch to <strong>Chrome’s address bar</strong></>
          : <>to switch to <strong>OpenDial search</strong></>}
      </span>
    </span>
  );
}
