import type { BudgetPeriod, LocalDate } from '@/types/models';

export type WeekStart = 0 | 1 | 6;
export interface DateRange {
  from: LocalDate;
  to: LocalDate;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Calendar date in the device timezone. Never use toISOString() for this: it is UTC. */
export function toLocalDate(value: Date | number): LocalDate {
  const d = typeof value === 'number' ? new Date(value) : value;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Noon avoids every daylight-saving edge when stepping by days. */
export function parseLocalDate(date: LocalDate): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function isLocalDate(value: unknown): value is LocalDate {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && toLocalDate(parseLocalDate(value)) === value;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const d = parseLocalDate(date);
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
}

export function addMonths(date: LocalDate, months: number): LocalDate {
  const d = parseLocalDate(date);
  return toLocalDate(new Date(d.getFullYear(), d.getMonth() + months, 1, 12));
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((parseLocalDate(to).getTime() - parseLocalDate(from).getTime()) / 86_400_000);
}

/** Puts a calendar date and a clock time together as epoch milliseconds. */
export function combine(date: LocalDate, time: Date): number {
  const d = parseLocalDate(date);
  d.setHours(time.getHours(), time.getMinutes(), time.getSeconds(), 0);
  return d.getTime();
}

export function weekRange(date: LocalDate, weekStart: WeekStart): DateRange {
  const back = (parseLocalDate(date).getDay() - weekStart + 7) % 7;
  const from = addDays(date, -back);
  return { from, to: addDays(from, 6) };
}

export function monthRange(date: LocalDate): DateRange {
  const d = parseLocalDate(date);
  return {
    from: toLocalDate(new Date(d.getFullYear(), d.getMonth(), 1, 12)),
    to: toLocalDate(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)),
  };
}

export function yearRange(date: LocalDate): DateRange {
  const y = date.slice(0, 4);
  return { from: `${y}-01-01`, to: `${y}-12-31` };
}

export function budgetRange(period: BudgetPeriod, date: LocalDate, weekStart: WeekStart): DateRange {
  if (period === 'daily') return { from: date, to: date };
  return period === 'weekly' ? weekRange(date, weekStart) : monthRange(date);
}

export function eachDay({ from, to }: DateRange): LocalDate[] {
  return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i));
}
