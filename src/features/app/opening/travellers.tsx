import { View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { Palette } from './plan';
import { during, easeOut, sway, type Clock } from './timing';

const RED = '#C41E3A';
const YELLOW = '#F6B93B';
const GREEN = '#0B7A5E';
const SKIN = '#7A4A32';
const WHITE = '#FFF8EC';

export function BoatArt({ size }: { size: number }) {
  return (
    <Svg width={size} height={(size * 170) / 190} viewBox="0 0 190 170">
      <Path d="M96 138 V14" stroke="#4A2A1C" strokeWidth="5" strokeLinecap="round" />
      <Path d="M100 18 Q160 48 152 112 Q126 120 100 112Z" fill={RED} />
      <Path d="M100 50 Q136 58 154 78 L153 96 Q128 82 100 80Z" fill={YELLOW} />
      <Path d="M92 28 Q58 58 60 108 Q76 114 92 110Z" fill={WHITE} />
      <Path d="M36 138 Q38 110 66 110 Q94 110 96 138Z" fill="#B9803F" />
      <Path d="M46 138 Q48 119 66 118 M57 138 Q58 122 66 118 M75 138 Q75 122 66 118 M86 138 Q85 119 66 118" stroke="#7D5226" strokeWidth="2" fill="none" />
      <Circle cx="140" cy="112" r="7" fill={SKIN} />
      <Path d="M131 140 Q131 119 140 119 Q150 119 149 140Z" fill={GREEN} />
      <Path d="M146 122 L170 158" stroke="#4A2A1C" strokeWidth="3.5" strokeLinecap="round" />
      <Path d="M4 122 Q26 138 60 138 H140 Q170 136 186 114 Q180 156 146 160 H48 Q14 158 4 122Z" fill="#3B1D14" />
      <Path d="M14 137 Q30 147 60 147 H142 Q166 145 178 132" stroke={YELLOW} strokeWidth="3" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** A nouka with a patched sail, rocking on the river. */
export function Boat({ clock, w, y, palette }: { clock: Clock; w: number; y: number; palette: Palette }) {
  const size = 190;
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: -size + (w * 0.62 + size) * easeOut(during(clock.get(), 500, 3600)) }] }));
  const rock = useAnimatedStyle(() => ({ transform: [{ translateY: 2.5 * sway(clock.get(), 1700) }, { rotate: `${2 * sway(clock.get(), 2100, 300)}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top: y - 148 }, move]}>
      <Animated.View style={[{ transformOrigin: '50% 95%' }, rock]}>
        <BoatArt size={size} />
      </Animated.View>
      <View style={{ position: 'absolute', left: 26, top: 158, width: 140, height: 5, borderRadius: 3, backgroundColor: palette.shine, opacity: 0.6 }} />
    </Animated.View>
  );
}

function Wheel({ turn, x, size }: { turn: SharedValue<number>; x: number; size: number }) {
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, bottom: 0, width: size, height: size }, spin]}>
      <Svg width={size} height={size} viewBox="0 0 60 60">
        <Circle cx="30" cy="30" r="27" fill="none" stroke="#2A1518" strokeWidth="5" />
        <Circle cx="30" cy="30" r="23" fill="none" stroke="#D9D3CC" strokeWidth="1.5" />
        <Path d="M30 5V55 M5 30H55 M12.3 12.3L47.7 47.7 M47.7 12.3L12.3 47.7" stroke="#D9D3CC" strokeWidth="1.8" />
        <Circle cx="30" cy="30" r="5" fill={YELLOW} />
      </Svg>
    </Animated.View>
  );
}

const RICKSHAW = 230;

/** Drawn 230 by 160. `turn` is how far the wheels have rolled, in degrees. */
export function RickshawArt({ clock, turn }: { clock: Clock; turn: SharedValue<number> }) {
  const jolt = useAnimatedStyle(() => ({ transform: [{ translateY: 1.6 * sway(clock.get(), 330) }] }));
  return (
    <View style={{ width: RICKSHAW, height: 160 }}>
      <Wheel turn={turn} x={30} size={62} />
      <Wheel turn={turn} x={162} size={58} />
      <Animated.View style={jolt}>
        <Svg width={RICKSHAW} height={160} viewBox="0 0 230 160">
          <Path d="M62 129 L118 126 L150 92 M118 126 L132 78 M132 88 L176 80 L190 131 M172 70 L178 84" stroke="#2A1518" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M172 70 L160 64" stroke="#2A1518" strokeWidth="5" strokeLinecap="round" />
          <Path d="M24 58 Q30 12 78 14 Q104 16 108 40 L92 52 Q70 44 58 88 H28Z" fill={RED} />
          <Path d="M35 58 Q42 24 78 23 M47 72 Q54 34 92 32" stroke={YELLOW} strokeWidth="3.5" fill="none" strokeDasharray="2 7" strokeLinecap="round" />
          <Path d="M26 84 H98 Q104 84 104 92 L98 116 H34 Q24 106 26 84Z" fill={GREEN} />
          <Path d="M30 92 H99" stroke={YELLOW} strokeWidth="4" strokeLinecap="round" />
          <Path d="M50 104 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M70 104 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0" fill={YELLOW} />
          <Circle cx="80" cy="55" r="9" fill={SKIN} />
          <Path d="M68 86 Q68 64 80 64 Q93 64 94 86Z" fill={YELLOW} />
          <Circle cx="146" cy="36" r="9.5" fill={SKIN} />
          <Path d="M136 33 Q138 23 147 24 Q157 25 156 34Z" fill={WHITE} />
          <Path d="M126 80 Q126 48 143 47 Q155 48 152 64 L146 82Z" fill={WHITE} />
          <Path d="M148 54 L163 66" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
          <Path d="M128 78 L148 82 L154 104 L146 126" stroke="#3D6FD1" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** A painted cycle rickshaw on the near road. */
export function Rickshaw({ clock, w, bottom }: { clock: Clock; w: number; bottom: number }) {
  const size = RICKSHAW;
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: -size + (w * 0.5 + size * 0.88) * easeOut(during(clock.get(), 450, 3600)) }] }));
  const turn = useDerivedValue(() => easeOut(during(clock.get(), 450, 3600)) * 900);
  return (
    <Animated.View style={[{ position: 'absolute', bottom, width: size, height: 160 }, move]}>
      <RickshawArt clock={clock} turn={turn} />
    </Animated.View>
  );
}

export function Kite({ clock, x, y, size, delay, colors, id, climb = 420 }: { clock: Clock; x: number; y: number; size: number; delay: number; colors: [string, string]; id: string; climb?: number }) {
  const style = useAnimatedStyle(() => {
    const ms = clock.get();
    const up = easeOut(during(ms, delay, delay + 1500));
    return { opacity: during(ms, delay, delay + 250), transform: [{ translateX: x + 12 * sway(ms, 2600, delay) }, { translateY: y + (1 - up) * climb + 9 * sway(ms, 1900, delay) }, { rotate: `${12 + 9 * sway(ms, 2300, delay)}deg` }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', transformOrigin: '50% 30%' }, style]}>
      <Svg width={size} height={size * 2} viewBox="0 0 80 160">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0.5" stopColor={colors[0]} />
            <Stop offset="0.5" stopColor={colors[1]} />
          </LinearGradient>
        </Defs>
        <Path d="M40 84 Q30 104 42 120 Q54 136 40 156" stroke={colors[0]} strokeWidth="2.5" fill="none" />
        <G fill={colors[1]}>
          <Path d="M36 104 l-9 -5 v10Z M36 104 l9 -5 v10Z M47 130 l-9 -5 v10Z M47 130 l9 -5 v10Z" />
        </G>
        <Path d="M40 2 L78 42 L40 84 L2 42Z" fill={`url(#${id})`} />
        <Path d="M40 2 V84 M4 42 Q40 22 76 42" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2" fill="none" />
        <Circle cx="40" cy="42" r="8" fill="#FFFFFF" fillOpacity="0.9" />
      </Svg>
    </Animated.View>
  );
}

export function Kites({ clock, w, top }: { clock: Clock; w: number; top: number }) {
  return (
    <>
      <Kite id="k1" clock={clock} x={w * 0.05} y={top + 60} size={84} delay={620} colors={[RED, YELLOW]} />
      <Kite id="k2" clock={clock} x={w * 0.73} y={top} size={70} delay={820} colors={[GREEN, WHITE]} />
      <Kite id="k3" clock={clock} x={w * 0.68} y={top + 200} size={52} delay={1020} colors={['#7257C9', YELLOW]} />
    </>
  );
}

/** Two sheets of slanted lines falling at different speeds. */
export function Rain({ clock, w, h }: { clock: Clock; w: number; h: number }) {
  const near = useAnimatedStyle(() => ({ opacity: 0.55 * during(clock.get(), 700, 1100), transform: [{ translateY: ((clock.get() * 0.9) % h) - h }] }));
  const far = useAnimatedStyle(() => ({ opacity: 0.35 * during(clock.get(), 700, 1100), transform: [{ translateY: ((clock.get() * 0.6) % h) - h }] }));
  const drops = (count: number, length: number) => {
    let d = '';
    for (let i = 0; i < count; i++) {
      const x = ((i * 97) % 100) / 100 * w * 1.1;
      const y = ((i * 61) % 100) / 100 * h;
      // Drawn twice, one height apart, so the loop has no seam.
      for (const top of [y, y + h]) d += `M${x.toFixed(0)} ${top.toFixed(0)}l${-length * 0.22} ${length}`;
    }
    return d;
  };
  return [{ style: near, d: drops(38, 26), width: 2 }, { style: far, d: drops(46, 15), width: 1.4 }].map(({ style, d, width }, i) => (
    <Animated.View key={i} style={[{ position: 'absolute', left: 0, top: 0 }, style]}>
      <Svg width={w} height={h * 2}><Rect width={0} height={0} /><Path d={d} stroke="#FFFFFF" strokeWidth={width} strokeLinecap="round" /></Svg>
    </Animated.View>
  ));
}
