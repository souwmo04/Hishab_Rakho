import { describe, expect, it } from 'vitest';

import { countUpMs, countUpValue } from '@/utils/count-up';

describe('counting up to the total', () => {
  it('starts at zero, never goes back and ends on the exact amount', () => {
    let last = 0;
    for (let i = 0; i <= 100; i++) {
      const value = countUpValue(123_456, i / 100);
      expect(value).toBeGreaterThanOrEqual(last);
      last = value;
    }
    expect(countUpValue(123_456, 0)).toBe(0);
    expect(last).toBe(123_456);
  });
  it('shows whole taka on the way for larger totals', () => {
    expect(countUpValue(123_456, 0.5) % 100).toBe(0);
  });
  it('takes no time for nothing and stays short for a fortune', () => {
    expect(countUpMs(0)).toBe(0);
    expect(countUpMs(1e12)).toBe(1500);
  });
});
