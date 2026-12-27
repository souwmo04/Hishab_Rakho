import { useState } from 'react';
import { View } from 'react-native';

import { Bars } from '@/components/charts/bars';
import { ChartScroll, InView } from '@/components/charts/play';
import { RangeSheet } from '@/components/pickers';
import { IconButton } from '@/components/ui/button';
import { CoverStatusBar } from '@/components/ui/cover-status-bar';
import { Card, Cover, EmptyState, Section } from '@/components/ui/layout';
import { RollingAmount } from '@/components/ui/rolling-amount';
import { Segmented } from '@/components/ui/segmented';
import { Txt } from '@/components/ui/txt';
import { categoryTotals, dailyExpense, monthlyTotals, totals } from '@/database/repositories';
import { amountEnd, CoverScene } from '@/features/app/cover-scene';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { useColors } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { useApp } from '@/store/app';
import { GUTTER, space } from '@/theme/tokens';
import { addMonths, daysBetween, eachDay, monthRange, type DateRange } from '@/utils/date';
import { formatMoney, wholeTaka } from '@/utils/money';

import { CategoryBreakdown } from './category-breakdown';
import { DayExplorer } from './day-explorer';
import { MonthComparison } from './month-comparison';
import { comparisonRange, elapsedDays, percentChange, periodRange, type InsightPeriod } from './period';

const monthsIn = (range: DateRange): string[] => {
  const out: string[] = [];
  for (let m = monthRange(range.from).from; m <= range.to; m = addMonths(m, 1)) out.push(m.slice(0, 7));
  return out;
};

