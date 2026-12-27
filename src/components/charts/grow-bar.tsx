import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { useGrow } from './use-grow';

/** One column of a chart. Colour changes, such as selecting it, fade. */
export function GrowBar({ height, color, delay, width }: { height: number; color: string; delay: number; width: number }) {
  const h = useGrow(height, { delay });
  const size = useAnimatedStyle(() => ({ height: h.get() }));
  const paint = useAnimatedStyle(() => ({ backgroundColor: withTiming(color, { duration: 180 }) }));
  return <Animated.View style={[{ width, borderTopLeftRadius: 4, borderTopRightRadius: 4 }, size, paint]} />;
}

/** A thin line showing a share of the whole. */
export function ShareBar({ ratio, color, track, delay }: { ratio: number; color: string; track: string; delay: number }) {
  const w = useGrow(ratio, { delay });
  const style = useAnimatedStyle(() => ({ width: `${w.get() * 100}%` }));
  return (
    <Animated.View style={{ height: 4, borderRadius: 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: color }, style]} />
    </Animated.View>
  );
}
