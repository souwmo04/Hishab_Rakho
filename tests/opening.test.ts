import { describe, expect, it } from 'vitest';

import { dayPart, planScene } from '@/features/app/opening/plan';

const at = (month: number, hour: number) => new Date(2027, month - 1, 10, hour);

describe('opening scene', () => {
  it('follows the hour', () => {
    expect([4, 5, 8, 16, 19, 23].map(dayPart)).toEqual(['night', 'dawn', 'day', 'dusk', 'night', 'night']);
  });
  it('sends a different traveller on every open', () => {
    for (const hour of [6, 12, 17, 22]) {
      for (let opens = 0; opens < 6; opens++) expect(planScene(at(1, hour), opens).traveller).not.toBe(planScene(at(1, hour), opens + 1).traveller);
    }
  });
  it('rains in the monsoon only, and keeps kites out of rain and darkness', () => {
    expect([5, 6, 8, 9].map((m) => planScene(at(m, 12), 0).rain)).toEqual([false, true, true, false]);
    for (let opens = 0; opens < 6; opens++) {
      expect(planScene(at(7, 12), opens).traveller).not.toBe('kites');
      expect(planScene(at(1, 22), opens).traveller).not.toBe('kites');
    }
  });
});
