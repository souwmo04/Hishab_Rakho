import type { Debt, DebtDirection, DebtStatus, DebtWithProgress, LocalDate, Repayment } from '@/types/models';

import type { Db } from '../db';
import { clean, toModel, toModels } from '../rows';

const WITH_REPAID = `SELECT d.*, (SELECT ifnull(sum(r.amount_minor), 0) FROM repayments r WHERE r.debt_id = d.id) AS repaid_minor FROM debts d`;

export function debtStatus(amountMinor: number, repaidMinor: number, dueDate: LocalDate | null, today: LocalDate): DebtStatus {
  if (repaidMinor >= amountMinor) return 'settled';
  if (dueDate && dueDate < today) return 'overdue';
  return repaidMinor > 0 ? 'partial' : 'open';
}

function withProgress(row: object, today: LocalDate): DebtWithProgress {
  const debt = toModel<Debt & { repaidMinor: number }>(row);
  return {
    ...debt,
    outstandingMinor: debt.amountMinor - debt.repaidMinor,
    status: debtStatus(debt.amountMinor, debt.repaidMinor, debt.dueDate, today),
  };
}

export async function listDebts(db: Db, direction: DebtDirection, today: LocalDate): Promise<DebtWithProgress[]> {
  const rows = await db.all<object>(`${WITH_REPAID} WHERE d.direction = ? ORDER BY d.occurred_at DESC`, [direction]);
  const rank = { overdue: 0, partial: 1, open: 1, settled: 2 };
  return rows.map((row) => withProgress(row, today)).sort((a, b) => rank[a.status] - rank[b.status]);
}

export async function getDebt(db: Db, id: string, today: LocalDate): Promise<DebtWithProgress | null> {
  const row = await db.get<object>(`${WITH_REPAID} WHERE d.id = ?`, [id]);
  return row && withProgress(row, today);
}

export async function debtTotals(db: Db): Promise<{ lentMinor: number; borrowedMinor: number }> {
  const row = await db.get<object>(
    `SELECT ifnull(sum(CASE direction WHEN 'lent' THEN amount_minor - repaid END), 0) AS lent_minor,
            ifnull(sum(CASE direction WHEN 'borrowed' THEN amount_minor - repaid END), 0) AS borrowed_minor
     FROM (SELECT d.direction, d.amount_minor,
                  (SELECT ifnull(sum(r.amount_minor), 0) FROM repayments r WHERE r.debt_id = d.id) AS repaid FROM debts d)`,
  );
  return toModel(row!);
}

export async function knownPeople(db: Db): Promise<string[]> {
  const rows = await db.all<{ person: string }>('SELECT person FROM debts GROUP BY person ORDER BY max(occurred_at) DESC LIMIT 12');
  return rows.map((r) => r.person);
}

export async function saveDebt(db: Db, d: Debt, now = Date.now()): Promise<void> {
  await db.run(
    `INSERT INTO debts (id, direction, person, amount_minor, wallet_id, occurred_at, local_date, due_date, reason, note, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET direction=excluded.direction, person=excluded.person, amount_minor=excluded.amount_minor,
       wallet_id=excluded.wallet_id, occurred_at=excluded.occurred_at, local_date=excluded.local_date, due_date=excluded.due_date,
       reason=excluded.reason, note=excluded.note, updated_at=excluded.updated_at`,
    [d.id, d.direction, d.person.trim(), d.amountMinor, d.walletId, d.occurredAt, d.localDate, d.dueDate, clean(d.reason), clean(d.note), now],
  );
}

export async function deleteDebt(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM debts WHERE id = ?', [id]);
}

export async function listRepayments(db: Db, debtId: string): Promise<Repayment[]> {
  return toModels(await db.all('SELECT * FROM repayments WHERE debt_id = ? ORDER BY occurred_at DESC, id', [debtId]));
}

/** The database rejects a repayment larger than the outstanding amount (`repayment_exceeds_debt`). */
export async function addRepayment(db: Db, r: Repayment, now = Date.now()): Promise<void> {
  await db.run(
    `INSERT INTO repayments (id, debt_id, amount_minor, wallet_id, occurred_at, local_date, note, updated_at) VALUES (?,?,?,?,?,?,?,?)`,
    [r.id, r.debtId, r.amountMinor, r.walletId, r.occurredAt, r.localDate, clean(r.note), now],
  );
}

export async function deleteRepayment(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM repayments WHERE id = ?', [id]);
}
