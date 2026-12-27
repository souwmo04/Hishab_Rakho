import { availableBalance, dailyExpense, listActivity, listBudgets, totals } from '@/database/repositories';
import { useQuery } from '@/hooks/use-query';
import { useToday } from '@/hooks/use-today';
import { useApp } from '@/store/app';
import { eachDay, monthRange, weekRange } from '@/utils/date';
import { wholeTaka } from '@/utils/money';

export type HomePeriod = 'day' | 'week' | 'month';

export function useDashboard() {
  const today = useToday();
  const weekStart = useApp((s) => s.settings.weekStart);
  return useQuery(`home:${today}:${weekStart}`, async (db) => {
    const week = weekRange(today, weekStart);
    const month = monthRange(today);
    // One read covers both periods, including a week that crosses into another month.
    const range = { from: week.from < month.from ? week.from : month.from, to: week.to > month.to ? week.to : month.to };
    const [daily, monthTotals, balance, budgets, recent] = await Promise.all([
      dailyExpense(db, range),
      totals(db, month),
      availableBalance(db),
      listBudgets(db, today, weekStart),
      listActivity(db, { limit: 6 }),
    ]);
    const days = (r: typeof week) => eachDay(r).map((date) => ({ date, total: daily.get(date) ?? 0 }));
    const weekDays = days(week);
    const monthDays = days(month);
    const sum = (list: typeof weekDays) => list.reduce((n, d) => n + d.total, 0);
    return {
      today,
      weekDays,
      monthDays,
      todayMinor: daily.get(today) ?? 0,
      weekMinor: sum(weekDays),
      monthMinor: sum(monthDays),
      averageMinor: wholeTaka(sum(monthDays.filter((d) => d.date <= today)) / Number(today.slice(8))),
      monthTotals,
      balance,
      budgets,
      recent,
    };
  });
}

export type Dashboard = NonNullable<ReturnType<typeof useDashboard>>;
