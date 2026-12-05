import { describe, expect, it } from 'vitest';
import fixture from '../fixtures/forecast-bratislava.json';
import {
  currentHours,
  formatDayPart,
  localNow,
  parseForecastResponse,
  remainingHoursOfToday,
  summarizeDayParts,
} from '../../src/domain/forecast';
import { weatherCodeLabel } from '../../src/domain/labels';

// Bratislava in December is UTC+1: local 14:40 = 13:40 UTC.
const at = (localH: number, localM: number) => Date.UTC(2026, 11, 3, localH - 1, localM);

const parsed = parseForecastResponse(fixture)!;

describe('P1 parseForecastResponse', () => {
  it('parses the fixture, null probability/code become 0', () => {
    expect(parsed.utcOffsetSeconds).toBe(3600);
    expect(parsed.hours).toHaveLength(24);
    expect(parsed.hours[19].precipitationProbability).toBe(0);
    expect(parsed.hours[0].weatherCode).toBe(0);
    expect(parsed.hours[13]).toEqual({
      time: '2026-12-03T13:00',
      hour: 13,
      temperatureC: 13.4,
      precipitationProbability: 0,
      weatherCode: 3,
    });
  });
  it('rejects arrays of different length', () => {
    const bad = structuredClone(fixture);
    bad.hourly.weather_code.pop();
    expect(parseForecastResponse(bad)).toBeNull();
  });
  it('rejects null temperature', () => {
    const bad = structuredClone(fixture) as { hourly: { temperature_2m: (number | null)[] } };
    bad.hourly.temperature_2m[5] = null;
    expect(parseForecastResponse(bad)).toBeNull();
  });
  it('rejects missing hourly, missing offset and garbage', () => {
    expect(parseForecastResponse({ utc_offset_seconds: 0 })).toBeNull();
    expect(parseForecastResponse({ hourly: fixture.hourly })).toBeNull();
    expect(parseForecastResponse('<html>')).toBeNull();
    expect(parseForecastResponse(null)).toBeNull();
  });
  it('rejects a bad time format', () => {
    const bad = structuredClone(fixture);
    bad.hourly.time[3] = '03:00';
    expect(parseForecastResponse(bad)).toBeNull();
  });
});

describe('P2/P3 remaining hours (A7.1, D8)', () => {
  it('14:40 → 14:00 … 23:00', () => {
    const h = remainingHoursOfToday(parsed, at(14, 40));
    expect(h[0].time).toBe('2026-12-03T14:00');
    expect(h.at(-1)!.time).toBe('2026-12-03T23:00');
    expect(h).toHaveLength(10);
  });
  it('02:30 → starts at 06:00', () => {
    const h = remainingHoursOfToday(parsed, at(2, 30));
    expect(h[0].hour).toBe(6);
    expect(h).toHaveLength(18);
  });
  it('23:10 → only 23:00', () => {
    const h = remainingHoursOfToday(parsed, at(23, 10));
    expect(h.map((x) => x.hour)).toEqual([23]);
  });
  it('uses the location offset, not the phone time zone', () => {
    // 23:30 UTC on Dec 3 is already 00:30 on Dec 4 in Bratislava → nothing left of Dec 3.
    expect(localNow(Date.UTC(2026, 11, 3, 23, 30), 3600)).toEqual({ date: '2026-12-04', hour: 0 });
    expect(remainingHoursOfToday(parsed, Date.UTC(2026, 11, 3, 23, 30))).toEqual([]);
  });
});

describe('P7 currentHours (A7.1, D13)', () => {
  const loaded = {
    locationName: 'Bratislava',
    utcOffsetSeconds: parsed.utcOffsetSeconds,
    fetchedAt: at(14, 40),
    hours: remainingHoursOfToday(parsed, at(14, 40)),
  };
  it('forecast loaded at 14:40, used at 18:10 → starts at 18:00', () => {
    const h = currentHours(loaded, at(18, 10));
    expect(h[0].time).toBe('2026-12-03T18:00');
    expect(h.at(-1)!.time).toBe('2026-12-03T23:00');
  });
  it('forecast loaded at 14:40, used at 00:30 the next day → empty', () => {
    expect(currentHours(loaded, at(24, 30))).toEqual([]);
  });
  it('used right after loading → unchanged window', () => {
    expect(currentHours(loaded, at(14, 40))).toEqual(loaded.hours);
  });
});

describe('P5 day part summary (A7.2)', () => {
  it('afternoon and evening from 14:40', () => {
    const s = summarizeDayParts(remainingHoursOfToday(parsed, at(14, 40)));
    expect(s.map(formatDayPart)).toEqual(['Popoludní 8–13 °C', 'Večer 2–6 °C']);
  });
  it('morning from 02:30', () => {
    const s = summarizeDayParts(remainingHoursOfToday(parsed, at(2, 30)));
    expect(formatDayPart(s[0])).toBe('Ráno 2–11 °C');
  });
});

describe('P6 weather codes', () => {
  it.each([
    [0, 'Jasno'],
    [2, 'Polojasno'],
    [3, 'Zamračené'],
    [48, 'Hmla'],
    [53, 'Mrholenie'],
    [61, 'Dážď'],
    [75, 'Sneh'],
    [81, 'Prehánky'],
    [86, 'Snehové prehánky'],
    [95, 'Búrka'],
    [42, '–'],
  ])('%i → %s', (code, label) => {
    expect(weatherCodeLabel(code)).toBe(label);
  });
});
