import { describe, expect, it } from 'vitest';
import geocoding from '../fixtures/geocoding-zilina.json';
import { createLocationService } from '../../src/services/locationService';
import { failingHttp, jsonHttp } from '../support/fakes';
import { freshDb } from '../support/sqljsDb';

describe('locationService', () => {
  it('A6.2 two results → two display names, URL encoded', async () => {
    const http = jsonHttp(geocoding);
    const svc = createLocationService({ db: await freshDb(), http });
    const r = await svc.searchCity(' Žilina ');
    expect(r).toEqual({
      ok: true,
      results: [
        { latitude: 49.22315, longitude: 18.73941, displayName: 'Žilina, Žilinský kraj, Slovensko', source: 'manual' },
        { latitude: 48.35, longitude: 18.32, displayName: 'Žilina, Slovensko', source: 'manual' },
      ],
    });
    expect(http.urls[0]).toContain('name=%C5%BDilina&count=5&language=sk');
  });

  it('A6.2 response without results → empty list', async () => {
    const svc = createLocationService({ db: await freshDb(), http: jsonHttp({ generationtime_ms: 0.4 }) });
    expect(await svc.searchCity('xqzw')).toEqual({ ok: true, results: [] });
  });

  it('A6.2 input shorter than 2 chars is not sent', async () => {
    const http = jsonHttp(geocoding);
    const svc = createLocationService({ db: await freshDb(), http });
    expect(await svc.searchCity(' a ')).toEqual({ ok: true, results: [] });
    expect(http.urls).toEqual([]);
  });

  it('network failure → ok false', async () => {
    const svc = createLocationService({ db: await freshDb(), http: failingHttp });
    expect(await svc.searchCity('Nitra')).toEqual({ ok: false });
  });

  it('A6.3 saved location survives a new service instance', async () => {
    const db = await freshDb();
    const loc = { latitude: 48.1, longitude: 17.1, displayName: 'Moja poloha', source: 'gps' as const };
    await createLocationService({ db, http: failingHttp }).save(loc);
    expect(await createLocationService({ db, http: failingHttp }).load()).toEqual(loc);
  });

  it('corrupted stored value → null', async () => {
    const db = await freshDb();
    await db.run("INSERT INTO settings (key, value) VALUES ('location', '{oops')");
    expect(await createLocationService({ db, http: failingHttp }).load()).toBeNull();
  });
});
