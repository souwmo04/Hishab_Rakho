import { describe, expect, it } from 'vitest';

import { nextStep, tipFor, type GuideEvent, type GuideStep } from '@/features/guide/steps';

const walk = (events: GuideEvent[], hasEntry = true) => {
  const seen: (GuideStep | null)[] = ['start'];
  for (const event of events) seen.push(nextStep(seen.at(-1)!, event, hasEntry));
  return seen;
};

describe('first-open guide', () => {
  it('moves on when the entry is really added, changed and removed', () => {
    expect(walk(['next', 'added', 'changed', 'removed', 'next'])).toEqual(['start', 'add', 'edit', 'remove', 'end', null]);
  });
  it('stops at once when the user skips adding', () => {
    expect(walk(['next', 'next'], false)).toEqual(['start', 'add', null]);
  });
  it('lets the user keep the entry, or remove it early', () => {
    expect(nextStep('remove', 'next', true)).toBe('end');
    expect(nextStep('edit', 'removed', true)).toBe('end');
  });
  it('ignores entries made outside the practice steps', () => {
    for (const event of ['added', 'changed', 'removed'] as const) expect(nextStep('end', event, true)).toBe('end');
  });
});

describe('tips', () => {
  it('shows each tip once and never during the guide', () => {
    expect(tipFor('/money', [], false)).toBe('money');
    expect(tipFor('/money', ['money'], false)).toBeNull();
    expect(tipFor('/money', [], true)).toBeNull();
    expect(tipFor('/entry', [], false)).toBeNull();
  });
});
