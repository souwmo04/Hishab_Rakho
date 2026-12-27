import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { MIGRATIONS, migrate } from '@/database/migrations';
import * as repo from '@/database/repositories';
import { seed } from '@/database/seed';
import type { Category, Debt } from '@/types/models';

import { freshDb, openDb, tx, wallet } from './helpers';

const DAY = { from: '2026-12-27', to: '2026-12-27' };
const balance = async (db: Awaited<ReturnType<typeof freshDb>>, id: string) => (await repo.getWallet(db, id))!.balanceMinor;
const category = (id: string): Category => ({
  id, kind: 'expense', name: id, presetKey: null, icon: 'bus', color: 'azure', isShortcut: false, defaultMinor: null, sortOrder: 0, archived: false,
});
const debt = (over: Partial<Debt> = {}): Debt => ({
  id: 'd1', direction: 'lent', person: 'Rahim', amountMinor: 200_000, walletId: 'cash', occurredAt: 1, localDate: '2026-12-01',
  dueDate: null, reason: null, note: null, ...over,
});
const repay = (id: string, amountMinor: number, walletId: string | null = 'cash') => ({
  id, debtId: 'd1', amountMinor, walletId, occurredAt: 2, localDate: '2026-12-02', note: null,
});

describe('transactions and balances', () => {
  it('records, edits and deletes with correct derived balances', async () => {
    const db = await freshDb();
    const t = tx({ amountMinor: 1000 });
    await repo.saveTransaction(db, t);
    expect(await balance(db, 'cash')).toBe(99_000);
    await repo.saveTransaction(db, { ...t, amountMinor: 2500, walletId: 'bkash' });
    expect(await balance(db, 'cash')).toBe(100_000);
    expect(await balance(db, 'bkash')).toBe(-2500);
    await repo.saveTransaction(db, { ...t, kind: 'income', amountMinor: 700 });
    expect(await repo.totals(db, DAY)).toEqual({ expenseMinor: 0, incomeMinor: 700 });
    await repo.deleteTransaction(db, t.id);
    expect(await repo.availableBalance(db)).toBe(100_000);
  });
  it('saving the same entry twice creates one record', async () => {
    const db = await freshDb();
    const t = tx();
    await Promise.all([repo.saveTransaction(db, t), repo.saveTransaction(db, t)]);
    expect((await repo.listActivity(db)).length).toBe(1);
  });
  it('rejects fractional, zero and negative amounts', async () => {
    const db = await freshDb();
    for (const amountMinor of [0, -5, 10.5]) await expect(repo.saveTransaction(db, tx({ amountMinor }))).rejects.toThrow();
  });
  it('moves money between wallets without touching income or expense', async () => {
    const db = await freshDb();
    await repo.saveTransfer(db, { id: 'x', fromWalletId: 'cash', toWalletId: 'bkash', amountMinor: 40_000, occurredAt: 1, localDate: DAY.from, note: null });
    expect(await balance(db, 'cash')).toBe(60_000);
    expect(await balance(db, 'bkash')).toBe(40_000);
    expect(await repo.availableBalance(db)).toBe(100_000);
    expect(await repo.totals(db)).toEqual({ expenseMinor: 0, incomeMinor: 0 });
    await expect(repo.saveTransfer(db, { id: 'y', fromWalletId: 'cash', toWalletId: 'cash', amountMinor: 1, occurredAt: 1, localDate: DAY.from, note: null })).rejects.toThrow();
  });
  it('protects wallets in use and keeps transactions when a category is deleted', async () => {
    const db = await freshDb();
    await repo.saveCategory(db, category('bus'));
    await repo.saveCategory(db, category('food'));
    const a = tx({ categoryId: 'bus' });
    await repo.saveTransaction(db, a);
    expect(await repo.walletUsage(db, 'cash')).toBe(1);
    await expect(repo.deleteWallet(db, 'cash')).rejects.toThrow();
    await repo.deleteCategory(db, 'bus', 'food');
    expect((await repo.getTransaction(db, a.id))!.categoryId).toBe('food');
    await repo.deleteCategory(db, 'food');
    expect((await repo.getTransaction(db, a.id))!.categoryId).toBeNull();
  });
});

describe('debts', () => {
  it('tracks partial repayment and settlement (Rahim: 2,000 − 500 = 1,500)', async () => {
    const db = await freshDb();
    await repo.saveWallet(db, wallet('cash', 500_000));
    await repo.saveDebt(db, debt());
    expect(await balance(db, 'cash')).toBe(300_000);
    await repo.addRepayment(db, repay('r1', 50_000));
    let d = (await repo.getDebt(db, 'd1', DAY.from))!;
    expect([d.outstandingMinor, d.status]).toEqual([150_000, 'partial']);
    expect(await repo.debtTotals(db)).toEqual({ lentMinor: 150_000, borrowedMinor: 0 });
    await expect(repo.addRepayment(db, repay('r2', 150_001))).rejects.toThrow('repayment_exceeds_debt');
    await repo.addRepayment(db, repay('r2', 150_000));
    d = (await repo.getDebt(db, 'd1', DAY.from))!;
    expect([d.outstandingMinor, d.status]).toEqual([0, 'settled']);
    expect(await balance(db, 'cash')).toBe(500_000);
    expect(await repo.totals(db)).toEqual({ expenseMinor: 0, incomeMinor: 0 });
    await expect(repo.saveDebt(db, debt({ amountMinor: 100 }))).rejects.toThrow('debt_below_repaid');
    await repo.deleteDebt(db, 'd1');
    expect(await repo.listRepayments(db, 'd1')).toEqual([]);
    expect(await balance(db, 'cash')).toBe(500_000);
  });
  it('handles borrowing, wallet-less debts and overdue status', async () => {
    const db = await freshDb();
    await repo.saveDebt(db, debt({ direction: 'borrowed', dueDate: '2026-12-20' }));
    expect(await balance(db, 'cash')).toBe(300_000);
    await repo.addRepayment(db, repay('r1', 50_000));
    expect(await balance(db, 'cash')).toBe(250_000);
    expect((await repo.getDebt(db, 'd1', DAY.from))!.status).toBe('overdue');
    await repo.saveDebt(db, debt({ id: 'd2', walletId: null }));
    expect(await balance(db, 'cash')).toBe(250_000);
  });
});

