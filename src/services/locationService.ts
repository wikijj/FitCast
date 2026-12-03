import { GEOCODING_URL } from '../config';
import type { LocationSelection } from '../domain/types';
import type { Db } from '../db/db';
import { createSettingsRepo } from '../repos/settingsRepo';
import { getWithTimeout } from './http';
import type { HttpGet } from './ports';

const KEY = 'location';

export type SearchResult = { ok: true; results: LocationSelection[] } | { ok: false };

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** §8.2 – geocoding response → selections; anything unusable is skipped. */
export function parseGeocoding(body: unknown): LocationSelection[] {
  if (typeof body !== 'object' || body === null) return [];
  const results = (body as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];
  const out: LocationSelection[] = [];
  for (const r of results) {
    if (typeof r !== 'object' || r === null) continue;
    const { name, latitude, longitude, admin1, country } = r as Record<string, unknown>;
    if (typeof name !== 'string' || !isNum(latitude) || !isNum(longitude)) continue;
    const parts = [name, admin1, country].filter((p): p is string => typeof p === 'string' && p.length > 0);
    out.push({ latitude, longitude, displayName: parts.join(', '), source: 'manual' });
  }
  return out;
}

function isLocation(v: unknown): v is LocationSelection {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  return isNum(o.latitude) && isNum(o.longitude) && typeof o.displayName === 'string' && (o.source === 'gps' || o.source === 'manual');
}

export function createLocationService(deps: { db: Db; http: HttpGet; timeoutMs?: number }) {
  const settings = createSettingsRepo(deps.db);
  return {
    async searchCity(name: string): Promise<SearchResult> {
      const q = name.trim();
      if (q.length < 2) return { ok: true, results: [] };
      const url = `${GEOCODING_URL}?name=${encodeURIComponent(q)}&count=5&language=sk&format=json`;
      try {
        const res = await getWithTimeout(deps.http, url, deps.timeoutMs);
        if (!res.ok) return { ok: false };
        return { ok: true, results: parseGeocoding(await res.json()) };
      } catch {
        return { ok: false };
      }
    },
    async load(): Promise<LocationSelection | null> {
      const raw = await settings.get(KEY);
      if (!raw) return null;
      try {
        const v: unknown = JSON.parse(raw);
        return isLocation(v) ? v : null;
      } catch {
        return null;
      }
    },
    async save(loc: LocationSelection): Promise<void> {
      await settings.set(KEY, JSON.stringify(loc));
    },
  };
}

export type LocationService = ReturnType<typeof createLocationService>;
