import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Bars } from '@/components/charts/bars';
import { IconButton } from '@/components/ui/button';
import { CountingAmount } from '@/components/ui/counting-amount';
import { Cover } from '@/components/ui/layout';
import { Press } from '@/components/ui/press';
import { Stitches } from '@/components/ui/stitches';
import { Txt } from '@/components/ui/txt';
import { amountEnd, CoverScene } from '@/features/app/cover-scene';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { setSettings, useApp } from '@/store/app';
import { openNameSheet } from '@/store/name-sheet';
import { space } from '@/theme/tokens';
import type { BudgetPeriod } from '@/types/models';
import { formatMoney } from '@/utils/money';

import type { Dashboard, HomePeriod } from './use-dashboard';

const BARS = 76;
/** A darker patch that still shows on the scene's water. */
const WELL = 'rgba(0,0,0,0.26)';
const BUDGET_FOR: Record<HomePeriod, BudgetPeriod> = { day: 'daily', week: 'weekly', month: 'monthly' };

export function SpendingCover({ data }: { data: Dashboard }) {
  const { t, money, plainMoney, compact, date, digits, hideAmounts, relativeDate } = useI18n();
  const colors = useColors();
  const router = useRouter();
  const userName = useApp((s) => s.settings.userName);
  const [period, setPeriod] = useState<HomePeriod>('day');
  const [picked, setPicked] = useState<string | null>(null);
  const [horizon, setHorizon] = useState<number>();

  const days = period === 'month' ? data.monthDays : data.weekDays;
  const day = days.find((d) => d.date === picked);
  const amount = day?.total ?? { day: data.todayMinor, week: data.weekMinor, month: data.monthMinor }[period];
  const heading = day && day.date !== data.today ? t('spent_on', { date: date(day.date) }) : period === 'day' || day ? t('you_spent_today') : t(period === 'week' ? 'spent_week' : 'spent_month');
  const budget = day ? undefined : data.budgets.find((b) => b.categoryId === null && b.period === BUDGET_FOR[period]);
  const left = budget ? budget.limitMinor - budget.spentMinor : 0;
  const budgetText = budget
    ? left >= 0
      ? t('left_of', { left: money(left), limit: money(budget.limitMinor) })
      : t('over_by', { amount: money(-left), limit: money(budget.limitMinor) })
    : null;

  const tabs: { key: HomePeriod; label: string; value: number }[] = [
    { key: 'day', label: t('today'), value: data.todayMinor },
    { key: 'week', label: t('this_week'), value: data.weekMinor },
    { key: 'month', label: t('this_month'), value: data.monthMinor },
  ];

  return (
    <Cover style={{ gap: space.lg }}>
      {/* The bars stand on the river bank. */}
      {horizon === undefined ? null : <CoverScene horizon={horizon} coinTop={78} amountTo={amountEnd(hideAmounts ? '' : formatMoney(amount), 64)} travels />}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
        <Press shrink={0.98} onPress={openNameSheet} accessibilityHint={t('your_name')} style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
          <Txt variant="title" tone="onCover" numberOfLines={1} style={{ lineHeight: 34 }}>{userName ? t('hi_name', { name: userName }) : t('hi')}</Txt>
          <Txt variant="meta" tone="onCoverMuted" numberOfLines={1}>{userName ? date(data.today, 'full') : t('add_name')}</Txt>
        </Press>
        <IconButton icon={hideAmounts ? 'eye_off' : 'eye'} label={t(hideAmounts ? 'show_amounts' : 'hide_amounts')} color={colors.onCover} onPress={() => void setSettings({ hideAmounts: !hideAmounts })} />
        <IconButton icon="settings" label={t('settings')} color={colors.onCover} onPress={() => router.push('/settings')} />
      </View>

      {/* Touches pass through to the coin. */}
      <View pointerEvents="none">
        <Txt variant="heading" tone="onCoverMuted">{heading}</Txt>
        <CountingAmount minor={amount} hidden={hideAmounts} spoken={`${heading}: ${money(amount)}`} color={colors.onCover} digits={digits} />
        <Txt variant="label" tone="onCoverMuted">{t('daily_average', { amount: money(data.averageMinor) })}</Txt>
      </View>

      <View onLayout={(e) => setHorizon(e.nativeEvent.layout.y + BARS)}>
      <Bars
        key={period === 'month' ? 'month' : 'week'}
        height={BARS}
        color="rgba(255,255,255,0.42)"
        selectedColor={colors.marigold}
        baseline="rgba(255,255,255,0.3)"
        labelColor={colors.onCoverMuted}
        selected={picked ?? (period === 'day' ? data.today : null)}
        onSelect={(key) => setPicked(key === picked || key > data.today ? null : key)}
        bars={days.map((d, i) => ({
          key: d.date,
          value: hideAmounts ? 0 : d.total,
          label: period === 'month' ? (i % 5 === 0 ? date(d.date, 'day') : '') : date(d.date, 'weekday'),
          spoken: `${relativeDate(d.date)}, ${money(d.total)}`,
        }))}
      />
      </View>

      {budget && budgetText ? (
        <View style={{ gap: space.sm }}>
          <Stitches ratio={budget.spentMinor / budget.limitMinor} label={budgetText} on={left < 0 ? '#FFFFFF' : colors.marigold} off={WELL} />
          <Txt variant="label" tone="onCover">{budgetText}</Txt>
        </View>
      ) : null}

      {/* All three totals stay visible, and choosing one puts it on the cover. */}
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: space.sm }}>
        {tabs.map(({ key, label, value }) => {
          const selected = key === period && !day;
          return (
            <Press
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={`${label}, ${hideAmounts ? '' : plainMoney(value)}`}
              onPress={() => {
                haptic.tap();
                setPeriod(key);
                setPicked(null);
              }}
              style={{ flex: 1, paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: 12, backgroundColor: selected ? WELL : 'transparent', borderWidth: 1, borderColor: selected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)' }}>
              <Txt variant="meta" tone={selected ? 'onCover' : 'onCoverMuted'} numberOfLines={1}>{label}</Txt>
              <Txt variant="amount" tone="onCover" tabular numberOfLines={1}>{value >= 10_000_000 ? `৳${compact(value)}` : money(value)}</Txt>
            </Press>
          );
        })}
      </View>
    </Cover>
  );
}
