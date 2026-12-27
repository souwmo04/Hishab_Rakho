import { useEffect, useRef, useState } from 'react';
import { Easing, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

import { usePlay } from './play';

/** A value that rises from zero on each replay, and glides from its old value when the data changes. */
export function useGrow(target: number, { delay = 0, duration = 620 }: { delay?: number; duration?: number } = {}): SharedValue<number> {
  const play = usePlay();
  const reduced = useReducedMotion();
  const value = useSharedValue(reduced ? target : 0);
  const played = useRef(0);
  useEffect(() => {
    if (reduced) return value.set(target);
    if (play === 0) return;
    const replay = play !== played.current;
    played.current = play;
    if (replay) value.set(0);
    value.set(withDelay(replay ? delay : 0, withTiming(target, { duration, easing: Easing.out(Easing.cubic) })));
  }, [delay, duration, play, reduced, target, value]);
  return value;
}

/** Counts a number shown as text up to `target`, in step with the chart around it. */
export function useCountUp(target: number, duration = 700): number {
  const play = usePlay();
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const from = useRef({ value: 0, play: 0 });
  useEffect(() => {
    if (reduced || play === 0) return;
    const start = from.current.play === play ? from.current.value : 0;
    from.current.play = play;
    const began = performance.now();
    let frame = requestAnimationFrame(function step() {
      const p = Math.min(1, (performance.now() - began) / duration);
      from.current.value = start + (target - start) * (1 - (1 - p) ** 3);
      setShown(from.current.value);
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [duration, play, reduced, target]);
  return reduced ? target : shown;
}