describe('budgets, analytics and history', () => {
  it('computes budget spend per scope and keeps one budget per scope', async () => {
    const db = await freshDb();
    await repo.saveCategory(db, category('bus'));
    await repo.saveTransaction(db, tx({ categoryId: 'bus', amountMinor: 300 }));
    await repo.saveTransaction(db, tx({ amountMinor: 200, localDate: '2026-12-02' }));
    await repo.saveTransaction(db, tx({ kind: 'income', amountMinor: 9999 }));
    await repo.saveBudget(db, { id: 'b1', period: 'monthly', categoryId: null, limitMinor: 1000 });
    await repo.saveBudget(db, { id: 'b2', period: 'monthly', categoryId: null, limitMinor: 2000 });
    await repo.saveBudget(db, { id: 'b3', period: 'daily', categoryId: 'bus', limitMinor: 100 });
    const list = await repo.listBudgets(db, DAY.from, 0);
    expect(list.map((b) => [b.id, b.spentMinor])).toEqual([['b2', 500], ['b3', 300]]);
  });
  it('aggregates by day, month and category', async () => {
    const db = await freshDb();
    await repo.saveCategory(db, category('bus'));
    await repo.saveTransaction(db, tx({ categoryId: 'bus', amountMinor: 300 }));
    await repo.saveTransaction(db, tx({ amountMinor: 200 }));
    await repo.saveTransaction(db, tx({ amountMinor: 50, localDate: '2026-11-30' }));
    const range = { from: '2026-11-01', to: '2026-12-31' };
    expect((await repo.dailyExpense(db, range)).get('2026-12-27')).toBe(500);
    expect((await repo.monthlyTotals(db, range)).map((m) => [m.month, m.expenseMinor])).toEqual([['2026-11', 50], ['2026-12', 500]]);
    expect((await repo.categoryTotals(db, range)).map((c) => [c.categoryId, c.totalMinor])).toEqual([['bus', 300], [null, 250]]);
  });
  it('searches and filters, treating % and _ literally', async () => {
    const db = await freshDb();
    await repo.saveCategory(db, category('bus'));
    await repo.saveTransaction(db, tx({ description: '100% juice', categoryId: 'bus' }));
    await repo.saveTransaction(db, tx({ note: 'রিকশা ভাড়া', walletId: 'bkash' }));
    await repo.saveDebt(db, debt());
    const count = async (f: repo.ActivityFilter) => (await repo.listActivity(db, f)).length;
    expect(await count({ search: '%' })).toBe(1);
    expect(await count({ search: 'রিকশা' })).toBe(1);
    expect(await count({ search: 'rahim' })).toBe(1);
    expect(await count({ search: 'zzz', searchCategoryIds: ['bus'] })).toBe(1);
    expect(await count({ categoryId: 'none' })).toBe(1);
    expect(await count({ walletId: 'bkash' })).toBe(1);
    expect(await count({ kind: 'debt' })).toBe(1);
    expect(await count({ from: '2026-12-02' })).toBe(2);
    expect((await repo.summarizeActivity(db)).expenseMinor).toBe(2000);
  });
});

describe('storage', () => {
  it('persists across close and reopen, and migrates once', async () => {
    const path = join(tmpdir(), `hishab-${process.pid}-${Date.now()}.db`);
    let db = openDb(path);
    await migrate(db);
    await seed(db, 'student', ['cash']);
    await repo.saveTransaction(db, tx({ walletId: 'wallet-cash', categoryId: 'preset-transport' }));
    db.close();
    db = openDb(path);
    await migrate(db);
    expect((await repo.listActivity(db)).length).toBe(1);
    expect((await repo.listCategories(db)).length).toBeGreaterThan(8);
    await expect(migrate(db, [])).rejects.toThrow('database_newer_than_app');
    db.close();
    rmSync(path);
  });
  it('rolls a failed migration back completely', async () => {
    const db = openDb();
    await expect(migrate(db, [...MIGRATIONS, 'CREATE TABLE extra (id TEXT); SELECT nope;'])).rejects.toThrow();
    expect(await db.get('PRAGMA user_version')).toEqual({ user_version: 1 });
    expect(await db.get(`SELECT name FROM sqlite_master WHERE name = 'extra'`)).toBeNull();
  });
  it('queues concurrent transactions and recovers after a failure', async () => {
    const db = await freshDb();
    const results = await Promise.allSettled([
      db.tx(async () => { await repo.saveTransaction(db, tx()); throw new Error('boom'); }),
      db.tx(async () => repo.saveTransaction(db, tx())),
    ]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'fulfilled']);
    expect((await repo.listActivity(db)).length).toBe(1);
  });
});
