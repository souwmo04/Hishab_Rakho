import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { fonts } from '@/theme/tokens';
import type { Digits } from '@/utils/money';
import { localizeDigits } from '@/utils/money';

const STRIP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Advance widths of the digits in Anek Bangla ExtraBold, as a fraction of the font size. */
const ADVANCE: Record<Digits, number[]> = {
  latin: [0.625, 0.379, 0.506, 0.52, 0.588, 0.557, 0.594, 0.503, 0.593, 0.594],
  bangla: [0.644, 0.609, 0.588, 0.809, 0.634, 0.669, 0.783, 0.635, 0.732, 0.741],
};
const SPRING = { damping: 24, stiffness: 170, mass: 0.9 };

function Digit({ value, size, color, digits }: { value: number; size: number; color: string; digits: Digits }) {
  const height = Math.round(size * 1.25);
  const reduced = useReducedMotion();
  const width = ADVANCE[digits][value] * size;
  const y = useSharedValue(-value * height);
  const w = useSharedValue(width);
  useEffect(() => {
    y.set(reduced ? -value * height : withSpring(-value * height, SPRING));
    w.set(reduced ? width : withSpring(width, SPRING));
  }, [height, reduced, value, w, width, y]);
  const cell = useAnimatedStyle(() => ({ width: w.get() }));
  // The strip is wider than the cell and stays centred in it, so no digit is ever squeezed.
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: (w.get() - size) / 2 }, { translateY: y.get() }] }));
  return (
    <Animated.View style={[{ height, overflow: 'hidden' }, cell]}>
      <Animated.View style={[{ width: size }, strip]}>
        {STRIP.map((n) => (
          <Text key={n} allowFontScaling={false} style={{ height, lineHeight: height, fontSize: size, color, fontFamily: fonts.heavy, includeFontPadding: false, textAlign: 'center' }}>
            {localizeDigits(String(n), digits)}
          </Text>
        ))}
      </Animated.View>
    </Animated.View>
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
