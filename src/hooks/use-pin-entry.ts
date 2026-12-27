import { useRef, useState } from 'react';

import { PIN_LENGTH } from '@/services/lock';

/** Collects PIN digits. Reads from a ref, so taps faster than a render are never lost. */
export function usePinEntry({ onStart, onComplete }: { onStart: () => void; onComplete: (pin: string) => void }) {
  const digits = useRef('');
  const [pin, setPin] = useState('');
  const set = (next: string) => {
    digits.current = next;
    setPin(next);
  };
  const onKey = (key: string) => {
    if (key === 'clear') return set('');
    if (key === 'del') return set(digits.current.slice(0, -1));
    if (digits.current.length >= PIN_LENGTH) return;
    set(digits.current + key);
    onStart();
    if (digits.current.length === PIN_LENGTH) onComplete(digits.current);
  };
  return { pin, onKey, reset: () => set('') };
}
