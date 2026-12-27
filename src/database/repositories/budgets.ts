import type { Budget, BudgetWithSpend, LocalDate } from '@/types/models';
import { budgetRange, type WeekStart } from '@/utils/date';

import type { Db } from '../db';
import { toModels } from '../rows';

export async function listBudgets(db: Db, today: LocalDate, weekStart: WeekStart): Promise<BudgetWithSpend[]> {
  const budgets = toModels<Budget>(
    await db.all(`SELECT id, period, category_id, limit_minor FROM budgets
                  ORDER BY category_id IS NOT NULL, CASE period WHEN 'daily' THEN 0 WHEN 'weekly' THEN 1 ELSE 2 END, id`),
  );
  return Promise.all(
    budgets.map(async (budget) => {
      const { from, to } = budgetRange(budget.period, today, weekStart);
      const row = await db.get<{ spent: number }>(
        `SELECT ifnull(sum(amount_minor), 0) AS spent FROM transactions
         WHERE kind = 'expense' AND local_date BETWEEN ? AND ? AND (? IS NULL OR category_id = ?)`,
        [from, to, budget.categoryId, budget.categoryId],
      );
      return { ...budget, spentMinor: row?.spent ?? 0 };
    }),
  );
}

/** One budget per period and category: setting it again replaces the limit. */
export async function saveBudget(db: Db, b: Budget, now = Date.now()): Promise<void> {
  await db.tx(async () => {
    await db.run(`DELETE FROM budgets WHERE id = ? OR (period = ? AND ifnull(category_id,'') = ifnull(?,''))`, [b.id, b.period, b.categoryId]);
    await db.run('INSERT INTO budgets (id, period, category_id, limit_minor, updated_at) VALUES (?,?,?,?,?)', [
      b.id, b.period, b.categoryId, b.limitMinor, now,
    ]);
  });
}

export async function deleteBudget(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM budgets WHERE id = ?', [id]);
}
