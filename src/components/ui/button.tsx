import type { StyleProp, ViewStyle } from 'react-native';

import { useColors } from '@/hooks/use-theme';
import { radius, space } from '@/theme/tokens';

import { Icon, type IconName } from './icon';
import { Press } from './press';
import { Txt } from './txt';

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'ghost';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, kind = 'primary', icon, disabled, style }: ButtonProps) {
  const colors = useColors();
  const look = {
    primary: { bg: colors.accent, fg: 'onAccent' },
    secondary: { bg: colors.sunken, fg: 'ink' },
    danger: { bg: colors.sunken, fg: 'danger' },
    ghost: { bg: 'transparent', fg: 'accent' },
  }[kind] as { bg: string; fg: 'onAccent' | 'ink' | 'danger' | 'accent' };
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      style={[
        { minHeight: 52, borderRadius: radius.md, backgroundColor: look.bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingHorizontal: space.lg },
        style,
      ]}>
      {icon ? <Icon name={icon} size={20} color={colors[look.fg]} /> : null}
      <Txt variant="body" tone={look.fg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontFamily: 'AnekBangla_600SemiBold', flexShrink: 1 }}>
        {label}
      </Txt>
    </Press>
  );
}

export function IconButton({ icon, label, onPress, color, size = 22, style }: { icon: IconName; label: string; onPress: () => void; color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return (
    <Press accessibilityLabel={label} onPress={onPress} hitSlop={4} style={[{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Icon name={icon} size={size} color={color ?? colors.ink} />
    </Press>
  );
}
