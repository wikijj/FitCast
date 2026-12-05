import { DAY_START_HOUR } from '../config';
import type { Forecast, WeatherHour } from './types';

export interface ParsedForecast {
  utcOffsetSeconds: number;
  hours: WeatherHour[]; // all hours of the response, not yet windowed
}

const TIME_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}):\d{2}$/;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** P1 – validate an Open-Meteo forecast response. Returns null when invalid. */
export function parseForecastResponse(body: unknown): ParsedForecast | null {
  if (!isObject(body) || !isFiniteNumber(body.utc_offset_seconds) || !isObject(body.hourly)) return null;
  const h = body.hourly;
  const time = h.time;
  const temp = h.temperature_2m;
  const prob = h.precipitation_probability;
  const code = h.weather_code;
  if (!Array.isArray(time) || !Array.isArray(temp) || !Array.isArray(prob) || !Array.isArray(code)) return null;
  const n = time.length;
  if (temp.length !== n || prob.length !== n || code.length !== n) return null;

  const hours: WeatherHour[] = [];
  for (let i = 0; i < n; i++) {
    const t = time[i];
    if (typeof t !== 'string') return null;
    const m = TIME_RE.exec(t);
    if (!m) return null;
    if (!isFiniteNumber(temp[i])) return null;
    const p = prob[i] === null ? 0 : prob[i];
    const c = code[i] === null ? 0 : code[i];
    if (!isFiniteNumber(p) || !isFiniteNumber(c)) return null;
    hours.push({
      time: t,
      hour: Number(m[2]),
      temperatureC: temp[i] as number,
      precipitationProbability: p,
      weatherCode: c,
    });
  }
  return { utcOffsetSeconds: body.utc_offset_seconds, hours };
}

/** P2 – the location's local date and hour at `nowMs`. */
export function localNow(nowMs: number, utcOffsetSeconds: number): { date: string; hour: number } {
  const d = new Date(nowMs + utcOffsetSeconds * 1000);
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  const da = String(d.getUTCDate()).padStart(2, '0');
  return { date: `${y}-${mo}-${da}`, hour: d.getUTCHours() };
}

/** P3 / D8 – hours of today from max(current hour, DAY_START_HOUR) to 23:00. */
export function remainingHoursOfToday(
  parsed: { utcOffsetSeconds: number; hours: WeatherHour[] },
  nowMs: number,
): WeatherHour[] {
  const { date, hour } = localNow(nowMs, parsed.utcOffsetSeconds);
  const from = Math.max(hour, DAY_START_HOUR);
  return parsed.hours.filter((h) => h.time.startsWith(date) && h.hour >= from);
}

/** P7 – evaluated hours trimmed again at the time of use; empty once the local day has changed. */
export function currentHours(forecast: Pick<Forecast, 'utcOffsetSeconds' | 'hours'>, nowMs: number): WeatherHour[] {
  return remainingHoursOfToday(forecast, nowMs);
}

export type DayPart = 'morning' | 'afternoon' | 'evening';

export const DAY_PARTS: readonly DayPart[] = ['morning', 'afternoon', 'evening'];

export const DAY_PART_LABEL: Record<DayPart, string> = {
  morning: 'Ráno',
  afternoon: 'Popoludní',
  evening: 'Večer',
};

/** D9 – which part of the day an hour belongs to (hours before 06:00 count as morning). */
export function dayPartOf(hour: number): DayPart {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export interface DayPartSummary {
  part: DayPart;
  minC: number;
  maxC: number;
}

/** P5 – min/max rounded temperature for every day part that has hours. */
export function summarizeDayParts(hours: WeatherHour[]): DayPartSummary[] {
  const out: DayPartSummary[] = [];
  for (const part of DAY_PARTS) {
    const temps = hours.filter((h) => dayPartOf(h.hour) === part).map((h) => Math.round(h.temperatureC));
    if (temps.length > 0) out.push({ part, minC: Math.min(...temps), maxC: Math.max(...temps) });
  }
  return out;
}

export function formatDayPart(s: DayPartSummary): string {
  const range = s.minC === s.maxC ? `${s.minC}` : `${s.minC}–${s.maxC}`;
  return `${DAY_PART_LABEL[s.part]} ${range} °C`;
}