export function InsightsScreen() {
  const { t, money, date, num, digits, hideAmounts, relativeDate } = useI18n();
  const colors = useColors();
  const today = useToday();
  const weekStart = useApp((s) => s.settings.weekStart);
  const [period, setPeriod] = useState<InsightPeriod>('month');
  const [offset, setOffset] = useState(0);
  const [custom, setCustom] = useState<DateRange | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [pickedBar, setPickedBar] = useState<string | null>(null);

  const range = period === 'custom' && custom ? custom : periodRange(period === 'custom' ? 'month' : period, offset, today, weekStart);
  // Past two months, one bar per day is too thin to read or tap.
  const byMonth = daysBetween(range.from, range.to) > 62;

  const data = useQuery(`insights:${period}:${range.from}:${range.to}:${today}`, async (db) => {
    const sixMonths = { from: addMonths(today, -5), to: monthRange(today).to };
    const [sum, before, categories, daily, monthly, recentMonths] = await Promise.all([
      totals(db, range),
      totals(db, comparisonRange(period, range, today)),
      categoryTotals(db, range),
      dailyExpense(db, range),
      byMonth ? monthlyTotals(db, range) : [],
      monthlyTotals(db, sixMonths),
    ]);
    const byKey = new Map(recentMonths.map((m) => [m.month, m]));
    return {
      range,
      sum,
      before,
      categories,
      bars: byMonth
        ? monthsIn(range).map((m) => ({ key: m, value: monthly.find((x) => x.month === m)?.expenseMinor ?? 0 }))
        : eachDay(range).map((d) => ({ key: d, value: daily.get(d) ?? 0 })),
      months: monthsIn(sixMonths).map((month) => byKey.get(month) ?? { month, expenseMinor: 0, incomeMinor: 0 }),
    };
  });

  const choosePeriod = (next: InsightPeriod) => {
    if (next === 'custom') return setChoosing(true);
    setPeriod(next);
    setOffset(0);
    setPickedBar(null);
  };
  const step = (by: number) => {
    setOffset((n) => n + by);
    setPickedBar(null);
  };

  const title =
    period === 'month' ? date(range.from, 'month') : period === 'year' ? num(range.from.slice(0, 4)) : `${date(range.from)} – ${date(range.to)}`;
  const spent = data?.sum.expenseMinor ?? 0;
  const rawChange = data ? percentChange(spent, data.before.expenseMinor) : null;
  // Next to an almost empty earlier period the percentage is noise.
  const change = rawChange !== null && Math.abs(rawChange) > 999 ? null : rawChange;
  const average = wholeTaka(spent / Math.max(1, elapsedDays(range, today)));
  const bars = data?.bars ?? [];
  const barName = (key: string) => (key.length === 7 ? date(`${key}-01`, 'month') : relativeDate(key));
  const peak = bars.reduce((a, b) => (b.value > a.value ? b : a), { key: '', value: 0 });
  const shown = bars.find((b) => b.key === pickedBar);
  const labelEvery = Math.ceil(bars.length / 8);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <CoverStatusBar />
      <ChartScroll showsVerticalScrollIndicator={false}>
        <View style={{ position: 'absolute', top: -600, left: 0, right: 0, height: 600, backgroundColor: colors.cover }} />
        <Cover style={{ gap: space.xs }}>
          <CoverScene coinTop={58} amountTo={amountEnd(hideAmounts ? '' : formatMoney(spent), 58)} />
          <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
            <Txt variant="heading" tone="onCover" style={{ flex: 1 }}>{title}</Txt>
            {period === 'custom' ? (
              <IconButton icon="calendar" label={t('select_range')} color={colors.onCover} onPress={() => setChoosing(true)} />
            ) : (
              <>
                <IconButton icon="left" label={t('previous')} color={colors.onCover} onPress={() => step(1)} />
                <View style={{ opacity: offset === 0 ? 0.35 : 1 }} pointerEvents={offset === 0 ? 'none' : 'auto'}>
                  <IconButton icon="right" label={t('following')} color={colors.onCover} onPress={() => step(-1)} />
                </View>
              </>
            )}
          </View>
          <View style={{ opacity: data ? 1 : 0 }}>
            <RollingAmount size={58} text={hideAmounts ? '৳••••' : formatMoney(spent)} spoken={`${t('total_spent')}: ${money(spent)}`} color={colors.onCover} digits={digits} />
          </View>
          <View style={{ opacity: data ? 1 : 0, flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg }}>
            <Txt variant="label" tone="onCover">{t('per_day', { amount: money(average) })}</Txt>
            {change === null ? null : (
              <Txt variant="label" tone="onCoverMuted">{change === 0 ? t('same_as_before') : t(change > 0 ? 'more_than_before' : 'less_than_before', { percent: Math.abs(change) })}</Txt>
            )}
          </View>
        </Cover>

        <View style={{ padding: GUTTER, paddingBottom: space.xxxl, gap: space.xxl }}>
          <Segmented value={period} onChange={choosePeriod} options={(['week', 'month', 'year', 'custom'] as const).map((value) => ({ value, label: t(value) }))} />
          {data && spent === 0 ? <EmptyState icon="chart" title={t('insights_empty')} body={t('insights_empty_hint')} /> : null}
          {data && spent > 0 ? (
            <>
              <InView>
                <Section title={t(byMonth ? 'by_month' : 'by_day')}>
                  <Card style={{ gap: space.md }}>
                    <Txt variant="label" tone={shown ? 'ink' : 'inkMuted'}>
                      {shown ? `${barName(shown.key)}: ${money(shown.value)}` : t('highest', { date: barName(peak.key), amount: money(peak.value) })}
                    </Txt>
                    <Bars
                      key={`${range.from}${range.to}`}
                      height={132}
                      color={colors.margin}
                      selectedColor={colors.accent}
                      baseline={colors.rule}
                      labelColor={colors.inkMuted}
                      selected={pickedBar ?? peak.key}
                      onSelect={(key) => setPickedBar(key === pickedBar ? null : key)}
                      bars={bars.map((b, i) => ({
                        ...b,
                        label: i % labelEvery ? '' : byMonth ? date(`${b.key}-01`, 'monthShort') : period === 'week' ? date(b.key, 'weekday') : date(b.key, 'day'),
                        spoken: `${barName(b.key)}, ${money(b.value)}`,
                      }))}
                    />
                  </Card>
                </Section>
              </InView>
              <InView key={`share:${data.range.from}${data.range.to}`}><CategoryBreakdown totals={data.categories} /></InView>
            </>
          ) : null}
          {data?.months.some((m) => m.expenseMinor || m.incomeMinor) ? <InView><MonthComparison months={data.months} /></InView> : null}
          <DayExplorer key={today} today={today} />
        </View>
      </ChartScroll>
      <RangeSheet
        open={choosing}
        onClose={() => setChoosing(false)}
        onSelect={(from, to) => {
          setCustom({ from, to });
          setPeriod('custom');
          setPickedBar(null);
        }}
      />
    </View>
  );
}
