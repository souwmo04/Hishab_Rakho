import { describe, expect, it } from 'vitest';

import { CATEGORY_PRESETS, PERSONAS, WALLET_PRESETS } from '@/constants/presets';
import { translate } from '@/i18n';
import { bn } from '@/i18n/bn';
import { dateText, timeText } from '@/i18n/dates';
import { en } from '@/i18n/en';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('translations', () => {
  it('has the same placeholders in both languages and no empty text', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(bn[key]?.length, key).toBeGreaterThan(0);
      expect(placeholders(bn[key]), key).toEqual(placeholders(en[key]));
    }
  });
  it('names every preset', () => {
    for (const key of Object.keys(CATEGORY_PRESETS)) expect(en).toHaveProperty(`c_${key}`);
    for (const { key } of WALLET_PRESETS) expect(en).toHaveProperty(`w_${key}`);
    for (const p of Object.values(PERSONAS)) for (const s of p.shortcuts) expect(p.categories).toContain(s);
  });
  it('fills parameters and localises numbers', () => {
    expect(translate('bn', 'bangla', 'results', { n: 12 })).toBe('১২টি হিসাব');
    expect(translate('en', 'latin', 'lent_to', { person: 'Rahim' })).toBe('Lent to Rahim');
    expect(dateText('2026-12-27', 'full', 'bn')).toBe('27 ডিসেম্বর 2026');
    expect(timeText(new Date(2026, 1, 1, 0, 5).getTime(), 'en')).toBe('12:05 AM');
  });
});
