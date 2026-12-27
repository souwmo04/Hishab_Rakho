import * as Haptics from 'expo-haptics';

import { useApp } from '@/store/app';

const run = (effect: () => Promise<void>) => {
  if (useApp.getState().settings.haptics) effect().catch(() => undefined);
};

export const haptic = {
  tap: () => run(() => Haptics.selectionAsync()),
  press: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
