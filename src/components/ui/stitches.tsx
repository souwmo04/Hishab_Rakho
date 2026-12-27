import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-theme';

const COUNT = 20;

function Stitch({ index, progress, on, off }: { index: number; progress: SharedValue<number>; on: string; off: string }) {
  const fill = useAnimatedStyle(() => ({ width: `${Math.min(1, Math.max(0, progress.get() * COUNT - index)) * 100}%` }));
  return (
    <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: off, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 5, backgroundColor: on }, fill]} />
    </View>
  );
}

/** The binding thread: every progress measure in the app is drawn with it. */
export function Stitches({ ratio, label, on, off }: { ratio: number; label: string; on?: string; off?: string }) {
  const colors = useColors();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const target = Math.min(1, Math.max(0, ratio));
  useEffect(() => {
    progress.set(reduced ? target : withTiming(target, { duration: 700 }));
  }, [progress, reduced, target]);
  const color = on ?? (ratio > 1 ? colors.danger : colors.marigold);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100) }} style={{ flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: COUNT }, (_, i) => (
        <Stitch key={i} index={i} progress={progress} on={color} off={off ?? colors.stitchOff} />
      ))}
    </View>
  );
}
