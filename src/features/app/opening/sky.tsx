import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { DayPart, Palette } from './plan';
import { during, easeOut, sway, type Clock } from './timing';

/** Fixed places, as shares of the width and of the sky's height. */
const STARS = [[0.08, 0.1], [0.2, 0.26], [0.31, 0.08], [0.44, 0.18], [0.6, 0.06], [0.72, 0.22], [0.86, 0.11], [0.94, 0.31], [0.14, 0.48], [0.05, 0.66], [0.27, 0.6], [0.79, 0.5], [0.9, 0.63], [0.68, 0.72], [0.36, 0.76]];

/** `after` keeps stars out of the left part of the sky, as a share of the width. */
export function Stars({ clock, w, h, after = 0 }: { clock: Clock; w: number; h: number; after?: number }) {
  const some = useAnimatedStyle(() => ({ opacity: 0.65 + 0.35 * sway(clock.get(), 1300) }));
  const others = useAnimatedStyle(() => ({ opacity: 0.65 - 0.35 * sway(clock.get(), 1300) }));
  return [some, others].map((style, half) => (
    <Animated.View key={half} style={[StyleSheet.absoluteFill, style]}>
      <Svg width={w} height={h}>
        {STARS.filter(([x], i) => i % 2 === half && x >= after).map(([x, y], i) => <Circle key={i} cx={x * w} cy={y * h} r={1.4 + (i % 3) * 0.7} fill="#FFFFFF" />)}
      </Svg>
    </Animated.View>
  ));
}

export function Cloud({ clock, x, y, size, speed, strength }: { clock: Clock; x: number; y: number; size: number; speed: number; strength: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x + clock.get() * speed }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top: y, opacity: strength }, style]}>
      <Svg width={size} height={size * 0.42} viewBox="0 0 100 42">
        <G fill="#FFFFFF">
          <Ellipse cx="30" cy="28" rx="26" ry="12" />
          <Ellipse cx="66" cy="29" rx="30" ry="11" />
          <Circle cx="44" cy="19" r="15" />
          <Circle cx="64" cy="21" r="12" />
        </G>
      </Svg>
    </Animated.View>
  );
}

function Birds({ clock, w, y, color }: { clock: Clock; w: number; y: number; color: string }) {
  const flock = useAnimatedStyle(() => ({ transform: [{ translateX: w * 0.2 + clock.get() * 0.045 }, { translateY: y - clock.get() * 0.012 }] }));
  const flap = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.72 + 0.28 * sway(clock.get(), 420) }] }));
  return (
    <Animated.View style={[{ position: 'absolute' }, flock]}>
      <Animated.View style={flap}>
        <Svg width={92} height={44} viewBox="0 0 92 44">
          <G fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <Path d="M50 14 Q57 5 63 13 Q69 5 76 14" />
            <Path d="M26 25 Q32 17 37 24 Q42 17 48 25" />
            <Path d="M4 37 Q9 30 14 36 Q19 30 24 37" />
          </G>
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

export function Sky({ clock, part, palette, w, h, horizon }: { clock: Clock; part: DayPart; palette: Palette; w: number; h: number; horizon: number }) {
  const dawnOfScene = useAnimatedStyle(() => ({ opacity: easeOut(during(clock.get(), 200, 760)) }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, dawnOfScene]}>
      <Svg width={w} height={h}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.sky[0]} />
            <Stop offset="0.55" stopColor={palette.sky[1]} />
            <Stop offset="1" stopColor={palette.sky[2]} />
          </LinearGradient>
        </Defs>
        <Rect width={w} height={horizon + 4} fill="url(#sky)" />
        <Rect y={horizon} width={w} height={h - horizon} fill={palette.river} />
      </Svg>
      {part === 'night' ? <Stars clock={clock} w={w} h={horizon} /> : (
        <>
          <Cloud clock={clock} x={-w * 0.05} y={horizon * 0.3} size={w * 0.36} speed={0.012} strength={0.55} />
          <Cloud clock={clock} x={w * 0.68} y={horizon * 0.42} size={w * 0.42} speed={-0.01} strength={0.45} />
          <Birds clock={clock} w={w} y={horizon * 0.37} color={palette.ink} />
        </>
      )}
    </Animated.View>
  );
}
