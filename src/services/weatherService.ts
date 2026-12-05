import { FORECAST_URL } from '../config';
import { parseForecastResponse, remainingHoursOfToday } from '../domain/forecast';
import type { Forecast, LocationSelection } from '../domain/types';
import { getWithTimeout } from './http';
import type { HttpGet } from './ports';

export type WeatherError = 'offline' | 'bad_response';
export type WeatherResult = { ok: true; forecast: Forecast } | { ok: false; error: WeatherError };

export function forecastUrl(loc: Pick<LocationSelection, 'latitude' | 'longitude'>): string {
  const q = [
    `latitude=${loc.latitude.toFixed(4)}`,
    `longitude=${loc.longitude.toFixed(4)}`,
    'hourly=temperature_2m,precipitation_probability,weather_code',
    'timezone=auto',
    'forecast_days=1',
  ].join('&');
  return `${FORECAST_URL}?${q}`;
}

export function createWeatherService(deps: { http: HttpGet; timeoutMs?: number }) {
  return {
    /** §8.1, §8.3 – only hours of the evaluated window (D8) are returned. */
    async fetchForecast(loc: LocationSelection, nowMs: number): Promise<WeatherResult> {
      let res;
      try {
        res = await getWithTimeout(deps.http, forecastUrl(loc), deps.timeoutMs);
      } catch {
        return { ok: false, error: 'offline' };
      }
      if (!res.ok) return { ok: false, error: 'bad_response' };
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        return { ok: false, error: 'bad_response' };
      }
      const parsed = parseForecastResponse(body);
      if (!parsed) return { ok: false, error: 'bad_response' };
      return {
        ok: true,
        forecast: {
          locationName: loc.displayName,
          utcOffsetSeconds: parsed.utcOffsetSeconds,
          fetchedAt: nowMs,
          hours: remainingHoursOfToday(parsed, nowMs),
        },
      };
    },
  };
}

export type WeatherService = ReturnType<typeof createWeatherService>;
