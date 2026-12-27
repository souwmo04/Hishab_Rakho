import { useState } from 'react';
import { View } from 'react-native';

import { Donut } from '@/components/charts/donut';
import { ShareBar } from '@/components/charts/grow-bar';
import { useCountUp } from '@/components/charts/use-grow';
import { Icon } from '@/components/ui/icon';
import { Card, Section } from '@/components/ui/layout';
import { Press } from '@/components/ui/press';
import { Txt } from '@/components/ui/txt';
import type { CategoryTotal } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useColors, useHue } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { space } from '@/theme/tokens';

/** The share in the middle of the ring, counting up while the ring is drawn. */
function Share({ percent }: { percent: number }) {
  const { num } = useI18n();
  const shown = useCountUp(percent);
  return <Txt variant="figure" allowFontScaling={false}>{percent > 0 && percent < 1 ? `<${num(1)}` : num(Math.round(shown))}%</Txt>;
}

/** More slices than this stop being readable; the rest are summed as "Other". */
const MAX_SLICES = 6;

export function CategoryBreakdown({ totals }: { totals: CategoryTotal[] }) {
  const { t, money, num, categoryName } = useI18n();
  const { categoryById } = useCatalog();
  const colors = useColors();
  const hue = useHue();
  const [selected, setSelected] = useState<string | null>(null);
  const sum = totals.reduce((n, c) => n + c.totalMinor, 0);

  const head = totals.length > MAX_SLICES ? totals.slice(0, MAX_SLICES - 1) : totals;
  const rest = totals.slice(head.length);
  const rows = head.map((c) => {
    const category = categoryById.get(c.categoryId ?? '');
    return { key: c.categoryId ?? 'none', name: categoryName(category), icon: category?.icon ?? 'uncategorized', color: hue(category?.color), value: c.totalMinor, count: c.count };
  });
  if (rest.length) {
    rows.push({ key: 'other', name: t('other'), icon: 'shapes', color: colors.stitchOff, value: rest.reduce((n, c) => n + c.totalMinor, 0), count: rest.reduce((n, c) => n + c.count, 0) });
  }
  const percent = (value: number) => {
    const p = (value / sum) * 100;
    return p > 0 && p < 1 ? `<${num(1)}%` : `${num(Math.round(p))}%`;
  };
  const focus = rows.find((r) => r.key === selected) ?? rows[0];

  return (
    <Section title={t('where_it_went')}>
      <Card style={{ gap: space.lg }}>
        <View style={{ alignItems: 'center' }}>
          <Donut size={208} slices={rows.map(({ key, value, color }) => ({ key, value, color }))} selected={selected}>
            <View style={{ alignItems: 'center', paddingHorizontal: 34 }}>
              <Share percent={(focus.value / sum) * 100} />
              <Txt variant="meta" tone="inkMuted" align="center" numberOfLines={2} allowFontScaling={false}>{focus.name}</Txt>
            </View>
          </Donut>
        </View>
        <View>
          {rows.map((row, i) => (
            <Press
              key={row.key}
              shrink={0.99}
              accessibilityState={{ selected: row.key === selected }}
              accessibilityLabel={`${row.name}, ${money(row.value)}, ${percent(row.value)}`}
              onPress={() => {
                haptic.tap();
                setSelected(row.key === selected ? null : row.key);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60 }}>
              <Icon name={row.icon} size={19} color={colors.inkMuted} />
              <View style={{ flex: 1, gap: 3 }}>
                <Txt variant="label" numberOfLines={1}>{row.name}</Txt>
                <Txt variant="meta" tone="inkMuted" style={{ fontSize: 13, lineHeight: 18 }}>{t('entries_n', { n: row.count })}</Txt>
                <ShareBar ratio={row.value / sum} color={row.color} track={colors.sunken} delay={150 + i * 80} />
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="label" tabular>{money(row.value)}</Txt>
                <Txt variant="meta" tone="inkMuted" tabular style={{ fontSize: 13, lineHeight: 18 }}>{percent(row.value)}</Txt>
              </View>
            </Press>
          ))}
        </View>
      </Card>
    </Section>
  );
}
