import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { countRecords, eraseRecords, mergeSnapshot, takeSnapshot } from '@/database/backup';
import { migrate } from '@/database/migrations';
import * as repo from '@/database/repositories';
import { seed } from '@/database/seed';
import { inspectBackup, openBackup, type BackupCrypto } from '@/services/backup/envelope';
import { pushToAccount, type AccountState, type CloudStore } from '@/services/backup/sync';

import { freshDb, openDb, tx, wallet } from './helpers';

const unused = async () => {
  throw new Error('account copies have no password');
};
const crypto: BackupCrypto = {
  sha256Hex: async (text) => createHash('sha256').update(text).digest('hex'),
  randomHex: unused, deriveKeyHex: unused, encrypt: unused, decrypt: unused,
};

function memoryCloud() {
  const files: { id: string; device: string; content: string }[] = [];
  const cloud: CloudStore = {
    latest: async () => files.at(-1) ?? null,
    read: async (id) => files.find((f) => f.id === id)!.content,
    save: async (content, device) => {
      files.push({ id: `f${files.length + 1}`, device, content });
      return files.at(-1)!.id;
    },
  };
  return { files, cloud };
}
const signedIn = (device: string): AccountState => ({ email: 'a@example.com', device, seen: null, hash: null, savedAt: null });

describe('saving to an account', () => {
  it('uploads changes only', async () => {
    const { files, cloud } = memoryCloud();
    const db = await freshDb();
    const first = await pushToAccount(db, cloud, signedIn('old'), crypto, 5);
    expect(first).toMatchObject({ result: 'saved', state: { seen: 'f1', savedAt: 5 } });
    expect((await pushToAccount(db, cloud, first.state, crypto)).result).toBe('same');
    await repo.saveTransaction(db, tx());
    expect((await pushToAccount(db, cloud, first.state, crypto)).result).toBe('saved');
    expect(files).toHaveLength(2);
  });

  it('brings everything back after the app was deleted, and never replaces the copy with an empty app', async () => {
    const { files, cloud } = memoryCloud();
    const old = await freshDb();
    await repo.saveTransaction(old, tx({ amountMinor: 12_345 }));
    await pushToAccount(old, cloud, signedIn('old'), crypto);

    const fresh = openDb();
    await migrate(fresh);
    await seed(fresh, 'student', ['cash']);
    const state = signedIn('new');
    expect((await pushToAccount(fresh, cloud, state, crypto)).result).toBe('other_copy');
    expect(files).toHaveLength(1);

    const reinstalled = openDb();
    await migrate(reinstalled);
    const copy = (await cloud.latest())!;
    await mergeSnapshot(reinstalled, await openBackup(await cloud.read(copy.id), null, crypto));
    expect(await takeSnapshot(reinstalled)).toEqual(await takeSnapshot(old));
    expect(await repo.availableBalance(reinstalled)).toBe(await repo.availableBalance(old));
    expect((await pushToAccount(reinstalled, cloud, { ...state, seen: copy.id }, crypto)).result).toBe('saved');
  });

  it('pauses when another phone saved in between, and recognises its own upload if the answer was lost', async () => {
    const { cloud } = memoryCloud();
    const db = await freshDb();
    const { state } = await pushToAccount(db, cloud, signedIn('mine'), crypto);
    await repo.saveTransaction(db, tx());
    await cloud.save('{}', 'mine');
    expect((await pushToAccount(db, cloud, state, crypto)).result).toBe('saved');
    await cloud.save('{}', 'other');
    await repo.saveTransaction(db, tx());
    expect((await pushToAccount(db, cloud, state, crypto)).result).toBe('other_copy');
  });

  it('does not store an app with no records', async () => {
    const { files, cloud } = memoryCloud();
    const db = openDb();
    await migrate(db);
    expect((await pushToAccount(db, cloud, signedIn('x'), crypto)).result).toBe('same');
    expect(files).toHaveLength(0);
  });

  it('carries the user name, and saves again when only the name changed', async () => {
    const { files, cloud } = memoryCloud();
    const db = await freshDb();
    const first = await pushToAccount(db, cloud, signedIn('a'), crypto, 1, 'Rahim');
    expect((await inspectBackup(files[0].content, crypto)).name).toBe('Rahim');
    expect((await pushToAccount(db, cloud, first.state, crypto, 2, 'Rahim')).result).toBe('same');
    expect((await pushToAccount(db, cloud, first.state, crypto, 3, 'Karim')).result).toBe('saved');
  });
});

describe('switching accounts', () => {
  it('empties every table so two people never see each other’s records', async () => {
    const db = await freshDb();
    await repo.saveTransaction(db, tx());
    await db.run("INSERT INTO debts (id, direction, person, amount_minor, wallet_id, occurred_at, local_date, updated_at) VALUES ('d','lent','Tania',500,'cash',1,'2026-12-27',1)");
    await db.run("INSERT INTO repayments (id, debt_id, amount_minor, wallet_id, occurred_at, local_date, updated_at) VALUES ('r','d',100,'cash',2,'2026-12-27',1)");
    await db.run("INSERT INTO settings (key, value) VALUES ('language', '\"bn\"')");
    await eraseRecords(db);
    expect(countRecords(await takeSnapshot(db))).toBe(0);
    expect(await repo.readSettings(db)).toEqual({ language: '"bn"' });
  });

  it('gives each account back exactly its own records', async () => {
    const mine = memoryCloud();
    const db = await freshDb();
    await repo.saveTransaction(db, tx({ amountMinor: 700 }));
    const before = await takeSnapshot(db);
    await pushToAccount(db, mine.cloud, signedIn('phone'), crypto);
    await eraseRecords(db);
    await repo.saveWallet(db, wallet('other'));
    await eraseRecords(db);
    const copy = (await mine.cloud.latest())!;
    await mergeSnapshot(db, await openBackup(await mine.cloud.read(copy.id), null, crypto));
    expect(await takeSnapshot(db)).toEqual(before);
  });
});
