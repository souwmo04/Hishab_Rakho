import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { fonts } from '@/theme/tokens';

import type { Palette } from './plan';
import { during, easeOut, settle, type Clock } from './timing';

export const COIN = 128;
const RAYS = COIN * 3.4;
const WEDGES = 14;

export function Rays({ color, beams, size = RAYS }: { color: string; beams: boolean; size?: number }) {
  const c = RAYS / 2;
  const wedge = Math.PI / WEDGES / 2;
  const paths = Array.from({ length: WEDGES }, (_, i) => {
    const a = (i / WEDGES) * Math.PI * 2;
    const r = i % 2 ? c * 0.78 : c;
    const at = (angle: number, radius: number) => `${(c + Math.cos(angle) * radius).toFixed(1)} ${(c + Math.sin(angle) * radius).toFixed(1)}`;
    return <Path key={i} d={`M${at(a - wedge, COIN * 0.4)} L${at(a - wedge, r)} L${at(a + wedge, r)} L${at(a + wedge, COIN * 0.4)}Z`} fill="url(#ray)" />;
  });
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${RAYS} ${RAYS}`}>
      <Defs>
        <RadialGradient id="ray" gradientUnits="userSpaceOnUse" cx={c} cy={c} r={c}>
          <Stop offset="0.3" stopColor={color} stopOpacity="0.6" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="glow" gradientUnits="userSpaceOnUse" cx={c} cy={c} r={c * 0.72}>
          <Stop offset="0.36" stopColor={color} stopOpacity="0.75" />
          <Stop offset="0.6" stopColor={color} stopOpacity="0.25" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c} r={c * 0.72} fill="url(#glow)" />
      {/* The moon only glows. */}
      {beams ? <G>{paths}</G> : null}
    </Svg>
  );
}

export function CoinFace({ palette, size = COIN }: { palette: Palette; size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 128 128">
        <Defs>
          <LinearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={palette.coin[0]} />
            <Stop offset="1" stopColor={palette.coin[1]} />
          </LinearGradient>
        </Defs>
        <Circle cx="64" cy="64" r="63" fill={palette.rim} />
        <Circle cx="64" cy="62" r="60" fill="url(#gold)" />
        <Circle cx="64" cy="62" r="49" fill="none" stroke={palette.rim} strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="1 6" strokeLinecap="round" />
        <Path d="M22 48 A45 45 0 0 1 60 17" fill="none" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="5" strokeLinecap="round" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.sign, { paddingBottom: size * 0.05 }]}>
        <Text allowFontScaling={false} style={{ fontFamily: fonts.heavy, fontSize: size * 0.55, lineHeight: size * 0.72, color: palette.rim, includeFontPadding: false }}>৳</Text>
      </View>
    </View>
  );
}

/** The taka coin is tossed up out of the logo and stays in the sky as the sun, or at night as the moon. */
export function Coin({ clock, palette, moon, from, to }: { clock: Clock; palette: Palette; moon: boolean; from: number; to: number }) {
  const place = useAnimatedStyle(() => {
    const ms = clock.get();
    const p = during(ms, 180, 1080);
    const lift = 4 * p * (1 - p) * 130;
    return { transform: [{ translateY: from + (to - from) * easeOut(p) - lift }] };
  });
  const face = useAnimatedStyle(() => {
    const ms = clock.get();
    const p = easeOut(during(ms, 180, 1160));
    const pulse = ms > 1160 ? 1 + 0.02 * Math.sin((ms - 1160) / 260) : 1;
    return { opacity: during(ms, 120, 220), transform: [{ perspective: 700 }, { rotateX: `${(1 - p) * 1080}deg` }, { scale: (0.5 + 0.5 * settle(during(ms, 120, 700))) * pulse }] };
  });
  const rays = useAnimatedStyle(() => {
    const ms = clock.get();
    const p = during(ms, 900, 1500);
    return { opacity: p, transform: [{ scale: 0.4 + 0.6 * settle(p) }, { rotate: `${ms * 0.012}deg` }] };
  });
  return (
    <Animated.View style={[styles.place, place]}>
      <Animated.View style={[styles.rays, rays]}><Rays color={palette.rays} beams={!moon} /></Animated.View>
      <Animated.View style={face}>
        <CoinFace palette={palette} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', top: 0, left: 0, right: 0, height: COIN, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: RAYS, height: RAYS, top: (COIN - RAYS) / 2 },
  sign: { alignItems: 'center', justifyContent: 'center' },
});
