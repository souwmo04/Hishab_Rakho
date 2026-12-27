import { describe, expect, it } from 'vitest';

import { comparisonRange, elapsedDays, percentChange, periodRange } from '@/features/analytics/period';

describe('insight periods', () => {
  it('steps back by whole periods', () => {
    expect(periodRange('month', 1, '2027-01-31', 0)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(periodRange('week', 1, '2026-12-27', 0)).toEqual({ from: '2026-12-20', to: '2026-12-26' });
    expect(periodRange('year', 1, '2026-12-27', 0)).toEqual({ from: '2025-01-01', to: '2025-12-31' });
  });
  it('counts only days that have happened', () => {
    expect(elapsedDays({ from: '2026-12-01', to: '2026-12-31' }, '2026-12-05')).toBe(5);
    expect(elapsedDays({ from: '2026-11-01', to: '2026-11-30' }, '2026-12-05')).toBe(30);
  });
  it('compares like with like', () => {
    expect(comparisonRange('month', { from: '2026-12-01', to: '2026-12-31' }, '2026-12-05')).toEqual({ from: '2026-11-01', to: '2026-11-05' });
    expect(comparisonRange('month', { from: '2026-03-01', to: '2026-03-31' }, '2026-03-30')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(comparisonRange('month', { from: '2026-11-01', to: '2026-11-30' }, '2026-12-05')).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    expect(comparisonRange('week', { from: '2026-12-27', to: '2027-01-02' }, '2026-12-28')).toEqual({ from: '2026-12-20', to: '2026-12-21' });
    expect(comparisonRange('custom', { from: '2026-12-01', to: '2026-12-10' }, '2026-12-27')).toEqual({ from: '2026-11-21', to: '2026-11-30' });
  });
  it('has no percentage when there is nothing to compare', () => {
    expect(percentChange(500, 0)).toBeNull();
    expect(percentChange(150, 100)).toBe(50);
  });
});
