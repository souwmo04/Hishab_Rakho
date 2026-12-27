/** The first-open guide: write an entry, change it, remove it. Everything else is a tip shown when its screen is first opened. */
export const GUIDE_STEPS = ['start', 'add', 'edit', 'remove', 'end'] as const;
export type GuideStep = (typeof GUIDE_STEPS)[number];
export type GuideEvent = 'next' | 'added' | 'changed' | 'removed';

/** The steps in which the user does something, counted for the progress dots. */
export const PRACTICE: GuideStep[] = ['add', 'edit', 'remove'];

/** Where each step happens. */
export const GUIDE_PATH = { start: '/', add: '/', edit: '/activity', remove: '/activity', end: '/' } as const satisfies Record<GuideStep, string>;

/** Where an event leads. Events that do not belong to the step change nothing; null means finished. */
export function nextStep(step: GuideStep, event: GuideEvent, hasEntry: boolean): GuideStep | null {
  if (event === 'added') return step === 'add' ? 'edit' : step;
  if (event === 'changed') return step === 'edit' ? 'remove' : step;
  if (event === 'removed') return step === 'edit' || step === 'remove' ? 'end' : step;
  // Without an entry there is nothing to change or remove.
  if (step === 'add' && !hasEntry) return null;
  return GUIDE_STEPS[GUIDE_STEPS.indexOf(step) + 1] ?? null;
}

export const TIPS = { '/activity': 'activity', '/money': 'money', '/insights': 'insights', '/budgets': 'budgets', '/backup': 'backup' } as const;
export type Tip = (typeof TIPS)[keyof typeof TIPS];

/** One tip per screen, once, and never on top of the guide. */
export function tipFor(path: string, seen: readonly string[], guiding: boolean): Tip | null {
  const tip = (TIPS as Record<string, Tip | undefined>)[path];
  return !tip || guiding || seen.includes(tip) ? null : tip;
}

/** Entries that make losing them hurt. Before that, asking to sign in would only be in the way. */
export const WORTH_SAVING = 3;
