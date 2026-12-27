import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { useApp } from '@/store/app';
import { fonts, GUTTER, lightColors } from '@/theme/tokens';

import { Coin, COIN } from './coin';
import { FarBank, NearBank, Reflection } from './land';
import { PALETTES, planScene } from './plan';
import { Sky } from './sky';
import { during, LEAVE, settle } from './timing';
import { Boat, Kites, Rain, Rickshaw } from './travellers';

const LOGO = require('../../../../assets/images/splash.png') as number;
const LEAVE_AFTER_MS = 2700;
const LEAVE_MS = 380;
/** The clock runs longer than the scene, so nothing stops moving while it leaves. */
const CLOCK_MS = 6000;

/**
 * A coin is tossed out of the logo and becomes the sun over a river. It starts as an exact copy of the
 * native splash screen, so there is no visible hand-over, and a touch skips it.
 */
export function OpeningScene({ opens, onDone }: { opens: number; onDone: () => void }) {
  const { t } = useI18n();
  const { width: w, height: h } = useWindowDimensions();
  const name = useApp((s) => s.settings.userName);
  const [{ part, traveller, rain }] = useState(() => planScene(new Date(), opens));
  const palette = PALETTES[part];
  const clock = useSharedValue(0);
  const leaving = useSharedValue(0);

  const leave = useCallback((delay: number) => {
    leaving.set(withDelay(delay, withTiming(1, { duration: LEAVE_MS, easing: LEAVE }, (finished) => {
      if (finished) scheduleOnRN(onDone);
    })));
  }, [leaving, onDone]);

  useEffect(() => {
    // One frame, so the copy is on screen before the native one goes.
    const frame = requestAnimationFrame(() => {
      SplashScreen.hide();
      clock.set(withTiming(CLOCK_MS, { duration: CLOCK_MS, easing: Easing.linear }));
      leave(LEAVE_AFTER_MS);
    });
    // Whatever happens to the animation, the app must never stay behind its scene.
    const limit = setTimeout(onDone, CLOCK_MS);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(limit);
    };
  }, [clock, leave, onDone]);

  // Leaves by flying into the coin.
  const scene = useAnimatedStyle(() => ({ opacity: 1 - leaving.get() ** 2, transform: [{ scale: 1 + leaving.get() * 0.7 }] }));
  const logo = useAnimatedStyle(() => ({ opacity: 1 - during(clock.get(), 200, 460), transform: [{ scale: 1 - 0.12 * during(clock.get(), 60, 180) + 0.5 * during(clock.get(), 180, 460) }] }));
  const title = useAnimatedStyle(() => {
    const p = during(clock.get(), 1000, 1500);
    return { opacity: during(clock.get(), 1000, 1250), transform: [{ translateY: (1 - settle(p)) * 26 }] };
  });

  const horizon = h * 0.66;
  const nearBank = h * 0.17;
  const coinTop = h * 0.33;
  return (
    <Animated.View
      onTouchStart={() => leave(0)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { zIndex: 10, overflow: 'hidden', backgroundColor: lightColors.cover, transformOrigin: `50% ${coinTop + COIN / 2}px` }, scene]}>
      <StatusBar style="light" />
      <Sky clock={clock} part={part} palette={palette} w={w} h={h} horizon={horizon} />
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, logo]}>
        <Image source={LOGO} style={{ width: 120, height: 120 }} fadeDuration={0} resizeMode="contain" />
      </Animated.View>
      <Coin clock={clock} palette={palette} moon={part === 'night'} from={h / 2 - COIN / 2} to={coinTop} />
      <FarBank clock={clock} part={part} palette={palette} w={w} horizon={horizon} />
      <Reflection clock={clock} palette={palette} top={horizon} />
      {traveller === 'kites' ? <Kites clock={clock} w={w} top={h * 0.24} /> : null}
      {traveller === 'boat' ? <Boat clock={clock} w={w} y={horizon + (h - horizon - nearBank) * 0.62} palette={palette} /> : null}
      <NearBank clock={clock} palette={palette} w={w} height={nearBank} />
      {traveller === 'rickshaw' ? <Rickshaw clock={clock} w={w} bottom={nearBank * 0.62} /> : null}
      {rain ? <Rain clock={clock} w={w} h={h} /> : null}
      <Animated.View style={[{ position: 'absolute', top: h * 0.11, left: GUTTER, right: GUTTER, alignItems: 'center' }, title]}>
        <Txt allowFontScaling={false} numberOfLines={1} style={{ color: palette.ink, fontFamily: fonts.semibold, fontSize: 18, lineHeight: 28 }}>
          {name ? t(`good_${part}_name`, { name }) : t(`good_${part}`)}
        </Txt>
        <Txt allowFontScaling={false} style={{ color: palette.ink, fontFamily: fonts.heavy, fontSize: 44, lineHeight: 62 }}>{t('app_name')}</Txt>
      </Animated.View>
    </Animated.View>
  );
}
