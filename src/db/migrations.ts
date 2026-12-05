import type { Db } from './db';

/** DESIGN.md §4.1. Index = target user_version − 1. */
const MIGRATIONS: string[] = [
  `CREATE TABLE clothing_items (
     id            TEXT PRIMARY KEY,
     image_file    TEXT NOT NULL,
     category      TEXT NOT NULL CHECK (category IN ('top','bottom','outer_layer','shoes')),
     name          TEXT,
     min_temp_c    INTEGER NOT NULL CHECK (min_temp_c BETWEEN -30 AND 45),
     max_temp_c    INTEGER NOT NULL CHECK (max_temp_c BETWEEN -30 AND 45),
     rain_suitable INTEGER NOT NULL CHECK (rain_suitable IN (0,1)),
     layer_type    TEXT CHECK (layer_type IN ('sweater','jacket','coat')),
     created_at    INTEGER NOT NULL,
     CHECK (min_temp_c <= max_temp_c),
     CHECK ((category = 'outer_layer') = (layer_type IS NOT NULL))
   );
   CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

export async function runMigrations(db: Db): Promise<void> {
  const row = await db.first<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (let v = current; v < MIGRATIONS.length; v++) {
    await db.exec(MIGRATIONS[v]);
    await db.exec(`PRAGMA user_version = ${v + 1}`);
  }
}
