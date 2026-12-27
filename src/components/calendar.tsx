import { useState } from 'react';
import { View } from 'react-native';

import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { useApp } from '@/store/app';
import { radius } from '@/theme/tokens';
import type { LocalDate } from '@/types/models';
import { addDays, addMonths, monthRange, weekRange } from '@/utils/date';

import { IconButton } from './ui/button';
import { Press } from './ui/press';
import { Txt } from './ui/txt';

interface CalendarProps {
  /** First and last selected day. Equal for a single day. */
  from: LocalDate | null;
  to?: LocalDate | null;
  onPick: (date: LocalDate) => void;
  today: LocalDate;
  /** Spending per day. Turns the grid into a heat map with amounts. */
  values?: Map<LocalDate, number>;
  onMonthChange?: (month: LocalDate) => void;
}

export function Calendar({ from, to = from, onPick, today, values, onMonthChange }: CalendarProps) {
  const { date, num, compact, money, t, weekdaysShort } = useI18n();
  const colors = useColors();
  const weekStart = useApp((s) => s.settings.weekStart);
  const [month, setMonth] = useState(() => monthRange(from ?? today).from);
  const go = (step: number) => {
    const next = addMonths(month, step);
    haptic.tap();
    setMonth(next);
    onMonthChange?.(next);
  };
  const { to: last } = monthRange(month);
  const start = weekRange(month, weekStart).from;
  const weeks: LocalDate[][] = [];
  for (let day = start; day <= last; day = addDays(day, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  const max = values ? Math.max(1, ...values.values()) : 1;

  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Txt variant="body" style={{ flex: 1 }}>{date(month, 'month')}</Txt>
        <IconButton icon="left" label={t('previous')} onPress={() => go(-1)} />
        <IconButton icon="right" label={t('following')} onPress={() => go(1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {Array.from({ length: 7 }, (_, i) => (
          <Txt key={i} variant="meta" tone="inkMuted" align="center" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ flex: 1, fontSize: 12 }}>
            {weekdaysShort[(weekStart + i) % 7]}
          </Txt>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} style={{ flexDirection: 'row', gap: 3 }}>
          {week.map((day) => {
            if (day.slice(0, 7) !== month.slice(0, 7)) return <View key={day} style={{ flex: 1 }} />;
            const selected = !!from && !!to && day >= from && day <= to;
            const value = values?.get(day) ?? 0;
            return (
              <Press
                key={day}
                shrink={0.92}
                accessibilityLabel={`${date(day, 'full')}${value ? `, ${money(value)}` : ''}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  haptic.tap();
                  onPick(day);
                }}
                style={{ flex: 1, height: 46, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1.5, borderColor: day === today ? colors.accent : 'transparent', backgroundColor: selected ? colors.ink : values ? colors.sunken : 'transparent' }}>
                {value && !selected ? (
                  <View style={{ position: 'absolute', top: -1.5, left: -1.5, right: -1.5, bottom: -1.5, backgroundColor: colors.cover, opacity: 0.1 + 0.32 * (value / max) }} />
                ) : null}
                <Txt variant="label" tone={selected ? 'sheet' : 'ink'} maxFontSizeMultiplier={1.1}>{num(date(day, 'day'))}</Txt>
                {value ? (
                  <Txt variant="meta" tone={selected ? 'sheet' : 'ink'} numberOfLines={1} allowFontScaling={false} style={{ fontSize: 10.5, lineHeight: 14 }}>{compact(value)}</Txt>
                ) : null}
              </Press>
            );
          })}
        </View>
      ))}
    </View>
  );
}
