import { View } from 'react-native';

import { useColors, useHue } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { HUE_NAMES, radius, space } from '@/theme/tokens';

import { Icon, ITEM_ICONS } from './ui/icon';
import { Press } from './ui/press';

export function ColorPicker({ value, onChange }: { value: string; onChange: (hue: string) => void }) {
  const hue = useHue();
  const colors = useColors();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {HUE_NAMES.map((name) => (
        <Press
          key={name}
          accessibilityRole="radio"
          accessibilityLabel={name}
          accessibilityState={{ checked: name === value }}
          onPress={() => {
            haptic.tap();
            onChange(name);
          }}
          style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: hue(name), alignItems: 'center', justifyContent: 'center' }}>
          {name === value ? <Icon name="check" size={22} color={colors.sheet} strokeWidth={3} /> : null}
        </Press>
      ))}
    </View>
  );
}

export function IconPicker({ value, hueName, onChange }: { value: string; hueName: string; onChange: (icon: string) => void }) {
  const hue = useHue();
  const colors = useColors();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {Object.keys(ITEM_ICONS).map((name) => {
        const selected = name === value;
        return (
          <Press
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={name.replace('_', ' ')}
            accessibilityState={{ checked: selected }}
            onPress={() => {
              haptic.tap();
              onChange(name);
            }}
            style={{ width: 46, height: 46, borderRadius: radius.md, backgroundColor: selected ? hue(hueName) : colors.sheet, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={name} size={21} color={selected ? colors.sheet : colors.ink} />
          </Press>
        );
      })}
    </View>
  );
}
