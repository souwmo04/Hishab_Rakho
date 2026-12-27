import { Text, type TextProps } from 'react-native';

import { useColors } from '@/hooks/use-theme';
import { type as typeScale, type Colors, type TypeVariant } from '@/theme/tokens';

export interface TxtProps extends TextProps {
  variant?: TypeVariant;
  /** A colour token name. */
  tone?: keyof Colors;
  /** Fixed-width figures, so amounts line up. */
  tabular?: boolean;
  align?: 'left' | 'center' | 'right';
}

export function Txt({ variant = 'body', tone = 'ink', tabular, align, style, ...props }: TxtProps) {
  const colors = useColors();
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...props}
      style={[
        typeScale[variant],
        { color: colors[tone], textAlign: align, includeFontPadding: false },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}
