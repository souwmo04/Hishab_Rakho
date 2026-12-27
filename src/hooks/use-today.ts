import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { LocalDate } from '@/types/models';
import { toLocalDate } from '@/utils/date';

/** Today's date. Updates at midnight and when the app returns to the foreground. */
export function useToday(): LocalDate {
  const [today, setToday] = useState(() => toLocalDate(new Date()));
  useEffect(() => {
    const check = () => setToday(toLocalDate(new Date()));
    const timer = setInterval(check, 30_000);
    const subscription = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return today;
}
