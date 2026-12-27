import { useState } from 'react';
import { View } from 'react-native';

import { GrowBar } from '@/components/charts/grow-bar';
import { Card, Section } from '@/components/ui/layout';
import { Press } from '@/components/ui/press';
import { Txt } from '@/components/ui/txt';
import type { MonthTotals } from '@/database/repositories';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { space } from '@/theme/tokens';

const HEIGHT = 120;

/** Income beside spending for each of the last six months, on one shared scale. */
export function MonthComparison({ months }: { months: MonthTotals[] }) {
  const { t, money, date } = useI18n();
  const colors = useColors();
  const [picked, setPicked] = useState<string | null>(null);
  const focus = months.find((m) => m.month === picked) ?? months[months.length - 1];
  const max = Math.max(1, ...months.flatMap((m) => [m.incomeMinor, m.expenseMinor]));
  const bar = (value: number, color: string, delay: number) => (
    <GrowBar width={13} height={value ? Math.max(4, (value / max) * HEIGHT) : 0} color={color} delay={delay} />
  );
  const legend = (label: string, value: number, color: string) => (
    <View style={{ flex: 1, flexDirection: 'row', gap: space.sm }}>
      <View style={{ width: 5, borderRadius: 3, backgroundColor: color, marginVertical: 3 }} />
      <View style={{ flex: 1 }}>
        <Txt variant="meta" tone="inkMuted">{label}</Txt>
        <Txt variant="amount" tabular numberOfLines={1} adjustsFontSizeToFit>{money(value)}</Txt>
      </View>
    </View>
  );
  return (
    <Section title={t('in_and_out')}>
      <Card style={{ gap: space.lg }}>
        <Txt variant="label">{date(`${focus.month}-01`, 'month')}</Txt>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          {legend(t('income'), focus.incomeMinor, colors.income)}
          {legend(t('expense'), focus.expenseMinor, colors.accent)}
        </View>
        <View style={{ flexDirection: 'row' }}>
          {months.map((m, i) => {
            const selected = m === focus;
            return (
              <Press
                key={m.month}
                shrink={1}
                accessibilityState={{ selected }}
                accessibilityLabel={`${date(`${m.month}-01`, 'month')}: ${t('income')} ${money(m.incomeMinor)}, ${t('expense')} ${money(m.expenseMinor)}`}
                onPress={() => {
                  haptic.tap();
                  setPicked(m.month);
                }}
                style={{ flex: 1, gap: 6 }}>
                <View style={{ height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, borderBottomWidth: 1, borderBottomColor: colors.rule, opacity: selected ? 1 : 0.45 }}>
                  {bar(m.incomeMinor, colors.income, i * 80)}
                  {bar(m.expenseMinor, colors.accent, i * 80 + 60)}
                </View>
                <Txt variant="meta" align="center" tone={selected ? 'ink' : 'inkMuted'} allowFontScaling={false} numberOfLines={1} style={{ fontSize: 12 }}>{date(`${m.month}-01`, 'monthShort')}</Txt>
              </Press>
            );
          })}
        </View>
      </Card>
    </Section>
  );
}
