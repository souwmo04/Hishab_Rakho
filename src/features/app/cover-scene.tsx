import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Ellipse, G, Path } from 'react-native-svg';

import { haptic } from '@/services/haptics';
import { useOpens } from '@/store/opens';
import { GUTTER } from '@/theme/tokens';

import { CoinFace, Rays } from './opening/coin';
import { Palm } from './opening/land';
import { PALETTES, planScene, type Palette, type Traveller } from './opening/plan';
import { Cloud, Stars } from './opening/sky';
import { during, easeOut, settle, sway, type Clock } from './opening/timing';
import { BoatArt, Kite, RickshawArt } from './opening/travellers';

/** The scene slows to a stop after this long, so an open app does not keep drawing. */
const RUN_MS = 26_000;
const PASS_FROM = 900;
const PASS_TO = 20_000;
const SLOWING = Easing.bezier(0.35, 0.35, 0.75, 1);
/** Shades over the cover's own red. Darker only, so white text on top gains contrast. */
const FAR = 'rgba(0,0,0,0.09)';
const WATER = 'rgba(0,0,0,0.12)';
const LAND = 92;
/** On the short covers the land stays below the number and the coin. */
const LOW_LAND = 44;
/** Heavy digits are about this wide for their size, and amounts shrink to fit this many characters. */
const DIGIT = 0.5;
const FULL_SIZE_CHARS = 8.5;

/** Where the amount on a cover ends, so the scene can keep clear of it. */
export const amountEnd = (text: string, size: number) => GUTTER + Math.min(FULL_SIZE_CHARS, text.length) * size * DIGIT;

function Village({ lamps }: { lamps: boolean }) {
  return (
    <>
      {/* One opacity for the whole village, so overlapping shapes stay one silhouette. */}
      <G fill="#000000" opacity={0.15}>
        <Path d="M0 92 V80 Q70 72 140 80 Q210 86 280 78 Q340 72 400 80 V92Z" />
        <Ellipse cx="72" cy="76" rx="20" ry="13" />
        <Ellipse cx="352" cy="74" rx="24" ry="15" />
        <Path d="M22 82 V69 L18 70 L34 56 L50 70 L46 69 V82Z M292 82 V70 L288 71 L302 58 L316 71 L312 70 V82Z" />
        <Palm x={92} y={82} size={50} color="#000000" />
        <Palm x={104} y={82} size={36} color="#000000" lean={-1} />
        <Palm x={262} y={82} size={44} color="#000000" lean={-1} />
        <Palm x={382} y={82} size={54} color="#000000" lean={-1} />
      </G>
      {lamps ? <Path d="M31 73 h6 v7 h-6Z M299 74 h6 v7 h-6Z" fill="#FFD36B" fillOpacity={0.85} /> : null}
    </>
  );
}

function Land({ w, horizon, height, lamps }: { w: number; horizon: number; height: number; lamps: boolean }) {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: horizon - height, height }}>
      <Svg width={w} height={height} viewBox="0 0 400 92" preserveAspectRatio="none">
        <Path d="M0 92 V58 Q56 30 118 56 Q176 24 246 54 Q316 22 400 50 V92Z" fill={FAR} />
      </Svg>
      <Svg width={w} height={height} viewBox={height < LAND ? '0 0 800 92' : '0 0 400 92'} preserveAspectRatio="xMidYMax slice" style={StyleSheet.absoluteFill}>
        <Village lamps={lamps} />
        {height < LAND ? <G transform="translate(400 0)"><Village lamps={lamps} /></G> : null}
      </Svg>
    </View>
  );
}

function Ripple({ clock, x, y, width, index }: { clock: Clock; x: number; y: number; width: number; index: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: 6 * sway(clock.get(), 3600, index * 700) }, { scaleX: 0.85 + 0.15 * sway(clock.get(), 2700, index * 500) }] }));
  return <Animated.View style={[{ position: 'absolute', left: x, top: y, width, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.13)' }, style]} />;
}

/** Comes up from behind the bank, shines, and flips when touched. */
function SkyCoin({ clock, palette, moon, size, glow, top, from, quiet, onPress }: { clock: Clock; palette: Palette; moon: boolean; size: number; glow: number; top: number; from: number; quiet: boolean; onPress: () => void }) {
  const flip = useSharedValue(0);
  const rays = size * glow;
  const rise = useAnimatedStyle(() => {
    const ms = clock.get();
    return { opacity: during(ms, 0, 200) * (quiet ? 0.18 : 1), transform: [{ translateY: (from - top) * (1 - settle(during(ms, 100, 1500))) + 2.5 * sway(ms, 5200) }] };
  });
  const face = useAnimatedStyle(() => ({ transform: [{ perspective: 500 }, { rotateY: `${(1 - easeOut(during(clock.get(), 100, 1700))) * -720 + flip.get()}deg` }] }));
  const shine = useAnimatedStyle(() => ({ opacity: 0.42 * during(clock.get(), 900, 2200), transform: [{ rotate: `${clock.get() * 0.006}deg` }] }));
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', right: GUTTER, top, width: size, height: size }, rise]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (size - rays) / 2, top: (size - rays) / 2 }, shine]}>
        <Rays color={palette.rays} beams={!moon} size={rays} />
      </Animated.View>
      <Pressable
        hitSlop={8}
        onPress={() => {
          haptic.tap();
          flip.set(withTiming(Math.round(flip.get() / 360) * 360 + 720, { duration: 1100, easing: Easing.out(Easing.cubic) }));
          onPress();
        }}>
        <Animated.View style={face}><CoinFace palette={palette} size={size} /></Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function Passing({ clock, traveller, w, horizon }: { clock: Clock; traveller: Exclude<Traveller, 'kites'>; w: number; horizon: number }) {
  const scale = 0.34;
  const width = traveller === 'boat' ? 72 : 230 * scale;
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: -width - 10 + (w + width + 20) * during(clock.get(), PASS_FROM, PASS_TO) }] }));
  const rock = useAnimatedStyle(() => ({ transform: [{ translateY: 1.2 * sway(clock.get(), 1900) }, { rotate: `${2 * sway(clock.get(), 2300, 300)}deg` }] }));
  // One turn of a wheel for each length of its rim.
  const turn = useDerivedValue(() => (during(clock.get(), PASS_FROM, PASS_TO) * (w + width + 20) * 360) / (Math.PI * 60 * scale));
  if (traveller === 'boat') {
    return (
      <Animated.View style={[{ position: 'absolute', top: horizon - 58 }, move]}>
        <Animated.View style={[{ transformOrigin: '50% 95%' }, rock]}><BoatArt size={width} /></Animated.View>
      </Animated.View>
    );
  }
  return (
    <Animated.View style={[{ position: 'absolute', top: horizon - 160 * scale, width, height: 160 * scale }, move]}>
      <View style={{ transform: [{ scale }], transformOrigin: 'top left' }}><RickshawArt clock={clock} turn={turn} /></View>
    </Animated.View>
  );
}

