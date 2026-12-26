// Gear menu for page chrome that is not edited in place.
//
// closed, forecast day count. Layout: greeting size and dial tile size
// (CSS variables on `<html>`). Backup: export/import JSON of dials and
// settings (not weather cache, logo catalogs, or calculator history).
//
// Click-outside and Escape close the menu. Import replaces stored settings
// in place; a bad file alerts and leaves the current data alone.
import { useEffect, useRef, useState } from 'react';
import { downloadBackup, exportBackup, importBackup } from '@/src/lib/backup';
import {
  useVerticalBookmarks,
  useSearchFirst,
  useDialSize,
  useForecastDays,
  useGreetingSize,
  useSearchSize,
  useShowCalculator,
  useShowClock,
  useShowRecentlyClosed,
  useShowTop10,
  useShowWeather,
} from '@/src/lib/storage';
import type { BackupPayload } from '@/src/types';
import {
  MAX_DIAL_SIZE,
  MAX_FORECAST_DAYS,
  MAX_GREETING_SIZE,
  MAX_SEARCH_SIZE,
  MIN_DIAL_SIZE,
  MIN_FORECAST_DAYS,
  MIN_GREETING_SIZE,
  MIN_SEARCH_SIZE,
} from '@/src/types';

export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const [vertical, setVertical] = useVerticalBookmarks();
  const [searchFirst, setSearchFirst] = useSearchFirst();
  const [dialSize, setDialSize] = useDialSize();
  const [greetingSize, setGreetingSize] = useGreetingSize();
  const [searchSize, setSearchSize] = useSearchSize();
  const [showClock, setShowClock] = useShowClock();
  const [showWeather, setShowWeather] = useShowWeather();
  const [forecastDays, setForecastDays] = useForecastDays();
  const [showTop10, setShowTop10] = useShowTop10();
  const [showRecentlyClosed, setShowRecentlyClosed] = useShowRecentlyClosed();
  const [showCalculator, setShowCalculator] = useShowCalculator();
  const fileRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="settings-wrap" ref={wrapRef}>
      <button
        type="button"
        className="icon-btn"
        onClick={() => setOpen((value) => !value)}
        title="Settings"
        aria-label="Settings"
      >
        <svg viewBox="-1 -1 26 26" fill="none" aria-hidden>
          <path
            d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="12"
            cy="12"
            r="3"
            stroke="currentColor"
            strokeWidth="1.75"
          />
        </svg>
      </button>
      {open ? (
        <div className="settings-menu">
          <section className="settings-group">
            <p className="settings-heading">New tab focus</p>
            <div className="seg focus-options" role="group" aria-label="New tab focus">
              <button type="button" aria-pressed={!searchFirst}
                className={!searchFirst ? 'is-on' : ''} onClick={() => setSearchFirst(false)}>
                Address bar
              </button>
              <button type="button" aria-pressed={searchFirst}
                className={searchFirst ? 'is-on' : ''} onClick={() => setSearchFirst(true)}>
                OpenDial search
              </button>
            </div>
          </section>
          <section className="settings-group">
            <p className="settings-heading">Widgets</p>
            <SwitchRow
              label="Clock"
              on={showClock}
              onToggle={() => setShowClock(!showClock)}
            />
            <SwitchRow
              label="Weather"
              on={showWeather}
              onToggle={() => setShowWeather(!showWeather)}
            />
            <SwitchRow
              label="Calculator"
              on={showCalculator}
              onToggle={() => setShowCalculator(!showCalculator)}
            />
            <SwitchRow
              label="Top 10"
              on={showTop10}
              onToggle={() => setShowTop10(!showTop10)}
            />
            <SwitchRow
              label="Recently closed"
              on={showRecentlyClosed}
              onToggle={() => setShowRecentlyClosed(!showRecentlyClosed)}
            />
            <div className={`seg-block${showWeather ? '' : ' is-disabled'}`}>
              <div className="seg-label">
                <span>Forecast</span>
                <span className="size-hint">
                  {forecastDays === 0 ? 'Today only' : `Next ${forecastDays} days`}
                </span>
              </div>
              <div className="seg" role="radiogroup" aria-label="Forecast days">
                {Array.from({ length: MAX_FORECAST_DAYS - MIN_FORECAST_DAYS + 1 }, (_, index) => {
                  const days = MIN_FORECAST_DAYS + index;
                  return (
                    <button
                      key={days}
                      type="button"
                      role="radio"
                      aria-checked={forecastDays === days}
                      className={forecastDays === days ? 'is-on' : ''}
                      disabled={!showWeather}
                      onClick={() => setForecastDays(days)}
                    >
                      {days === 0 ? 'Today' : days}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
          <section className="settings-group">
            <p className="settings-heading">Layout</p>
            <div className="size-row">
              <span className="seg-label">Bookmark navigation</span>
              <div className="seg bookmark-options" role="group" aria-label="Bookmark navigation">
                <button type="button" aria-pressed={!vertical} className={!vertical ? 'is-on' : ''}
                  onClick={() => setVertical(false)}>Horizontal pages</button>
                <button type="button" aria-pressed={vertical} className={vertical ? 'is-on' : ''}
                  onClick={() => setVertical(true)}>Vertical scroll</button>
              </div>
            </div>
            <label className="size-row">
              <span className="seg-label">
                Greeting size
                <span className="size-hint">{greetingSize}px</span>
              </span>
              <input
                type="range"
                min={MIN_GREETING_SIZE}
                max={MAX_GREETING_SIZE}
                value={greetingSize}
                onChange={(event) => setGreetingSize(Number(event.target.value))}
              />
            </label>
            <label className="size-row">
              <span className="seg-label">
                Search bar size
                <span className="size-hint">{searchSize}%</span>
              </span>
              <input
                type="range"
                step={5}
                min={MIN_SEARCH_SIZE}
                max={MAX_SEARCH_SIZE}
                value={searchSize}
                onChange={(event) => setSearchSize(Number(event.target.value))}
              />
            </label>
            <label className="size-row">
              <span className="seg-label">
                Tile size
                <span className="size-hint">{dialSize}px</span>
              </span>
              <input
                type="range"
                min={MIN_DIAL_SIZE}
                max={MAX_DIAL_SIZE}
                value={dialSize}
                onChange={(event) => setDialSize(Number(event.target.value))}
              />
            </label>
          </section>
          <section className="settings-group">
            <p className="settings-heading">Backup</p>
            <button
              type="button"
              className="menu-action"
              onClick={async () => {
                const payload = await exportBackup();
                downloadBackup(payload);
                setOpen(false);
              }}
            >
              Export backup
            </button>
            <button type="button" className="menu-action" onClick={() => fileRef.current?.click()}>
              Import backup
            </button>
          </section>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              try {
                const parsed = JSON.parse(await file.text()) as BackupPayload;
                await importBackup(parsed);
                setOpen(false);
              } catch {
                window.alert('That file is not a valid OpenDial backup.');
              }
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

function SwitchRow({
  label,
  on,
  onToggle,
}: {
  label: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="switch-row">
      <span>{label}</span>
      <button
        type="button"
        className={`switch${on ? ' is-on' : ''}`}
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={onToggle}
      >
        <span className="switch-knob" />
      </button>
    </div>
  );
}
