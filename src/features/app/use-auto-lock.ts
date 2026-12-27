import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useLock } from '@/services/lock';

/** Long enough to copy an OTP or pick a backup file without locking. */
const GRACE_MS = 30_000;

export function useAutoLock(): void {
  useEffect(() => {
    let leftAt: number | null = null;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt = Date.now();
      if (state === 'active' && leftAt !== null) {
        const away = Date.now() - leftAt;
        leftAt = null;
        // A negative gap means the clock was turned back: lock to be safe.
        if (useLock.getState().enabled && (away > GRACE_MS || away < 0)) useLock.setState({ locked: true });
      }
    });
    return () => subscription.remove();
  }, []);
}
