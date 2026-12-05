import { describe, expect, it } from 'vitest';
import fixture from '../fixtures/forecast-bratislava.json';
import { createWeatherService } from '../../src/services/weatherService';
import type { HttpGet } from '../../src/services/ports';
import { failingHttp, jsonHttp } from '../support/fakes';

const loc = { latitude: 48.1486, longitude: 17.1077, displayName: 'Bratislava', source: 'manual' as const };
const at1440 = Date.UTC(2026, 11, 3, 13, 40);

describe('weatherService (A7.1, A7.3)', () => {
  it('builds the §8.1 URL and returns the evaluated window', async () => {
    const http = jsonHttp(fixture);
    const r = await createWeatherService({ http }).fetchForecast(loc, at1440);
    expect(http.urls[0]).toBe(
      'https://api.open-meteo.com/v1/forecast?latitude=48.1486&longitude=17.1077' +
        '&hourly=temperature_2m,precipitation_probability,weather_code&timezone=auto&forecast_days=1',
    );
    if (!r.ok) throw new Error('expected ok');
    expect(r.forecast.locationName).toBe('Bratislava');
    expect(r.forecast.hours[0].time).toBe('2026-12-03T14:00');
    expect(r.forecast.utcOffsetSeconds).toBe(3600);
    expect(r.forecast.fetchedAt).toBe(at1440);
  });

  it('network exception → offline', async () => {
    expect(await createWeatherService({ http: failingHttp }).fetchForecast(loc, at1440)).toEqual({ ok: false, error: 'offline' });
  });

  it('timeout → offline', async () => {
    const hanging: HttpGet = (_url, signal) =>
      new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
    const r = await createWeatherService({ http: hanging, timeoutMs: 10 }).fetchForecast(loc, at1440);
    expect(r).toEqual({ ok: false, error: 'offline' });
  });

  it('HTTP 500 → bad_response', async () => {
    expect(await createWeatherService({ http: jsonHttp({}, 500) }).fetchForecast(loc, at1440)).toEqual({
      ok: false,
      error: 'bad_response',
    });
  });

  it('different array lengths → bad_response', async () => {
    const bad = structuredClone(fixture);
    bad.hourly.temperature_2m.pop();
    expect(await createWeatherService({ http: jsonHttp(bad) }).fetchForecast(loc, at1440)).toEqual({
      ok: false,
      error: 'bad_response',
    });
  });

  it('null temperature → bad_response', async () => {
    const bad = structuredClone(fixture) as { hourly: { temperature_2m: (number | null)[] } };
    bad.hourly.temperature_2m[14] = null;
    expect(await createWeatherService({ http: jsonHttp(bad) }).fetchForecast(loc, at1440)).toEqual({
      ok: false,
      error: 'bad_response',
    });
  });

  it('invalid JSON → bad_response', async () => {
    const http: HttpGet = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad'); } });
    expect(await createWeatherService({ http }).fetchForecast(loc, at1440)).toEqual({ ok: false, error: 'bad_response' });
  });
});