/**
 * The opening scene, living on quietly behind the numbers on a red cover. Must be the first child of a
 * `Cover`. `horizon` is where the water starts, by default the cover's lower edge; `coinTop` is measured
 * from below the status bar, and `amountTo` is where the number ends: nothing bright is drawn behind it.
 */
export function CoverScene({ horizon: given, coinTop, amountTo, travels = false }: { horizon?: number; coinTop: number; amountTo: number; travels?: boolean }) {
  const { width: w } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const opens = useOpens((s) => s.count);
  const [height, setHeight] = useState(0);
  const clock = useSharedValue(0);
  const { part, traveller } = planScene(new Date(), opens);
  const palette = PALETTES[part];
  const horizon = given ?? height - 8;
  const short = given === undefined;
  const size = w < 380 || short ? 54 : 64;
  const top = insets.top + coinTop;
  const crowded = amountTo > w - GUTTER - size - 12;

  const run = (from: number) => {
    clock.set(from);
    clock.set(withTiming(RUN_MS, { duration: RUN_MS - from, easing: SLOWING }));
  };
  useEffect(() => {
    if (reduced) {
      clock.set(RUN_MS);
      return;
    }
    if (opens === 0) return;
    clock.set(0);
    clock.set(withTiming(RUN_MS, { duration: RUN_MS, easing: SLOWING }));
  }, [clock, opens, reduced]);

  return (
    <View
      pointerEvents="box-none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {height > 0 ? (
        <>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: part === 'night' ? 0.5 : 1 }]}>
            {/* A star next to an amount would read as a decimal point. */}
            {part === 'night' ? <Stars clock={clock} w={w} h={horizon} after={0.6} /> : (
              <>
                <Cloud clock={clock} x={w * (short ? 0.5 : 0.42)} y={insets.top + (short ? 4 : 34)} size={short ? 84 : 96} speed={0.0016} strength={0.1} />
                {short ? null : <Cloud clock={clock} x={w * 0.56} y={horizon - 118} size={120} speed={-0.0012} strength={0.08} />}
              </>
            )}
          </View>
          <SkyCoin
            clock={clock}
            palette={palette}
            moon={part === 'night'}
            size={size}
            glow={short ? 2.4 : 3.2}
            top={top}
            from={horizon}
            quiet={crowded}
            // Touching the coin after the scene has settled sends the traveller by once more.
            onPress={() => { if (!reduced && clock.get() >= RUN_MS) run(PASS_FROM); }}
          />
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {travels && traveller === 'kites' && amountTo < w * 0.58 ? (
              <>
                <Kite id="c1" clock={clock} x={w * 0.6} y={top - 12} size={26} delay={500} climb={150} colors={['#C41E3A', '#F6B93B']} />
                <Kite id="c2" clock={clock} x={w * 0.7} y={top + 58} size={20} delay={900} climb={110} colors={['#0B7A5E', '#FFF8EC']} />
              </>
            ) : null}
            <Land w={w} horizon={horizon} height={short ? LOW_LAND : LAND} lamps={part === 'night' || part === 'dusk'} />
            {travels && !reduced && traveller !== 'kites' ? <Passing clock={clock} traveller={traveller} w={w} horizon={horizon} /> : null}
            <View style={{ position: 'absolute', left: 0, right: 0, top: horizon, bottom: 0, backgroundColor: WATER }} />
            {short ? null : (
              <>
                {/* Between the day names and whatever comes next, never through words. */}
                <Ripple clock={clock} index={0} x={w * 0.1} y={horizon + 29} width={38} />
                <Ripple clock={clock} index={1} x={w * 0.46} y={horizon + 33} width={30} />
                <Ripple clock={clock} index={2} x={w * 0.77} y={horizon + 29} width={58} />
              </>
            )}
          </View>
        </>
      ) : null}
    </View>
  );
}
