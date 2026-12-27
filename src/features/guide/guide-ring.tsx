import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-theme';

/** A slow pulse around the thing the guide is talking about. Touches pass through it. */
export function GuideRing({ radius, outset = 0 }: { radius: number; outset?: number }) {
  const colors = useColors();
  const reduced = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    pulse.set(withRepeat(withTiming(0.25, { duration: 700 }), -1, true));
    return () => cancelAnimation(pulse);
  }, [pulse, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { margin: -outset, borderRadius: radius, borderWidth: 3, borderColor: colors.marigold }, style]} />;
}
