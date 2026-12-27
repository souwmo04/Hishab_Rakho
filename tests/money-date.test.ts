import { describe, expect, it } from 'vitest';

import { addMonths, combine, eachDay, isLocalDate, monthRange, toLocalDate, weekRange } from '@/utils/date';
import { compactMoney, formatMoney, minorToInput, parseMoney, pressKey } from '@/utils/money';

describe('money', () => {
  it('formats taka with lakh grouping', () => {
    expect(formatMoney(1000)).toBe('৳10');
    expect(formatMoney(150_000)).toBe('৳1,500');
    expect(formatMoney(2_500_000)).toBe('৳25,000');
    expect(formatMoney(12_345_678_950)).toBe('৳12,34,56,789.50');
    expect(formatMoney(-5)).toBe('−৳0.05');
    expect(formatMoney(0, { sign: 'always' })).toBe('৳0');
  });
  it('formats Bangla digits', () => expect(formatMoney(150_050, { digits: 'bangla' })).toBe('৳১,৫০০.৫০'));
  it('parses without floating point error', () => {
    expect(parseMoney('0.29')).toBe(29);
    expect(parseMoney('1.1')).toBe(110);
    expect(parseMoney('৳১,৫০০.৫০')).toBe(150_050);
    expect(parseMoney('19.99')).toBe(1999);
    for (const bad of ['', '.', 'abc', '1.234', '-5', '1e5', '1000000000000']) expect(parseMoney(bad)).toBeNull();
  });
  it('round-trips every amount through input text', () => {
    for (const m of [1, 10, 99, 100, 101, 12_345, 99_999_999_999]) expect(parseMoney(minorToInput(m))).toBe(m);
  });
  it('handles keypad presses', () => {
    const type = (keys: string[]) => keys.reduce(pressKey, '');
    expect(type(['1', '0'])).toBe('10');
    expect(type(['0', '0', '5'])).toBe('5');
    expect(type(['.', '5', '.', '2', '9'])).toBe('0.52');
    expect(type(['1', '00', 'del'])).toBe('10');
  });
  it('compacts', () => {
    const u = { k: 'K', l: 'L', cr: 'Cr' };
    expect(compactMoney(95_000, 'latin', u)).toBe('950');
    expect(compactMoney(150_000, 'latin', u)).toBe('1.5K');
    expect(compactMoney(23_000_000, 'latin', u)).toBe('2.3L');
  });
});

describe('dates', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(toLocalDate(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
    expect(toLocalDate(new Date(2026, 0, 1, 23, 55))).toBe('2026-01-01');
  });
  it('builds ranges', () => {
    expect(weekRange('2026-12-27', 0)).toEqual({ from: '2026-12-27', to: '2027-01-02' });
    expect(weekRange('2026-12-27', 6)).toEqual({ from: '2026-12-26', to: '2027-01-01' });
    expect(weekRange('2026-12-27', 1)).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(monthRange('2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-01');
    expect(eachDay({ from: '2026-12-30', to: '2027-01-02' })).toHaveLength(4);
  });
  it('validates and combines', () => {
    expect(isLocalDate('2026-02-30')).toBe(false);
    expect(toLocalDate(combine('2026-12-27', new Date(2020, 1, 1, 23, 59)))).toBe('2026-12-27');
  });
});
