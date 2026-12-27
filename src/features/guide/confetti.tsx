import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

const COLORS = ['#F6B93B', '#C41E3A', '#0F8A6C', '#3D6FD1', '#A8479B', '#FFFFFF'];
const PIECES = 34;

function Piece({ index, fall, w, h }: { index: number; fall: SharedValue<number>; w: number; h: number }) {
  // Fixed pseudo-random numbers: scattered, but the same on every render.
  const a = (index * 0.618) % 1;
  const b = (index * 0.414) % 1;
  const style = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, fall.get() * 1.35 - b * 0.35));
    return {
      opacity: p > 0.8 ? (1 - p) * 5 : 1,
      transform: [{ translateX: a * w + Math.sin(p * 7 + index) * 26 }, { translateY: -30 + p * h * (0.62 + a * 0.35) }, { rotate: `${p * (500 + index * 30)}deg` }, { rotateX: `${p * 900}deg` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width: 7 + (index % 3) * 3, height: 12, borderRadius: index % 4 ? 2 : 6, backgroundColor: COLORS[index % COLORS.length] }, style]} />;
}

/** One short shower, then gone. */
export function Confetti() {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const fall = useSharedValue(0);
  useEffect(() => {
    fall.set(withTiming(1, { duration: 2600, easing: Easing.bezier(0.2, 0.5, 0.6, 1) }));
  }, [fall]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: PIECES }, (_, i) => <Piece key={i} index={i} fall={fall} w={width} h={height} />)}
    </View>
  );
}
