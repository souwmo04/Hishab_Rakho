import type { ComponentRef } from 'react';
import type { View } from 'react-native';
import { create } from 'zustand';

import { nextStep, type GuideEvent, type GuideStep } from '@/features/guide/steps';

import { setSettings, useApp } from './app';

interface Guide {
  /** Null when the guide is not showing. */
  step: GuideStep | null;
  /** The entry written during the guide, which is then changed and removed. */
  entryId: string | null;
  /** Brings the removed entry back. */
  restore: (() => Promise<unknown>) | null;
}

const OFF: Guide = { step: null, entryId: null, restore: null };
export const useGuide = create<Guide>(() => OFF);

/** The real buttons and rows the guide lights up, registered by whoever draws them. */
export const guideTargets = new Map<'add' | 'entry', ComponentRef<typeof View>>();
export function setGuideTarget(name: 'add' | 'entry', view: ComponentRef<typeof View> | null): void {
  if (view) guideTargets.set(name, view);
  else guideTargets.delete(name);
}

export const startGuide = () => useGuide.setState({ ...OFF, step: 'start' });

export function endGuide(): void {
  useGuide.setState(OFF);
  if (!useApp.getState().settings.guideSeen) void setSettings({ guideSeen: true });
}

function advance(event: GuideEvent): void {
  const { step, entryId } = useGuide.getState();
  if (!step) return;
  const next = nextStep(step, event, entryId !== null);
  if (next === null) endGuide();
  else useGuide.setState({ step: next });
}

export const guideNext = () => advance('next');

/** The entry services report here, so the guide moves on when the user has really done the step. */
export function guideSaw(event: 'added' | 'changed' | 'removed', id: string, restore?: () => Promise<unknown>): void {
  const guide = useGuide.getState();
  if (!guide.step) return;
  if (event === 'added' && guide.step === 'add') useGuide.setState({ entryId: id });
  if (event === 'removed') {
    if (id !== guide.entryId) return;
    useGuide.setState({ restore: restore ?? null });
  }
  advance(event);
}

export function markTip(tip: string): void {
  const { tipsSeen } = useApp.getState().settings;
  if (!tipsSeen.includes(tip)) void setSettings({ tipsSeen: [...tipsSeen, tip] });
}
