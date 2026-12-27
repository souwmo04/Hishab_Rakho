import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card, Screen } from '@/components/ui/layout';
import { Press } from '@/components/ui/press';
import { Segmented } from '@/components/ui/segmented';
import { Txt } from '@/components/ui/txt';
import { reorderCategories } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useHue } from '@/hooks/use-theme';
import { mutate } from '@/store/app';
import { space } from '@/theme/tokens';
import type { EntryKind } from '@/types/models';

import { ReorderList } from './reorder-list';

export function CategoriesScreen() {
  const { t, categoryName, plainMoney } = useI18n();
  const hue = useHue();
  const router = useRouter();
  const { categories } = useCatalog();
  const [kind, setKind] = useState<EntryKind>('expense');
  const items = useMemo(() => categories.filter((c) => c.kind === kind), [categories, kind]);

  return (
    <Screen
      title={t('categories')}
      gap={space.lg}
      footer={<Button icon="add" label={t('add_category')} onPress={() => router.push({ pathname: '/category-form', params: { kind } })} />}>
      <Segmented value={kind} onChange={setKind} options={[{ value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }]} />
      <Txt variant="meta" tone="inkMuted">{t('reorder_hint')}</Txt>
      {items.length ? (
        <Card style={{ paddingVertical: space.xs, paddingLeft: space.lg, paddingRight: 0 }}>
          <ReorderList
            key={kind}
            items={items}
            label={categoryName}
            onReorder={(ids) => void mutate((db) => reorderCategories(db, ids))}
            renderItem={(category) => {
              const detail = [category.isShortcut ? t('quick_add') : '', category.defaultMinor ? plainMoney(category.defaultMinor) : ''].filter(Boolean).join(' · ');
              return (
                <Press
                  shrink={0.99}
                  onPress={() => router.push({ pathname: '/category-form', params: { id: category.id } })}
                  style={{ flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <Icon name={category.icon} color={hue(category.color)} />
                  <View style={{ flex: 1 }}>
                    <Txt numberOfLines={1}>{categoryName(category)}</Txt>
                    {detail ? <Txt variant="meta" tone="inkMuted" numberOfLines={1} style={{ fontSize: 13, lineHeight: 18 }}>{detail}</Txt> : null}
                  </View>
                </Press>
              );
            }}
          />
        </Card>
      ) : null}
    </Screen>
  );
}
