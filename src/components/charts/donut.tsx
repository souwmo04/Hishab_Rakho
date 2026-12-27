import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useDerivedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useGrow } from './use-grow';

/** How much thicker the chosen slice becomes. */
const LIFT = 8;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface Slice {
  key: string;
  value: number;
  color: string;
}

interface ArcProps {
  start: number;
  size: number;
  color: string;
  reveal: SharedValue<number>;
  radius: number;
  thickness: number;
  center: number;
  dimmed: boolean;
  lifted: boolean;
}

function Arc({ start, size, color, reveal, radius, thickness, center, dimmed, lifted }: ArcProps) {
  const circumference = 2 * Math.PI * radius;
  const width = useDerivedValue(() => withTiming(lifted ? thickness + LIFT : thickness, { duration: 200 }));
  const opacity = useDerivedValue(() => withTiming(dimmed ? 0.3 : 1, { duration: 200 }));
  const animatedProps = useAnimatedProps(() => {
    // The ring draws clockwise; each slice waits for the ones before it.
    const shown = Math.min(size, Math.max(0, reveal.get() - start));
    return {
      strokeDasharray: [shown * circumference, circumference],
      strokeWidth: width.get(),
      opacity: opacity.get(),
    };
  });
  return (
    <AnimatedCircle
      cx={center} cy={center} r={radius} fill="none" stroke={color}
      strokeDashoffset={-start * circumference}
      animatedProps={animatedProps}
    />
  );
}

export function Donut({ slices, size, thickness = 22, selected, children }: { slices: Slice[]; size: number; thickness?: number; selected?: string | null; children?: ReactNode }) {
  const reveal = useGrow(1, { duration: 900 });
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = (size - thickness - LIFT) / 2;
  const gap = slices.length > 1 ? 2 / (2 * Math.PI * radius) : 0;
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, s) => sum + s.value, 0) / total);
  // The ring turns into place while it is drawn.
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${-90 - (1 - reveal.get()) * 70}deg` }] }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute' }, spin]}>
        <Svg width={size} height={size}>
          {slices.map((slice, i) => (
            <Arc
              key={slice.key}
              start={starts[i]}
              size={Math.max(0.002, slice.value / total - gap)}
              color={slice.color}
              reveal={reveal}
              radius={radius}
              thickness={thickness}
              center={size / 2}
              dimmed={!!selected && selected !== slice.key}
              lifted={selected === slice.key}
            />
          ))}
        </Svg>
      </Animated.View>
      {children}
    </View>
  );
}
