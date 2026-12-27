import type { ActivityItem, LocalDate, Transaction } from '@/types/models';

import type { Db, SqlValue } from '../db';
import { clean, toModel, toModels } from '../rows';

export async function getTransaction(db: Db, id: string): Promise<Transaction | null> {
  const row = await db.get<object>('SELECT * FROM transactions WHERE id = ?', [id]);
  return row && toModel(row);
}

/**
 * Insert or update by id. The entry screen creates the id when it opens, so saving
 * twice (double tap, retry) can only ever produce one record.
 */
export async function saveTransaction(db: Db, t: Transaction, now = Date.now()): Promise<void> {
  await db.run(
    `INSERT INTO transactions (id, kind, amount_minor, wallet_id, category_id, occurred_at, local_date, description, note, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, amount_minor=excluded.amount_minor, wallet_id=excluded.wallet_id,
       category_id=excluded.category_id, occurred_at=excluded.occurred_at, local_date=excluded.local_date,
       description=excluded.description, note=excluded.note, updated_at=excluded.updated_at`,
    [t.id, t.kind, t.amountMinor, t.walletId, t.categoryId, t.occurredAt, t.localDate, clean(t.description), clean(t.note), now],
  );
}

export async function deleteTransaction(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM transactions WHERE id = ?', [id]);
}

export type ActivityKindFilter = 'all' | 'expense' | 'income' | 'transfer' | 'debt';

export interface ActivityFilter {
  search?: string;
  /** Category ids whose translated names match the search text (names of presets live outside SQL). */
  searchCategoryIds?: string[];
  kind?: ActivityKindFilter;
  /** `none` selects uncategorised transactions. */
  categoryId?: string | 'none' | null;
  walletId?: string | null;
  from?: LocalDate | null;
  to?: LocalDate | null;
  limit?: number;
  offset?: number;
}

function activityWhere(f: ActivityFilter): { sql: string; params: SqlValue[] } {
  const parts: string[] = [];
  const params: SqlValue[] = [];
  const add = (sql: string, ...values: SqlValue[]) => {
    parts.push(sql);
    params.push(...values);
  };
  if (f.kind === 'debt') add(`source IN ('debt','repayment')`);
  else if (f.kind && f.kind !== 'all') add('kind = ?', f.kind);
  if (f.categoryId === 'none') add(`source = 'transaction' AND category_id IS NULL`);
  else if (f.categoryId) add('category_id = ?', f.categoryId);
  if (f.walletId) add('(wallet_id = ? OR to_wallet_id = ?)', f.walletId, f.walletId);
  if (f.from) add('local_date >= ?', f.from);
  if (f.to) add('local_date <= ?', f.to);
  const search = f.search?.trim();
  if (search) {
    const like = `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const ids = f.searchCategoryIds ?? [];
    const byCategory = ids.length ? ` OR category_id IN (${ids.map(() => '?').join(',')})` : '';
    add(`(description LIKE ? ESCAPE '\\' OR note LIKE ? ESCAPE '\\' OR person LIKE ? ESCAPE '\\'${byCategory})`, like, like, like, ...ids);
  }
  return { sql: parts.length ? `WHERE ${parts.join(' AND ')}` : '', params };
}

export async function listActivity(db: Db, filter: ActivityFilter = {}): Promise<ActivityItem[]> {
  const { sql, params } = activityWhere(filter);
  return toModels(
    await db.all(`SELECT * FROM activity ${sql} ORDER BY local_date DESC, occurred_at DESC, id LIMIT ? OFFSET ?`, [
      ...params,
      filter.limit ?? 50,
      filter.offset ?? 0,
    ]),
  );
}

export interface ActivitySummary {
  count: number;
  expenseMinor: number;
  incomeMinor: number;
}

export async function summarizeActivity(db: Db, filter: ActivityFilter = {}): Promise<ActivitySummary> {
  const { sql, params } = activityWhere(filter);
  const row = await db.get<object>(
    `SELECT count(*) AS count,
            ifnull(sum(CASE WHEN kind = 'expense' THEN amount_minor END), 0) AS expense_minor,
            ifnull(sum(CASE WHEN kind = 'income'  THEN amount_minor END), 0) AS income_minor
     FROM activity ${sql}`,
    params,
  );
  return toModel(row!);
}
