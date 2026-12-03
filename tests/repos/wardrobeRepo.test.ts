import { describe, expect, it } from 'vitest';
import { createWardrobeRepo } from '../../src/repos/wardrobeRepo';
import { runMigrations, SCHEMA_VERSION } from '../../src/db/migrations';
import { freshDb } from '../support/sqljsDb';

const insertSql = `INSERT INTO clothing_items
  (id, image_file, category, name, min_temp_c, max_temp_c, rain_suitable, layer_type, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

describe('schema (A2.1, A2.2)', () => {
  it('migrations are idempotent and set user_version', async () => {
    const db = await freshDb();
    await runMigrations(db);
    expect((await db.first<{ user_version: number }>('PRAGMA user_version'))?.user_version).toBe(SCHEMA_VERSION);
  });
  it('rejects an unknown category', async () => {
    const db = await freshDb();
    await expect(db.run(insertSql, ['a', 'a.jpg', 'hat', null, 0, 10, 0, null, 1])).rejects.toThrow(/CHECK/);
  });
  it('rejects an outer layer without layer_type and a top with one', async () => {
    const db = await freshDb();
    await expect(db.run(insertSql, ['a', 'a.jpg', 'outer_layer', null, 0, 10, 0, null, 1])).rejects.toThrow(/CHECK/);
    await expect(db.run(insertSql, ['b', 'b.jpg', 'top', null, 0, 10, 0, 'sweater', 1])).rejects.toThrow(/CHECK/);
  });
  it('rejects min > max and values out of range', async () => {
    const db = await freshDb();
    await expect(db.run(insertSql, ['a', 'a.jpg', 'top', null, 20, 10, 0, null, 1])).rejects.toThrow(/CHECK/);
    await expect(db.run(insertSql, ['b', 'b.jpg', 'top', null, -31, 10, 0, null, 1])).rejects.toThrow(/CHECK/);
  });
  it('round-trips an item', async () => {
    const repo = createWardrobeRepo(await freshDb());
    const item = {
      id: 'x',
      imageFile: 'x.jpg',
      category: 'outer_layer' as const,
      name: 'Bunda',
      minTempC: -5,
      maxTempC: 12,
      rainSuitable: true,
      layerType: 'jacket' as const,
      createdAt: 42,
    };
    await repo.insert(item);
    expect(await repo.get('x')).toEqual(item);
  });
});
