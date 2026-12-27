import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { fonts } from '@/theme/tokens';
import type { Digits } from '@/utils/money';
import { localizeDigits } from '@/utils/money';

const STRIP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function Digit({ value, size, color, digits }: { value: number; size: number; color: string; digits: Digits }) {
  const height = Math.round(size * 1.25);
  const reduced = useReducedMotion();
  const y = useSharedValue(-value * height);
  useEffect(() => {
    y.set(reduced ? -value * height : withSpring(-value * height, { damping: 24, stiffness: 170, mass: 0.9 }));
  }, [height, reduced, value, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <View style={{ height, overflow: 'hidden' }}>
      <Animated.View style={style}>
        {STRIP.map((n) => (
          <Text key={n} allowFontScaling={false} style={{ height, lineHeight: height, fontSize: size, color, fontFamily: fonts.heavy, fontVariant: ['tabular-nums'], includeFontPadding: false, textAlign: 'center' }}>
            {localizeDigits(String(n), digits)}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

/** The one large figure on a cover. Digits roll to their new value like a counter. `text` uses Latin digits. */
export function RollingAmount({ text, spoken, color, digits, size = 64 }: { text: string; spoken: string; color: string; digits: Digits; size?: number }) {
  // Long amounts step down in size instead of wrapping.
  const fit = Math.round(size * Math.min(1, 8.5 / Math.max(1, text.length)));
  const height = Math.round(fit * 1.25);
  const chars = [...text];
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={spoken} style={{ flexDirection: 'row', height: Math.round(size * 1.25), alignItems: 'flex-end' }}>
      {chars.map((char, index) => {
        // Keyed from the right so the units digit stays the units digit as the number grows.
        const key = chars.length - index;
        return /\d/.test(char) ? (
          <Digit key={key} value={Number(char)} size={fit} color={color} digits={digits} />
        ) : (
          <Text key={key} allowFontScaling={false} style={{ height, lineHeight: height, fontSize: fit, color, fontFamily: fonts.heavy, includeFontPadding: false, marginRight: char === '৳' ? fit * 0.06 : 0 }}>
            {char}
          </Text>
        );
      })}
    </View>
  );
}
