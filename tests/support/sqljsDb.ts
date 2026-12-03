import initSqlJs, { type BindParams, type Database } from 'sql.js';
import type { Db } from '../../src/db/db';
import { runMigrations } from '../../src/db/migrations';

let SQL: Awaited<ReturnType<typeof initSqlJs>> | null = null;

/** Test adapter implementing Db over sql.js (D5). */
export function wrap(raw: Database): Db {
  const self: Db = {
    async exec(sql) {
      raw.exec(sql);
    },
    async run(sql, params) {
      raw.run(sql, (params ?? []) as BindParams);
      return { changes: raw.getRowsModified() };
    },
    async all<T>(sql: string, params?: unknown[]) {
      const stmt = raw.prepare(sql);
      try {
        stmt.bind((params ?? []) as BindParams);
        const rows: T[] = [];
        while (stmt.step()) rows.push(stmt.getAsObject() as T);
        return rows;
      } finally {
        stmt.free();
      }
    },
    async first<T>(sql: string, params?: unknown[]) {
      const rows = await self.all<T>(sql, params);
      return rows[0] ?? null;
    },
  };
  return self;
}

/** Fresh in-memory database with the schema applied. */
export async function freshDb(): Promise<Db> {
  SQL ??= await initSqlJs();
  const db = wrap(new SQL.Database());
  await runMigrations(db);
  return db;
}
