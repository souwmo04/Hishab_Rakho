import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { fonts } from '@/theme/tokens';
import { formatMoney, parseMoney } from '@/utils/money';

/** Groups digits while typing but keeps a trailing "." or ".5" exactly as entered. */
function typedText(text: string): string {
  if (!text) return '0';
  const [whole, fraction] = text.split('.');
  const grouped = formatMoney((parseMoney(whole || '0') ?? 0), { symbol: false });
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

export function AmountDisplay({ text, suggested, label, tone }: { text: string; suggested: boolean; label: string; tone: 'ink' | 'income' }) {
  const { num } = useI18n();
  const colors = useColors();
  const reduced = useReducedMotion();
  const blink = useSharedValue(1);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (!reduced) blink.set(withRepeat(withSequence(withTiming(1, { duration: 480 }), withTiming(0, { duration: 80 }), withTiming(0, { duration: 420 })), -1));
  }, [blink, reduced]);
  useEffect(() => {
    if (!reduced) pop.set(withSequence(withTiming(1.03, { duration: 60 }), withSpring(1, { damping: 16, stiffness: 400 })));
  }, [pop, reduced, text]);
  const caret = useAnimatedStyle(() => ({ opacity: blink.get() }));
  const figure = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }], transformOrigin: 'left center' }));
  const shown = typedText(text);
  const size = shown.length > 11 ? 42 : shown.length > 8 ? 52 : 68;
  const color = !text || suggested ? colors.inkMuted : colors[tone];
  return (
    <Animated.View accessible accessibilityLabel={label} style={[{ flexDirection: 'row', alignItems: 'center' }, figure]}>
      <Txt allowFontScaling={false} style={{ fontFamily: fonts.bold, fontSize: size * 0.72, lineHeight: size * 1.25, color: colors.inkMuted, marginRight: 6 }}>৳</Txt>
      <Txt allowFontScaling={false} tabular style={{ fontFamily: fonts.heavy, fontSize: size, lineHeight: size * 1.25, color }}>{num(shown)}</Txt>
      <Animated.View style={[{ width: 3, height: size * 0.8, borderRadius: 2, backgroundColor: colors.accent, marginLeft: 6 }, caret]} />
      <View style={{ flex: 1 }} />
    </Animated.View>
  );
}
