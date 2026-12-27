import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { fonts, GUTTER, lightColors } from '@/theme/tokens';

const STITCHES = 14;
const SEW_MS = 700;
const OPEN_AFTER_MS = 950;
const OPEN_MS = 520;
const LOGO = require('../../../assets/images/splash.png') as number;

function Stitch({ index, sewn }: { index: number; sewn: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, sewn.get() * (STITCHES + 3) - index) / 3);
    return { opacity: p, transform: [{ translateY: (1 - p) * -16 }, { scaleY: 0.3 + 0.7 * p }] };
  });
  return <Animated.View style={[{ width: 5, height: 26, borderRadius: 3, backgroundColor: lightColors.marigold }, style]} />;
}

/**
 * The app opens like the ledger it is: the binding is sewn down the spine, the name is written, and the
 * red cover turns on that spine to show the page. It starts as an exact copy of the native splash
 * screen, so there is no visible hand-over. A touch opens it at once.
 */
export function OpeningCover({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const sewn = useSharedValue(0);
  const written = useSharedValue(0);
  const turn = useSharedValue(0);

  const open = useCallback((delay: number) => {
    turn.set(withDelay(delay, withTiming(1, { duration: OPEN_MS, easing: Easing.bezier(0.55, 0, 0.7, 0.4) }, (finished) => {
      if (finished) scheduleOnRN(onDone);
    })));
  }, [onDone, turn]);

  const start = useCallback(() => {
    SplashScreen.hide();
    sewn.set(withTiming(1, { duration: SEW_MS }));
    written.set(withDelay(180, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })));
    open(OPEN_AFTER_MS);
  }, [open, sewn, written]);

  useEffect(() => {
    // One frame, so the copy is on screen before the native one goes.
    const frame = requestAnimationFrame(start);
    // Whatever happens to the animation, the app must never stay behind its cover.
    const limit = setTimeout(onDone, 4000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(limit);
    };
  }, [onDone, start]);

  const cover = useAnimatedStyle(() => ({
    transformOrigin: 'left',
    transform: [{ perspective: 1400 }, { rotateY: `${turn.get() * -92}deg` }],
  }));
  const shade = useAnimatedStyle(() => ({ opacity: interpolate(turn.get(), [0, 1], [0, 0.45]) }));
  const logo = useAnimatedStyle(() => ({ transform: [{ translateY: written.get() * -34 }] }));
  const name = useAnimatedStyle(() => ({ opacity: written.get(), transform: [{ translateY: (1 - written.get()) * 18 }] }));

  return (
    <Animated.View
      onTouchStart={() => open(0)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { zIndex: 10, backgroundColor: lightColors.cover, alignItems: 'center', justifyContent: 'center' }, cover]}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', left: GUTTER, top: insets.top, bottom: insets.bottom, justifyContent: 'space-evenly' }}>
        {Array.from({ length: STITCHES }, (_, i) => <Stitch key={i} index={i} sewn={sewn} />)}
      </View>
      <Animated.View style={logo}>
        <Image source={LOGO} style={{ width: 120, height: 120 }} fadeDuration={0} resizeMode="contain" />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', top: '50%', marginTop: 40 }, name]}>
        <Txt allowFontScaling={false} style={{ color: '#FFFFFF', fontFamily: fonts.heavy, fontSize: 34, lineHeight: 46 }}>{t('app_name')}</Txt>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, shade]} />
    </Animated.View>
  );
}
