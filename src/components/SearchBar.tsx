// Search bar for the new tab (Google, ChatGPT, Gemini, or Reddit).
//
// The pill is the primary way to leave the page: Enter submits. The left
// dropdown picks the engine (persisted). Tab / Shift+Tab in the field cycle
// engines instead of moving focus. `/` focuses the field unless the caret
// is already in an input.
//
import { useEffect, useRef, useState } from 'react';
import { navigateToSearch } from '@/src/dashboard/searchFocus';
import { FocusTip } from './FocusTip';
import { browser } from 'wxt/browser';
import type { SearchEngine } from '@/src/types';
import { ENGINES, engineLabel, submitSearch } from '@/src/lib/search';

// A focus fallback replaces the document, losing React state. Carry just the
// search text across that navigation in tab-scoped sessionStorage. Read it
// without side effects (StrictMode can render twice), then clear it on mount.
const draftKey = 'opendial.searchDraft';

type Props = {
  focusOnLoad: boolean;
  engine: SearchEngine;
  onEngineChange: (engine: SearchEngine) => void;
};

export function SearchBar({ focusOnLoad, engine, onEngineChange }: Props) {
  const [query, setQuery] = useState(() => sessionStorage.getItem(draftKey) ?? '');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    sessionStorage.removeItem(draftKey);
    const current = browser.tabs.getCurrent();
    const onCommand = (message: unknown) => {
      if (!message || typeof message !== 'object' || !('command' in message) ||
          message.command !== 'focus-search' || !('tabId' in message)) return;
      void current.then(tab => {
        const input = inputRef.current;
        if (!input || tab?.id == null || tab.id !== message.tabId || document.hidden) return;
        // Chrome may still own the keyboard even if activeElement is the input.
        input.focus();
        if (document.hasFocus()) return;
        sessionStorage.setItem(draftKey, input.value);
        void navigateToSearch(tab.id, focusOnLoad).catch(error => {
          sessionStorage.removeItem(draftKey);
          console.error('OpenDial could not switch focus', error);
        });
      });
    };
    browser.runtime.onMessage.addListener(onCommand);
    return () => browser.runtime.onMessage.removeListener(onCommand);
  }, [focusOnLoad]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const cycleEngine = (backward: boolean) => {
    const index = ENGINES.findIndex((item) => item.id === engine);
    const offset = backward ? -1 : 1;
    const next = ENGINES[(index + offset + ENGINES.length) % ENGINES.length];
    if (next) onEngineChange(next.id);
  };

  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointer);
    return () => window.removeEventListener('mousedown', onPointer);
  }, []);

  return (
    <form
      ref={rootRef}
      className="search-pill"
      onSubmit={(event) => {
        event.preventDefault();
        void submitSearch(engine, query);
      }}
    >
      <div className="engine-wrap">
        <button
          type="button"
          className="engine-btn"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {engineLabel(engine)}
          <span className="chevron" aria-hidden>
            ▾
          </span>
        </button>
        {open && (
          <ul className="engine-menu" role="listbox">
            {ENGINES.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={item.id === engine ? 'active' : undefined}
                  onClick={() => {
                    onEngineChange(item.id);
                    setOpen(false);
                    inputRef.current?.focus();
                  }}
                >
                  {item.label}
                  {item.id === engine ? <span className="check">✓</span> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <input
        ref={inputRef}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Tab' || event.metaKey || event.ctrlKey || event.altKey) {
            return;
          }
          event.preventDefault(); // keep Tab from leaving the field
          cycleEngine(event.shiftKey);
        }}
        placeholder="Search the web…"
        aria-label="Search"
        autoComplete="off"
        autoFocus={focusOnLoad}
      />
      {!open && <FocusTip input={inputRef} />}
    </form>
  );
}
