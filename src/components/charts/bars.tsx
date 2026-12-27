import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { haptic } from '@/services/haptics';

import { Press } from '../ui/press';
import { Txt } from '../ui/txt';

export interface Bar {
  key: string;
  value: number;
  /** Text under the bar. Leave empty to thin out crowded axes. */
  label: string;
  /** Read aloud by screen readers. */
  spoken: string;
}

interface BarsProps {
  bars: Bar[];
  height: number;
  color: string;
  selectedColor: string;
  baseline: string;
  labelColor: string;
  selected?: string | null;
  onSelect?: (key: string) => void;
}

function Column({ ratio, index, color, max }: { ratio: number; index: number; color: string; max: number }) {
  const reduced = useReducedMotion();
  const h = useSharedValue(0);
  // A real amount always shows at least a sliver; an empty day shows nothing.
  const target = ratio > 0 ? Math.max(4, ratio * max) : 0;
  useEffect(() => {
    h.set(reduced ? target : withDelay(Math.min(index * 12, 200), withSpring(target, { damping: 22, stiffness: 190, overshootClamping: true })));
  }, [h, index, reduced, target]);
  const style = useAnimatedStyle(() => ({ height: Math.max(0, h.get()) }));
  return <Animated.View style={[{ backgroundColor: color, borderTopLeftRadius: 4, borderTopRightRadius: 4, alignSelf: 'stretch' }, style]} />;
}

/** Vertical bars from a zero baseline. Every column is a full-height tap target. */
export function Bars({ bars, height, color, selectedColor, baseline, labelColor, selected, onSelect }: BarsProps) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const slot = bars.length ? width / bars.length : 0;
  const barWidth = Math.max(2, Math.min(26, slot - (slot > 14 ? 8 : 2)));
  const hasLabels = bars.some((b) => b.label);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', height, borderBottomWidth: 1, borderBottomColor: baseline }}>
        {width > 0
          ? bars.map((bar, index) => (
              <Press
                key={bar.key}
                shrink={1}
                disabled={!onSelect}
                accessibilityLabel={bar.spoken}
                accessibilityState={{ selected: bar.key === selected, disabled: false }}
                onPress={() => {
                  haptic.tap();
                  onSelect?.(bar.key);
                }}
                style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', opacity: 1 }}>
                <View style={{ width: barWidth }}>
                  <Column ratio={bar.value / max} index={index} max={height - 2} color={bar.key === selected ? selectedColor : color} />
                </View>
              </Press>
            ))
          : null}
      </View>
      {hasLabels ? (
        <View style={{ flexDirection: 'row', height: 20, marginTop: 4 }}>
          {bars.map((bar) => (
            <View key={bar.key} style={{ flex: 1, alignItems: 'center' }}>
              {bar.label ? (
                <Txt variant="meta" allowFontScaling={false} numberOfLines={1} align="center" style={{ width: Math.max(slot, 34), fontSize: 12, lineHeight: 18, color: bar.key === selected ? selectedColor : labelColor }}>
                  {bar.label}
                </Txt>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
