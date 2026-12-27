import type { LocalDate } from '@/types/models';
import type { DateRange } from '@/utils/date';

import type { Db } from '../db';
import { toModel, toModels } from '../rows';

export interface Totals {
  expenseMinor: number;
  incomeMinor: number;
}

/** Transfers, debts and repayments live in other tables, so they can never count here. */
export async function totals(db: Db, range?: DateRange): Promise<Totals> {
  const row = await db.get<object>(
    `SELECT ifnull(sum(CASE kind WHEN 'expense' THEN amount_minor END), 0) AS expense_minor,
            ifnull(sum(CASE kind WHEN 'income'  THEN amount_minor END), 0) AS income_minor
     FROM transactions ${range ? 'WHERE local_date BETWEEN ? AND ?' : ''}`,
    range ? [range.from, range.to] : [],
  );
  return toModel(row!);
}

export async function availableBalance(db: Db): Promise<number> {
  const row = await db.get<{ balance: number }>(
    'SELECT ifnull(sum(l.delta_minor), 0) AS balance FROM ledger l JOIN wallets w ON w.id = l.wallet_id WHERE w.archived = 0',
  );
  return row?.balance ?? 0;
}

export async function dailyExpense(db: Db, range: DateRange): Promise<Map<LocalDate, number>> {
  const rows = await db.all<{ local_date: string; total: number }>(
    `SELECT local_date, sum(amount_minor) AS total FROM transactions
     WHERE kind = 'expense' AND local_date BETWEEN ? AND ? GROUP BY local_date`,
    [range.from, range.to],
  );
  return new Map(rows.map((r) => [r.local_date, r.total]));
}

export interface MonthTotals extends Totals {
  /** `YYYY-MM` */
  month: string;
}

export async function monthlyTotals(db: Db, range: DateRange): Promise<MonthTotals[]> {
  return toModels(
    await db.all(
      `SELECT substr(local_date, 1, 7) AS month,
              ifnull(sum(CASE kind WHEN 'expense' THEN amount_minor END), 0) AS expense_minor,
              ifnull(sum(CASE kind WHEN 'income'  THEN amount_minor END), 0) AS income_minor
       FROM transactions WHERE local_date BETWEEN ? AND ? GROUP BY month ORDER BY month`,
      [range.from, range.to],
    ),
  );
}

export interface CategoryTotal {
  categoryId: string | null;
  totalMinor: number;
  count: number;
}

export async function categoryTotals(db: Db, range: DateRange): Promise<CategoryTotal[]> {
  return toModels(
    await db.all(
      `SELECT category_id, sum(amount_minor) AS total_minor, count(*) AS count FROM transactions
       WHERE kind = 'expense' AND local_date BETWEEN ? AND ? GROUP BY category_id ORDER BY total_minor DESC`,
      [range.from, range.to],
    ),
  );
}
