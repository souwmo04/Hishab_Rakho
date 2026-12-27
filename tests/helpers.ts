import { DatabaseSync } from 'node:sqlite';

import { createTx, type Db, type SqlValue } from '@/database/db';
import { migrate } from '@/database/migrations';
import { saveWallet } from '@/database/repositories';
import type { Transaction, Wallet } from '@/types/models';

export function openDb(path = ':memory:'): Db & { close(): void } {
  const native = new DatabaseSync(path);
  native.exec('PRAGMA foreign_keys = ON');
  const exec = async (sql: string) => native.exec(sql);
  return {
    exec,
    run: async (sql, params: SqlValue[] = []) => ({ changes: Number(native.prepare(sql).run(...params).changes) }),
    all: async <T>(sql: string, params: SqlValue[] = []) => native.prepare(sql).all(...params) as T[],
    get: async <T>(sql: string, params: SqlValue[] = []) => (native.prepare(sql).get(...params) as T) ?? null,
    tx: createTx(exec),
    close: () => native.close(),
  };
}

export async function freshDb() {
  const db = openDb();
  await migrate(db);
  await saveWallet(db, wallet('cash', 100_000));
  await saveWallet(db, wallet('bkash', 0));
  return db;
}

export const wallet = (id: string, openingMinor = 0): Wallet => ({
  id, name: id, presetKey: null, type: 'cash', icon: 'banknote', color: 'jade', openingMinor, sortOrder: 0, archived: false,
});

let n = 0;
export const tx = (over: Partial<Transaction> = {}): Transaction => ({
  id: `t${++n}`, kind: 'expense', amountMinor: 1000, walletId: 'cash', categoryId: null, occurredAt: 1_700_000_000_000 + n,
  localDate: '2026-12-27', description: null, note: null, ...over,
});
