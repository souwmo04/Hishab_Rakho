import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-theme';
import { PIN_LENGTH } from '@/services/lock';
import { space } from '@/theme/tokens';

import { Keypad } from './keypad';
import { Txt } from './ui/txt';

/** Title, PIN dots and keypad. Bump `shake` to signal a wrong entry. */
export function PinPad({ title, message, pin, onKey, shake }: { title: string; message?: string | null; pin: string; onKey: (key: string) => void; shake: number }) {
  const colors = useColors();
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  useEffect(() => {
    if (shake && !reduced) x.set(withSequence(...[-10, 10, -7, 7, 0].map((v) => withTiming(v, { duration: 55 }))));
  }, [reduced, shake, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      <View style={{ gap: space.sm, paddingTop: space.xxl }}>
        <Txt variant="title" accessibilityRole="header">{title}</Txt>
        <Txt tone={message ? 'danger' : 'inkMuted'} accessibilityLiveRegion="polite" style={{ minHeight: 24 }}>{message ?? ''}</Txt>
        <Animated.View accessible accessibilityLabel={`${pin.length}/${PIN_LENGTH}`} style={[{ flexDirection: 'row', gap: space.md, marginTop: space.lg }, style]}>
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <View key={i} style={{ width: 34, height: 8, borderRadius: 4, backgroundColor: i < pin.length ? colors.accent : colors.stitchOff }} />
          ))}
        </Animated.View>
      </View>
      <Keypad onKey={onKey} corner={null} keyHeight={64} />
    </View>
  );
}
