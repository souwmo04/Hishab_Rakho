import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { ColorPicker, IconPicker } from '@/components/style-picker';
import { Button } from '@/components/ui/button';
import { Field, Input, MoneyInput, ToggleRow } from '@/components/ui/fields';
import { Screen } from '@/components/ui/layout';
import { categoryUsage, deleteCategory, saveCategory } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { mutate, getDb } from '@/store/app';
import { askConfirm, showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import type { Category, EntryKind } from '@/types/models';
import { newId } from '@/utils/id';

function CategoryForm({ category, kind }: { category: Category | null; kind: EntryKind }) {
  const { t, categoryName } = useI18n();
  const router = useRouter();
  const { categories } = useCatalog();
  const [id] = useState(() => category?.id ?? newId());
  const original = category ? categoryName(category) : '';
  const [name, setName] = useState(original);
  const [icon, setIcon] = useState(category?.icon ?? 'tag');
  const [color, setColor] = useState(category?.color ?? 'indigo');
  const [isShortcut, setShortcut] = useState(category?.isShortcut ?? false);
  const [defaultMinor, setDefault] = useState<number | null>(category?.defaultMinor ?? null);
  const [touched, setTouched] = useState(false);

  const save = async () => {
    setTouched(true);
    if (!name.trim()) return;
    // An unchanged preset name stays a preset, so it keeps following the app language.
    const keepsPreset = !!category?.presetKey && name.trim() === original;
    const last = Math.max(-1, ...categories.filter((c) => c.kind === kind).map((c) => c.sortOrder));
    try {
      await mutate((db) =>
        saveCategory(db, {
          id, kind, icon, color, isShortcut, defaultMinor: defaultMinor || null,
          name: keepsPreset ? null : name, presetKey: keepsPreset ? category.presetKey : null,
          sortOrder: category?.sortOrder ?? last + 1, archived: false,
        }),
      );
      router.back();
    } catch {
      showToast(t('save_failed'), { tone: 'error' });
    }
  };

  const remove = async () => {
    const n = await categoryUsage(getDb(), id);
    const ok = await askConfirm({ title: t('delete_category_q'), body: n ? t('delete_category_used', { n }) : t('delete_category_unused'), confirmLabel: t('delete') });
    if (!ok) return;
    await mutate((db) => deleteCategory(db, id));
    router.back();
  };

  return (
    <Screen title={t(category ? 'edit_category' : 'add_category')} gap={space.xl} footer={<Button label={t('save')} onPress={() => void save()} />}>
      <Field label={t('category_name')} error={touched && !name.trim() ? t('name_required') : null}>
        <Input value={name} onChangeText={setName} placeholder={t('category_name_hint')} maxLength={40} autoFocus={!category} />
      </Field>
      <Field label={`${t('default_amount')} (${t('optional')})`} hint={t('default_amount_hint')}>
        <MoneyInput label={t('default_amount')} initial={defaultMinor} onChange={setDefault} />
      </Field>
      {kind === 'expense' ? <ToggleRow label={t('shortcut')} value={isShortcut} onChange={setShortcut} /> : null}
      <Field label={t('color')}><ColorPicker value={color} onChange={setColor} /></Field>
      <Field label={t('icon')}><IconPicker value={icon} hueName={color} onChange={setIcon} /></Field>
      {category ? <Button kind="danger" label={t('delete')} onPress={() => void remove()} /> : null}
    </Screen>
  );
}

export function CategoryFormScreen() {
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: EntryKind }>();
  const { ready, categoryById } = useCatalog();
  if (!ready) return null;
  const category = categoryById.get(id ?? '') ?? null;
  // The key keeps the form's own state while the list behind it refreshes.
  return <CategoryForm key={id ?? 'new'} category={category} kind={category?.kind ?? kind ?? 'expense'} />;
}
