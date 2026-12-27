import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useOpens } from '@/store/opens';
import { fonts } from '@/theme/tokens';
import { countUpMs, countUpValue } from '@/utils/count-up';
import { formatMoney, localizeDigits, type Digits } from '@/utils/money';

import { RollingAmount } from './rolling-amount';

const FRAME_MS = 32;
/** Zero stays for a moment, until the app has finished sliding onto the screen. */
const WAIT_MS = 350;

/** A total that counts up from zero every time the app is opened, then behaves as a rolling amount. */
export function CountingAmount({ minor, hidden, spoken, color, digits, size = 64 }: { minor: number; hidden: boolean; spoken: string; color: string; digits: Digits; size?: number }) {
  const opens = useOpens((s) => s.count);
  const reduced = useReducedMotion();
  const [counted, setCounted] = useState({ opens: 0, progress: 0 });
  const still = reduced || hidden || minor <= 0;
  const done = still || (opens > 0 && counted.opens === opens && counted.progress >= 1);

  useEffect(() => {
    if (opens === 0 || done) return;
    const start = Date.now() + WAIT_MS;
    const length = countUpMs(minor);
    const timer = setInterval(() => {
      const progress = Math.min(1, Math.max(0, Date.now() - start) / length);
      setCounted({ opens, progress });
      if (progress >= 1) clearInterval(timer);
    }, FRAME_MS);
    return () => clearInterval(timer);
    // A new total while counting starts over; a finished count is left to the rolling digits.
  }, [done, minor, opens]);

  const text = hidden ? '৳••••' : formatMoney(minor);
  if (done) return <RollingAmount text={text} spoken={spoken} color={color} digits={digits} size={size} />;
  const fit = Math.round(size * Math.min(1, 8.5 / Math.max(1, text.length)));
  const height = Math.round(fit * 1.25);
  const progress = counted.opens === opens ? counted.progress : 0;
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={spoken} style={{ height: Math.round(size * 1.25), justifyContent: 'flex-end' }}>
      <Text allowFontScaling={false} numberOfLines={1} style={{ height, lineHeight: height, fontSize: fit, color, fontFamily: fonts.heavy, includeFontPadding: false }}>
        {localizeDigits(formatMoney(countUpValue(minor, progress)), digits)}
      </Text>
    </View>
  );
}
