import { useEffect, useRef } from 'react';
import './ShortcutMenu.css';

const shortcuts = [
  ['Chrome address bar', 'Alt', 'D'],
  ['OpenDial search', 'Alt', 'S'],
  ['Focus search on page', '/'],
  ['Next search engine', 'Tab'],
  ['Previous search engine', 'Shift', 'Tab'],
  ['Toggle calculator', 'Alt', 'C'],
  ['Show shortcuts', 'Alt', 'K'],
  ['Dismiss shortcuts', 'Esc'],
];

export function ShortcutMenu() {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const menu = panel.current!;
    let press: { start: number; wasOpen: boolean } | undefined;
    const down = (event: KeyboardEvent) => {
      if (event.code !== 'KeyK' || !event.altKey || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.isComposing) return;
      event.preventDefault();
      if (event.repeat || press) return;
      press = { start: event.timeStamp, wasOpen: menu.matches(':popover-open') };
      menu.showPopover();
    };
    const up = (event: KeyboardEvent) => {
      if (!press || (event.code !== 'KeyK' && event.key !== 'Alt')) return;
      if (press.wasOpen || event.timeStamp - press.start >= 300) menu.hidePopover();
      press = undefined;
    };
    const blur = () => {
      if (press) menu.hidePopover();
      press = undefined;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  return (
    <>
      <button type="button" className="icon-btn" popoverTarget="shortcuts"
        title="Keyboard shortcuts (Alt+K)" aria-label="Keyboard shortcuts" aria-keyshortcuts="Alt+K">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="3" />
          <path d="M6 9h.1 M10 9h.1 M14 9h.1 M18 9h.1 M6 12h.1 M10 12h.1 M14 12h.1 M18 12h.1 M8 15h8" />
        </svg>
      </button>
      <div ref={panel} id="shortcuts" popover="auto" role="region" aria-labelledby="shortcut-title">
        <h2 id="shortcut-title">Keyboard shortcuts</h2>
        <p>Tap Alt+K to toggle or hold to peek.</p>
        {shortcuts.map(([label, ...keys]) => (
          <div className="shortcut-row" key={label}>
            <span>{label}</span>
            {keys.map(key => <kbd key={key}>{key}</kbd>)}
          </div>
        ))}
      </div>
    </>
  );
}
