import { useState } from 'react';
import { View } from 'react-native';

import { haptic } from '@/services/haptics';

import { Press } from '../ui/press';
import { Txt } from '../ui/txt';

import { GrowBar } from './grow-bar';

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
                {/* A real amount always shows at least a sliver; an empty day shows nothing. */}
                <GrowBar
                  width={barWidth}
                  height={bar.value > 0 ? Math.max(4, (bar.value / max) * (height - 2)) : 0}
                  delay={(index / bars.length) * 420}
                  color={bar.key === selected ? selectedColor : color}
                />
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
