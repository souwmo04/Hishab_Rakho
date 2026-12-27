import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useLock } from '@/services/lock';
import { countOpen } from '@/store/opens';

/** `visible` is false while the opening scene or the lock covers the app. */
export function useCountOpens(visible: boolean): void {
  useEffect(() => {
    if (!visible) return;
    countOpen();
    let away = false;
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'background') away = true;
      if (state !== 'active' || !away) return;
      away = false;
      // If the app locked meanwhile, unlocking counts instead.
      if (!useLock.getState().locked) countOpen();
    });
    return () => listener.remove();
  }, [visible]);
}
