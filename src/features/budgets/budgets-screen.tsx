import { useState } from 'react';

import { MoneyInput, Field, PickerField } from '@/components/ui/fields';
import { CategorySheet } from '@/components/pickers';
import { Button, IconButton } from '@/components/ui/button';
import { Card, EmptyState, Screen } from '@/components/ui/layout';
import { Press } from '@/components/ui/press';
import { Segmented } from '@/components/ui/segmented';
import { Sheet } from '@/components/ui/sheet';
import { deleteBudget, listBudgets, saveBudget } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { useHue } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { mutate, useApp } from '@/store/app';
import { askConfirm, showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import type { Budget, BudgetPeriod } from '@/types/models';
import { newId } from '@/utils/id';

import { BudgetRow } from './budget-row';

const PERIODS: BudgetPeriod[] = ['daily', 'weekly', 'monthly'];

function BudgetForm({ budget, onClose }: { budget: Budget | null; onClose: () => void }) {
  const { t, categoryName } = useI18n();
  const { categories, categoryById } = useCatalog();
  const hue = useHue();
  const [period, setPeriod] = useState<BudgetPeriod>(budget?.period ?? 'monthly');
  const [categoryId, setCategoryId] = useState<string | null>(budget?.categoryId ?? null);
  const [limit, setLimit] = useState<number | null>(budget?.limitMinor ?? null);
  const [picking, setPicking] = useState(false);
  const category = categoryId ? categoryById.get(categoryId) : null;

  const save = async () => {
    if (!limit) return;
    try {
      await mutate((db) => saveBudget(db, { id: budget?.id ?? newId(), period, categoryId, limitMinor: limit }));
      onClose();
    } catch {
      showToast(t('save_failed'), { tone: 'error' });
    }
  };
  const remove = async () => {
    onClose();
    if (budget && (await askConfirm({ title: t('delete_budget_q'), body: t('delete_budget_body'), confirmLabel: t('delete') }))) {
      await mutate((db) => deleteBudget(db, budget.id));
    }
  };

  return (
    <>
      <Field label={t('limit')}>
        <MoneyInput label={t('limit')} initial={limit} onChange={setLimit} autoFocus={!budget} />
      </Field>
      <Field label={t('period')}>
        <Segmented value={period} onChange={setPeriod} options={PERIODS.map((value) => ({ value, label: t(value) }))} />
      </Field>
      <Field label={t('applies_to')}>
        <PickerField icon={category?.icon ?? 'shapes'} iconColor={category ? hue(category.color) : undefined} value={category ? categoryName(category) : t('all_spending')} onPress={() => setPicking(true)} />
      </Field>
      <Button label={t('save')} disabled={!limit} onPress={() => void save()} />
      {budget ? <Button kind="danger" label={t('delete')} onPress={() => void remove()} /> : null}
      <CategorySheet open={picking} onClose={() => setPicking(false)} title={t('applies_to')} noneLabel={t('all_spending')} categories={categories.filter((c) => c.kind === 'expense')} selected={categoryId} onSelect={setCategoryId} />
    </>
  );
}

export function BudgetsScreen() {
  const { t } = useI18n();
  const today = useToday();
  const weekStart = useApp((s) => s.settings.weekStart);
  const budgets = useQuery(`budgets:${today}:${weekStart}`, (db) => listBudgets(db, today, weekStart));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [formKey, setFormKey] = useState(0);
  const show = (budget: Budget | null) => {
    setEditing(budget);
    setFormKey((k) => k + 1);
    setOpen(true);
  };
  return (
    <>
      <Screen title={t('budgets')} gap={space.md} actions={<IconButton icon="add" label={t('add_budget')} onPress={() => show(null)} />}>
        {budgets?.map((b) => (
          <Press key={b.id} shrink={0.985} onPress={() => show(b)}>
            <Card><BudgetRow budget={b} /></Card>
          </Press>
        ))}
        {budgets?.length === 0 ? <EmptyState icon="piggy" title={t('budget_empty')} body={t('budget_empty_hint')} action={{ label: t('add_budget'), onPress: () => show(null) }} /> : null}
      </Screen>
      <Sheet open={open} onClose={() => setOpen(false)} title={t(editing ? 'edit_budget' : 'add_budget')}>
        <BudgetForm key={formKey} budget={editing} onClose={() => setOpen(false)} />
      </Sheet>
    </>
  );
}
