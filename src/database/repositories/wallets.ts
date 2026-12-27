import type { Transfer, Wallet, WalletWithBalance } from '@/types/models';

import type { Db } from '../db';
import { clean, toModel, toModels } from '../rows';

const BALANCE = `SELECT w.*, (SELECT ifnull(sum(l.delta_minor), 0) FROM ledger l WHERE l.wallet_id = w.id) AS balance_minor FROM wallets w`;

export async function listWallets(db: Db, includeArchived = false): Promise<WalletWithBalance[]> {
  return toModels(await db.all(`${BALANCE} ${includeArchived ? '' : 'WHERE w.archived = 0'} ORDER BY w.archived, w.sort_order, w.id`));
}

export async function getWallet(db: Db, id: string): Promise<WalletWithBalance | null> {
  const row = await db.get<object>(`${BALANCE} WHERE w.id = ?`, [id]);
  return row && toModel(row);
}

export async function saveWallet(db: Db, w: Wallet, now = Date.now()): Promise<void> {
  await db.run(
    `INSERT INTO wallets (id, name, preset_key, type, icon, color, opening_minor, sort_order, archived, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, preset_key=excluded.preset_key, type=excluded.type, icon=excluded.icon,
       color=excluded.color, opening_minor=excluded.opening_minor, sort_order=excluded.sort_order,
       archived=excluded.archived, updated_at=excluded.updated_at`,
    [w.id, clean(w.name), w.presetKey, w.type, w.icon, w.color, w.openingMinor, w.sortOrder, w.archived ? 1 : 0, now],
  );
}

/** How many records point at this wallet. A wallet in use can be archived but not deleted. */
export async function walletUsage(db: Db, id: string): Promise<number> {
  const row = await db.get<{ n: number }>(`SELECT count(*) AS n FROM ledger WHERE wallet_id = ? AND source <> 'opening'`, [id]);
  return row?.n ?? 0;
}

export async function deleteWallet(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM wallets WHERE id = ?', [id]);
}

export async function getTransfer(db: Db, id: string): Promise<Transfer | null> {
  const row = await db.get<object>('SELECT * FROM wallet_transfers WHERE id = ?', [id]);
  return row && toModel(row);
}

export async function saveTransfer(db: Db, t: Transfer, now = Date.now()): Promise<void> {
  await db.run(
    `INSERT INTO wallet_transfers (id, from_wallet_id, to_wallet_id, amount_minor, occurred_at, local_date, note, updated_at)
     VALUES (?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET from_wallet_id=excluded.from_wallet_id, to_wallet_id=excluded.to_wallet_id,
       amount_minor=excluded.amount_minor, occurred_at=excluded.occurred_at, local_date=excluded.local_date,
       note=excluded.note, updated_at=excluded.updated_at`,
    [t.id, t.fromWalletId, t.toWalletId, t.amountMinor, t.occurredAt, t.localDate, clean(t.note), now],
  );
}

export async function deleteTransfer(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM wallet_transfers WHERE id = ?', [id]);
}
