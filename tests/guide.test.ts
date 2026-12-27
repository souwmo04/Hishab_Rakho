import { describe, expect, it } from 'vitest';

import { nextStep, type GuideEvent, type GuideStep } from '@/features/guide/steps';

const walk = (events: GuideEvent[], hasEntry = true) => {
  const seen: (GuideStep | null)[] = ['start'];
  for (const event of events) seen.push(nextStep(seen.at(-1)!, event, hasEntry));
  return seen;
};

describe('first-open guide', () => {
  it('moves on when the entry is added, changed and removed, then tours the app and ends', () => {
    expect(walk(['next', 'added', 'changed', 'removed', 'next', 'next', 'next', 'next', 'next', 'next', 'next'])).toEqual(
      ['start', 'add', 'edit', 'remove', 'removed', 'find', 'money', 'insights', 'home', 'settings', 'end', null]);
  });
  it('skips changing and removing when nothing was added', () => {
    expect(walk(['next', 'next'], false)).toEqual(['start', 'add', 'find']);
  });
  it('lets the user keep the entry, or remove it early', () => {
    expect(nextStep('remove', 'next', true)).toBe('find');
    expect(nextStep('edit', 'removed', true)).toBe('removed');
  });
  it('ignores entries made outside the practice steps', () => {
    for (const event of ['added', 'changed', 'removed'] as const) expect(nextStep('money', event, true)).toBe('money');
  });
});
