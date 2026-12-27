import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';

import type { DayPart, Palette } from './plan';
import { during, easeOut, settle, sway, type Clock } from './timing';

/** A palm: a bent trunk and drooping leaves, its foot at (0, 0). */
export function Palm({ x, y, size, color, lean = 1 }: { x: number; y: number; size: number; color: string; lean?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${(size / 100) * lean} ${size / 100})`} fill={color}>
      <Path d="M-3 0 Q2 -40 9 -72 L14 -71 Q9 -38 4 0Z" />
      <Path d="M12 -73 Q-8 -92 -27 -68 Q-9 -78 12 -70Z M12 -73 Q2 -104 -20 -98 Q2 -92 11 -70Z M12 -73 Q26 -106 44 -94 Q24 -93 13 -70Z M12 -73 Q36 -92 50 -64 Q34 -79 12 -70Z M12 -73 Q30 -72 32 -46 Q24 -64 11 -70Z M12 -73 Q-4 -72 -12 -48 Q-2 -64 13 -70Z" />
    </G>
  );
}

/** The far bank: hills, a village and palms, all in one colour like paper behind mist. */
export function FarBank({ clock, part, palette, w, horizon }: { clock: Clock; part: DayPart; palette: Palette; w: number; horizon: number }) {
  const back = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - easeOut(during(clock.get(), 420, 1000))) * 120 }] }));
  const front = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - settle(during(clock.get(), 520, 1180))) * 150 }] }));
  const h = 170;
  const lamp = part === 'night' || part === 'dusk' ? '#FFD36B' : palette.far;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: horizon - h, height: h, overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, back]}>
        <Svg width={w} height={h} viewBox={`0 0 400 ${h}`} preserveAspectRatio="none">
          <Path d={`M0 ${h} V120 Q50 84 110 112 Q170 78 240 110 Q310 74 400 104 V${h}Z`} fill={palette.far} />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, front]}>
        <Svg width={w} height={h} viewBox={`0 0 400 ${h}`} preserveAspectRatio="xMidYMax slice">
          <G fill={palette.near}>
            <Path d={`M0 ${h} V146 Q60 134 130 146 Q200 152 270 144 Q340 134 400 146 V${h}Z`} />
            <Ellipse cx="96" cy="140" rx="34" ry="24" />
            <Ellipse cx="352" cy="138" rx="42" ry="26" />
            <Path d="M22 148 V126 L16 128 L42 104 L68 128 L62 126 V148Z M284 148 V130 L279 132 L301 111 L323 132 L318 130 V148Z" />
          </G>
          <Rect x="37" y="130" width="10" height="11" rx="1.5" fill={lamp} />
          <Rect x="296" y="133" width="9" height="10" rx="1.5" fill={lamp} />
          <Palm x={118} y={148} size={92} color={palette.near} />
          <Palm x={138} y={148} size={66} color={palette.near} lean={-1} />
          <Palm x={262} y={148} size={80} color={palette.near} lean={-1} />
          <Palm x={384} y={148} size={98} color={palette.near} lean={-1} />
        </Svg>
      </Animated.View>
    </View>
  );
}

function Glint({ clock, top, width, index, color }: { clock: Clock; top: number; width: number; index: number; color: string }) {
  const style = useAnimatedStyle(() => {
    const ms = clock.get();
    return { opacity: during(ms, 1000 + index * 70, 1300 + index * 70) * (0.75 - index * 0.07), transform: [{ translateX: 5 * sway(ms, 1500, index * 310) }, { scaleX: 0.8 + 0.2 * sway(ms, 900, index * 230) }] };
  });
  return <Animated.View style={[{ position: 'absolute', top, alignSelf: 'center', width, height: 5, borderRadius: 3, backgroundColor: color }, style]} />;
}

/** The coin's light, broken up by the water. */
export function Reflection({ clock, palette, top }: { clock: Clock; palette: Palette; top: number }) {
  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center' }]}>
      {[104, 78, 118, 56, 84, 40].map((width, i) => <Glint key={i} clock={clock} index={i} top={top + 10 + i * 17} width={width} color={palette.shine} />)}
    </View>
  );
}

/** Kash flowers, which cover river banks in autumn. */
function Kash({ clock, left, height, offset, stem }: { clock: Clock; left: number; height: number; offset: number; stem: string }) {
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${4 + 5 * sway(clock.get(), 2300, offset)}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, bottom: 0, width: 60, height, transformOrigin: 'bottom' }, style]}>
      <Svg width={60} height={height} viewBox="0 0 60 120" preserveAspectRatio="none">
        <G fill="none" stroke={stem} strokeWidth="2">
          <Path d="M30 120 Q29 70 33 34 M26 120 Q20 82 14 56 M34 120 Q42 88 49 66" />
        </G>
        <G fill="#FFFFFF" fillOpacity="0.92">
          <Path d="M33 40 Q23 20 36 0 Q45 20 33 40Z M14 62 Q3 46 9 28 Q21 42 14 62Z M49 71 Q43 52 55 38 Q61 56 49 71Z" />
        </G>
      </Svg>
    </Animated.View>
  );
}

/** The near bank, where the road runs. */
export function NearBank({ clock, palette, w, height }: { clock: Clock; palette: Palette; w: number; height: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - settle(during(clock.get(), 560, 1240))) * height * 1.15 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: -40, height: height + 40 }, style]}>
      <Svg width={w} height={height + 40} viewBox="0 0 400 200" preserveAspectRatio="none">
        <Path d="M0 200 V22 Q90 2 200 14 Q310 26 400 8 V200Z" fill={palette.bankTop} />
        <Path d="M0 200 V58 Q110 38 220 50 Q320 60 400 44 V200Z" fill={palette.bank} />
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: height * 0.52 + 40, height: 1 }}>
        <Kash clock={clock} left={-6} height={118} offset={0} stem={palette.bankTop} />
        <Kash clock={clock} left={34} height={84} offset={500} stem={palette.bankTop} />
        <Kash clock={clock} left={w - 58} height={126} offset={900} stem={palette.bankTop} />
        <Kash clock={clock} left={w - 96} height={78} offset={1400} stem={palette.bankTop} />
      </View>
    </Animated.View>
  );
}
