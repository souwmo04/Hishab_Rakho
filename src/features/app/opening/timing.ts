import { Easing, interpolate, type SharedValue } from 'react-native-reanimated';

/** Every part of the scene reads one clock, in milliseconds, so nothing can drift apart. */
export type Clock = SharedValue<number>;

/** 0 to 1 while the clock passes from `from` to `to`. */
export function during(ms: number, from: number, to: number): number {
  'worklet';
  return interpolate(ms, [from, to], [0, 1], 'clamp');
}

export function easeOut(p: number): number {
  'worklet';
  return 1 - (1 - p) ** 3;
}

/** Arrives slightly too far, then settles. */
export function settle(p: number): number {
  'worklet';
  return 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
}

/** -1 to 1 and back, once per `period`. */
export function sway(ms: number, period: number, offset = 0): number {
  'worklet';
  return Math.sin(((ms + offset) / period) * Math.PI * 2);
}

export const LEAVE = Easing.bezier(0.5, 0, 0.75, 0.3);
