import { useColorScheme } from 'react-native';

import { useApp } from '@/store/app';
import { darkColors, HUES, lightColors, type Colors, type Hue } from '@/theme/tokens';

export function useIsDark(): boolean {
  const system = useColorScheme();
  const theme = useApp((s) => s.settings.theme);
  return theme === 'system' ? system === 'dark' : theme === 'dark';
}

export function useColors(): Colors {
  return useIsDark() ? darkColors : lightColors;
}

export function useHue(): (hue: string | null | undefined) => string {
  const index = useIsDark() ? 1 : 0;
  const neutral = useColors().inkMuted;
  return (hue) => HUES[hue as Hue]?.[index] ?? neutral;
}
