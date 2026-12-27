import type { ComponentProps } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

/**
 * A view with entrance, exit or layout animations. With "Remove animations" on it is a plain view:
 * Reanimated can otherwise leave the content at the invisible start of an entrance that never runs.
 */
export function Reveal({ entering, exiting, layout, ...props }: ComponentProps<typeof Animated.View>) {
  const reduced = useReducedMotion();
  if (reduced) return <View {...(props as ComponentProps<typeof View>)} />;
  return <Animated.View entering={entering} exiting={exiting} layout={layout} {...props} />;
}
