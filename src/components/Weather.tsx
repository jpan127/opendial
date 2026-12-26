// Weather pane in the left widget dock.
//
// Current temperature, condition, city, high/low, rain chance, UV, and US
// AQI from Open-Meteo (plus reverse-geocode for a place name). Optional
// forecast chips for the next 1–6 days (slider in Settings). Unit is
// stored from locale on first run (US → °F). Click the city name to type a
// city; an empty city goes back to GPS.
//
// Data is cached ~20 minutes. If location is denied and no city is set,
// the pane invites the user to set a city. Hidden when Weather is off.
import { useEffect, useState } from 'react';
import { WeatherGlyph } from '@/src/components/WeatherGlyph';
import type { TempUnit, WeatherCache } from '@/src/types';
import {
  aqiMeta,
  formatTemp,
  loadWeather,
  setWeatherCity,
  weatherLabel,
} from '@/src/lib/weather';

type Props = {
  unit: TempUnit;
  forecastDays: number;
};

export function Weather({ unit, forecastDays }: Props) {
  const [data, setData] = useState<WeatherCache | null>(null);
  const [editing, setEditing] = useState(false);
  const [city, setCity] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void loadWeather()
      .then(setData)
      .catch(() => setError('Set city'));
  }, []);

  if (editing) {
    return (
      <form
        className="weather-edit widget-no-drag"
        onSubmit={(event) => {
          event.preventDefault();
          void setWeatherCity(city)
            .then((next) => {
              setData(next);
              setEditing(false);
              setError('');
            })
            .catch(() => setError('City not found'));
        }}
      >
        <input
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="City"
          autoFocus
        />
        <button type="submit" className="text-btn">
          Save
        </button>
        <button type="button" className="text-btn" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </form>
    );
  }

  if (!data) {
    return (
      <button type="button" className="weather-main" onClick={() => setEditing(true)}>
        <span className="weather-city">{error || 'Weather'}</span>
      </button>
    );
  }

  const aqi = data.aqi != null ? aqiMeta(data.aqi) : null;
  // Only share approximate coordinates when the user follows the link.
  const forecastUrl = `https://weather.com/weather/today/l/${data.latitude.toFixed(2)},${data.longitude.toFixed(2)}`;
  const upcoming = (data.daily ?? []).slice(1, 1 + forecastDays);

  return (
    <div className="weather-pane">
      <div className="weather-top">
        <div className="weather-main">
          <WeatherGlyph code={data.weatherCode} />
          <span className="weather-copy">
            {/* Disable native link dragging so the dock can keep its pointer
                threshold and suppress navigation after a reorder. */}
            <a
              className="weather-temp-row weather-link"
              href={forecastUrl}
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              title={`Open The Weather Channel forecast for ${data.cityLabel} in a new tab`}
            >
              <span className="now-hero weather-temp">{formatTemp(data.temperatureC, unit)}</span>
              <span className="weather-cond">{weatherLabel(data.weatherCode)}</span>
              <span className="weather-external" aria-hidden="true">↗</span>
            </a>
            <button type="button" className="weather-city weather-location"
              onClick={() => setEditing(true)} title="Change city">
              {data.cityLabel} <span aria-hidden="true">✎</span>
            </button>
            <span className="weather-stats">
              <span>H {formatTemp(data.highC, unit)}</span>
              <span>L {formatTemp(data.lowC, unit)}</span>
              {data.precipChance != null && data.precipChance > 0 ? (
                <span>{Math.round(data.precipChance)}% rain</span>
              ) : null}
              {data.uvIndex != null ? <span>UV {Math.round(data.uvIndex)}</span> : null}
              {aqi && data.aqi != null ? (
                <span className={`aqi aqi-${aqi.tone}`}>
                  AQI {data.aqi} {aqi.label}
                </span>
              ) : null}
            </span>
          </span>
        </div>
      </div>
      {upcoming.length > 0 ? (
        <div className="forecast-row">
          {upcoming.map((day) => {
            const date = new Date(`${day.date}T12:00:00`); // noon avoids TZ shifting the weekday
            const name = new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date);
            return (
              <div key={day.date} className="forecast-day" title={weatherLabel(day.weatherCode)}>
                <span className="forecast-name">{name}</span>
                <WeatherGlyph code={day.weatherCode} className="weather-glyph forecast-glyph" />
                <span className="forecast-hi">{formatTemp(day.highC, unit)}</span>
                <span className="forecast-lo">{formatTemp(day.lowC, unit)}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
