import type { Db } from '../db/db';

export function createSettingsRepo(db: Db) {
  return {
    async get(key: string): Promise<string | null> {
      const r = await db.first<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
      return r?.value ?? null;
    },
    async set(key: string, value: string): Promise<void> {
      await db.run(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, value],
      );
    },
  };
}

export type SettingsRepo = ReturnType<typeof createSettingsRepo>;
