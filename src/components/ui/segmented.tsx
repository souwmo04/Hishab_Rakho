import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withSpring } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { radius } from '@/theme/tokens';

import { Press } from './press';
import { Txt } from './txt';

interface SegmentedProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  const colors = useColors();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const cell = width / options.length;
  const x = Math.max(0, options.findIndex((o) => o.value === value)) * cell;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: reduced ? x : withSpring(x, { damping: 26, stiffness: 320 }) }] }));
  return (
    <View accessibilityRole="tablist" style={{ backgroundColor: colors.sunken, borderRadius: radius.md, padding: 3 }}>
      <View style={{ flexDirection: 'row' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: cell, borderRadius: radius.md - 3, backgroundColor: colors.sheet }, thumb]} /> : null}
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Press
              key={option.value}
              shrink={1}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => {
                if (selected) return;
                haptic.tap();
                onChange(option.value);
              }}
              style={{ flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
              <Txt variant="label" tone={selected ? 'ink' : 'inkMuted'} numberOfLines={1} adjustsFontSizeToFit>
                {option.label}
              </Txt>
            </Press>
          );
        })}
      </View>
    </View>
  );
}
