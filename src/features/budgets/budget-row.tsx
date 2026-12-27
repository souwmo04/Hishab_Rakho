import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Stitches } from '@/components/ui/stitches';
import { Txt } from '@/components/ui/txt';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useColors, useHue } from '@/hooks/use-theme';
import { space } from '@/theme/tokens';
import type { BudgetWithSpend } from '@/types/models';

export function BudgetRow({ budget }: { budget: BudgetWithSpend }) {
  const { t, money, num, categoryName } = useI18n();
  const { categoryById } = useCatalog();
  const colors = useColors();
  const hue = useHue();
  const category = budget.categoryId ? categoryById.get(budget.categoryId) : null;
  const left = budget.limitMinor - budget.spentMinor;
  const ratio = budget.spentMinor / budget.limitMinor;
  const status = left >= 0 ? t('left_of', { left: money(left), limit: money(budget.limitMinor) }) : t('over_by', { amount: money(-left), limit: money(budget.limitMinor) });
  const name = category ? categoryName(category) : t('all_spending');
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Icon name={category?.icon ?? 'shapes'} size={19} color={category ? hue(category.color) : colors.ink} />
        <Txt numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Txt>
        <Txt variant="meta" tone="inkMuted" style={{ flex: 1 }}>{t(budget.period)}</Txt>
        <Txt variant="label" tabular tone={ratio > 1 ? 'danger' : 'ink'}>{num(Math.round(ratio * 100))}%</Txt>
      </View>
      <Stitches ratio={ratio} label={`${name}: ${status}`} />
      <Txt variant="meta" tone={left < 0 ? 'danger' : 'inkMuted'}>{status}</Txt>
    </View>
  );
}
