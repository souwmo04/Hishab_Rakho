import type { LocalDate } from '@/types/models';
import { addDays, addMonths, daysBetween, monthRange, weekRange, yearRange, type DateRange, type WeekStart } from '@/utils/date';

export type InsightPeriod = 'week' | 'month' | 'year' | 'custom';

/** The range a period covers, `offset` steps back from the one containing today. */
export function periodRange(period: Exclude<InsightPeriod, 'custom'>, offset: number, today: LocalDate, weekStart: WeekStart): DateRange {
  if (period === 'week') return weekRange(addDays(today, -7 * offset), weekStart);
  if (period === 'month') return monthRange(addMonths(today, -offset));
  return yearRange(`${Number(today.slice(0, 4)) - offset}-01-01`);
}

/** Days that have actually happened: an average must not divide by the future. */
export function elapsedDays(range: DateRange, today: LocalDate): number {
  if (today < range.from) return 0;
  return daysBetween(range.from, today < range.to ? today : range.to) + 1;
}

/**
 * The span to compare with: the previous period, cut to the same number of days while the current
 * one is still running, so 5 days of this month are never set against all of last month.
 */
export function comparisonRange(period: InsightPeriod, range: DateRange, today: LocalDate): DateRange {
  const days = Math.max(1, elapsedDays(range, today));
  let from: LocalDate;
  let end: LocalDate;
  if (period === 'month') ({ from, to: end } = monthRange(addMonths(range.from, -1)));
  else if (period === 'year') ({ from, to: end } = yearRange(`${Number(range.from.slice(0, 4)) - 1}-01-01`));
  else {
    from = addDays(range.from, -(daysBetween(range.from, range.to) + 1));
    end = addDays(range.from, -1);
  }
  if (today >= range.to) return { from, to: end };
  const cut = addDays(from, days - 1);
  return { from, to: cut < end ? cut : end };
}

export const percentChange = (now: number, before: number): number | null => (before > 0 ? Math.round(((now - before) / before) * 100) : null);
