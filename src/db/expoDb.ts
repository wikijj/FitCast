import * as SQLite from 'expo-sqlite';
import type { SQLiteBindParams } from 'expo-sqlite';
import type { Db } from './db';

function bind(params?: unknown[]): SQLiteBindParams {
  return (params ?? []) as SQLiteBindParams;
}

/** Db over expo-sqlite. Only file in src/db allowed to import expo (D4). */
export async function openExpoDb(name = 'fitcast.db'): Promise<Db> {
  const conn = await SQLite.openDatabaseAsync(name);
  return {
    exec: (sql) => conn.execAsync(sql),
    run: async (sql, params) => {
      const r = await conn.runAsync(sql, bind(params));
      return { changes: r.changes };
    },
    all: <T>(sql: string, params?: unknown[]) => conn.getAllAsync<T>(sql, bind(params)),
    first: <T>(sql: string, params?: unknown[]) => conn.getFirstAsync<T>(sql, bind(params)),
  };
}
