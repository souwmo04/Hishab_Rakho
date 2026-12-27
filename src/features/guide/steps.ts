/** The first-open guide. The user writes, changes and removes a real entry, then sees the rest of the app. */
export const GUIDE_STEPS = ['start', 'add', 'edit', 'remove', 'removed', 'find', 'money', 'insights', 'home', 'settings', 'end'] as const;
export type GuideStep = (typeof GUIDE_STEPS)[number];
export type GuideEvent = 'next' | 'added' | 'changed' | 'removed';

/** The tab each step is about. */
export const GUIDE_TAB: Record<GuideStep, string> = {
  start: 'index', add: 'index', edit: 'activity', remove: 'activity', removed: 'activity', find: 'activity',
  money: 'money', insights: 'insights', home: 'index', settings: 'index', end: 'index',
};

/** Where an event leads. Events that do not belong to the step change nothing; null means finished. */
export function nextStep(step: GuideStep, event: GuideEvent, hasEntry: boolean): GuideStep | null {
  if (event === 'added') return step === 'add' ? 'edit' : step;
  if (event === 'changed') return step === 'edit' ? 'remove' : step;
  if (event === 'removed') return step === 'edit' || step === 'remove' ? 'removed' : step;
  // Without an entry there is nothing to change or remove.
  if (step === 'add' && !hasEntry) return 'find';
  // Keeping the entry skips the step about bringing it back.
  if (step === 'remove') return 'find';
  return GUIDE_STEPS[GUIDE_STEPS.indexOf(step) + 1] ?? null;
}
