import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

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
}

function Arc({ start, size, color, reveal, radius, thickness, center, dimmed }: ArcProps) {
  const circumference = 2 * Math.PI * radius;
  const animatedProps = useAnimatedProps(() => {
    // The ring draws clockwise; each slice waits for the ones before it.
    const shown = Math.min(size, Math.max(0, reveal.get() - start));
    return { strokeDasharray: [shown * circumference, circumference] };
  });
  return (
    <AnimatedCircle
      cx={center} cy={center} r={radius} fill="none" stroke={color} strokeWidth={thickness} opacity={dimmed ? 0.3 : 1}
      strokeDashoffset={-start * circumference}
      animatedProps={animatedProps}
    />
  );
}

export function Donut({ slices, size, thickness = 22, selected, children }: { slices: Slice[]; size: number; thickness?: number; selected?: string | null; children?: ReactNode }) {
  const reduced = useReducedMotion();
  const reveal = useSharedValue(0);
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const signature = slices.map((s) => `${s.key}:${s.value}`).join('|');
  useEffect(() => {
    reveal.set(0);
    reveal.set(reduced ? 1 : withTiming(1, { duration: 750 }));
  }, [reduced, reveal, signature]);
  const radius = (size - thickness) / 2;
  const gap = slices.length > 1 ? 2 / (2 * Math.PI * radius) : 0;
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, s) => sum + s.value, 0) / total);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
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
          />
        ))}
      </Svg>
      {children}
    </View>
  );
}
