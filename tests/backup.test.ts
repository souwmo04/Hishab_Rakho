import { describe, expect, it } from 'vitest';

import { mergeSnapshot, parseSnapshot, takeSnapshot } from '@/database/backup';
import { migrate } from '@/database/migrations';
import * as repo from '@/database/repositories';
import { seed } from '@/database/seed';

import { openDb, tx } from './helpers';

async function phone() {
  const db = openDb();
  await migrate(db);
  await seed(db, 'student', ['cash']);
  return db;
}

async function usedPhone() {
  const db = await phone();
  const [wallet] = await repo.listWallets(db);
  await repo.saveWallet(db, { ...wallet, openingMinor: 500_000 });
  const [bus] = await repo.listCategories(db);
  await repo.saveCategory(db, { ...bus, name: 'Rickshaw', presetKey: null });
  await repo.saveTransaction(db, tx({ id: 'a', walletId: wallet.id, categoryId: bus.id, amountMinor: 1000 }));
  await repo.saveDebt(db, { id: 'd', direction: 'lent', person: 'Rahim', amountMinor: 200_000, walletId: wallet.id, occurredAt: 5, localDate: '2026-12-01', dueDate: null, reason: null, note: null });
  await repo.addRepayment(db, { id: 'r', debtId: 'd', amountMinor: 50_000, walletId: wallet.id, occurredAt: 6, localDate: '2026-12-02', note: null });
  await repo.saveBudget(db, { id: 'b', period: 'monthly', categoryId: null, limitMinor: 900 });
  return db;
}
const viaFile = async (db: Awaited<ReturnType<typeof phone>>) => parseSnapshot(JSON.parse(JSON.stringify(await takeSnapshot(db))));

describe('backup and restore', () => {
  it('restores everything on a new phone, including customised presets', async () => {
    const old = await usedPhone();
    const fresh = await phone();
    const report = await mergeSnapshot(fresh, await viaFile(old));
    expect(report).toMatchObject({ conflicts: 0, skipped: 0 });
    expect(await takeSnapshot(fresh)).toEqual(await takeSnapshot(old));
    expect(await repo.availableBalance(fresh)).toBe(await repo.availableBalance(old));
  });
  it('never duplicates when the same backup is restored again', async () => {
    const db = await usedPhone();
    const file = await viaFile(db);
    const report = await mergeSnapshot(db, file);
    expect(report).toMatchObject({ added: 0, conflicts: 0, skipped: 0 });
    expect(await viaFile(db)).toEqual(file);
  });
  it('keeps phone records on conflict unless told otherwise, and dry run writes nothing', async () => {
    const db = await usedPhone();
    const file = await viaFile(db);
    const mine = (await repo.getTransaction(db, 'a'))!;
    await repo.saveTransaction(db, { ...mine, amountMinor: 7777 });
    await repo.saveTransaction(db, tx({ id: 'only-here', walletId: mine.walletId }));
    expect(await mergeSnapshot(db, file)).toMatchObject({ conflicts: 1, added: 0 });
    expect((await repo.getTransaction(db, 'a'))!.amountMinor).toBe(7777);
    await mergeSnapshot(db, file, { policy: 'use_backup', dryRun: true });
    expect((await repo.getTransaction(db, 'a'))!.amountMinor).toBe(7777);
    await mergeSnapshot(db, file, { policy: 'use_backup' });
    expect((await repo.getTransaction(db, 'a'))!.amountMinor).toBe(1000);
    expect(await repo.getTransaction(db, 'only-here')).not.toBeNull();
  });
  it('skips rows that break rules and rejects malformed files', async () => {
    const file = await viaFile(await usedPhone());
    file.repayments.push({ ...file.repayments[0], id: 'r2', amount_minor: 999_999 });
    file.transactions.push({ ...file.transactions[0], id: 'z', wallet_id: 'ghost' });
    expect((await mergeSnapshot(await phone(), file)).skipped).toBe(2);
    for (const bad of [null, 5, { wallets: 'x' }, { wallets: [{}] }, { wallets: [{ id: 'a', name: {} }] }]) {
      expect(() => parseSnapshot(bad)).toThrow('backup_invalid');
    }
  });
});
