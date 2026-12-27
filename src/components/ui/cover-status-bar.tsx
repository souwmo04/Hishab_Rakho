import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '@/hooks/use-theme';

/**
 * Light status bar icons while a red-covered screen is the visible one, on a red strip that keeps
 * them readable after the cover itself has scrolled away.
 */
export function CoverStatusBar() {
  const { top } = useSafeAreaInsets();
  const colors = useColors();
  return (
    <>
      {useIsFocused() ? <StatusBar style="light" /> : null}
      <View pointerEvents="none" style={{ position: 'absolute', zIndex: 1, top: 0, left: 0, right: 0, height: top, backgroundColor: colors.cover }} />
    </>
  );
}
