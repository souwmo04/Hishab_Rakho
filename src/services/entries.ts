import {
  deleteTransaction, deleteTransfer, getTransaction, getTransfer, listBudgets, listCategories, saveTransaction, saveTransfer,
} from '@/database/repositories';
import { createI18n } from '@/hooks/use-i18n';
import { getDb, mutate, useApp } from '@/store/app';
import { guideSaw } from '@/store/guide';
import { showToast } from '@/store/toast';
import type { ActivityItem, Transaction, Transfer } from '@/types/models';
import { toLocalDate } from '@/utils/date';

import { haptic } from './haptics';

const i18n = () => createI18n(useApp.getState().settings);

/** Saves an expense or income and confirms it, or warns when a budget is close or passed. */
export async function recordTransaction(t: Transaction, isNew: boolean): Promise<void> {
  await mutate((db) => saveTransaction(db, t));
  haptic.success();
  guideSaw(isNew ? 'added' : 'changed', t.id);
  const { t: text, plainMoney } = i18n();
  if (t.kind === 'expense' && (await warnAboutBudgets(t))) return;
  showToast(isNew ? text(t.kind === 'expense' ? 'saved_expense' : 'saved_income', { amount: plainMoney(t.amountMinor) }) : text('saved_changes'));
}

async function warnAboutBudgets(t: Transaction): Promise<boolean> {
  const { budgetAlerts, weekStart } = useApp.getState().settings;
  const today = toLocalDate(new Date());
  if (!budgetAlerts || t.localDate > today) return false;
  const budgets = (await listBudgets(getDb(), today, weekStart)).filter((b) => b.categoryId === null || b.categoryId === t.categoryId);
  const worst = budgets.sort((a, b) => b.spentMinor / b.limitMinor - a.spentMinor / a.limitMinor)[0];
  if (!worst || worst.spentMinor < worst.limitMinor * 0.8) return false;
  const { t: text, plainMoney, categoryName } = i18n();
  const category = (await listCategories(getDb(), true)).find((c) => c.id === worst.categoryId);
  const name = category ? categoryName(category) : text(worst.period);
  const over = worst.spentMinor - worst.limitMinor;
  showToast(
    over > 0
      ? text('budget_over', { name, amount: plainMoney(over) })
      : text('budget_near', { name, percent: Math.round((worst.spentMinor / worst.limitMinor) * 100) }),
    { tone: 'warning' },
  );
  haptic.warning();
  return true;
}

export async function recordTransfer(transfer: Transfer, isNew: boolean): Promise<void> {
  await mutate((db) => saveTransfer(db, transfer));
  haptic.success();
  guideSaw(isNew ? 'added' : 'changed', transfer.id);
  const { t, plainMoney } = i18n();
  showToast(isNew ? t('saved_transfer', { amount: plainMoney(transfer.amountMinor) }) : t('saved_changes'));
}

/** Deletes at once and offers undo, which is quicker and safer than asking first. */
export async function deleteEntry(item: Pick<ActivityItem, 'id' | 'source'>): Promise<void> {
  const { t } = i18n();
  let restore: () => Promise<unknown>;
  if (item.source === 'transfer') {
    const transfer = await getTransfer(getDb(), item.id);
    if (!transfer) return;
    restore = () => mutate((db) => saveTransfer(db, transfer));
    await mutate((db) => deleteTransfer(db, item.id));
  } else {
    const transaction = await getTransaction(getDb(), item.id);
    if (!transaction) return;
    restore = () => mutate((db) => saveTransaction(db, transaction));
    await mutate((db) => deleteTransaction(db, item.id));
  }
  haptic.press();
  guideSaw('removed', item.id, restore);
  showToast(t('entry_deleted'), { action: { label: t('undo'), run: () => void restore() } });
}
