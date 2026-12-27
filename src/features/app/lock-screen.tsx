import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PinPad } from '@/components/pin-pad';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/hooks/use-i18n';
import { usePinEntry } from '@/hooks/use-pin-entry';
import { useColors, useIsDark } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { askBiometric, checkPin, useLock } from '@/services/lock';
import { GUTTER, space } from '@/theme/tokens';

export function LockScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const dark = useIsDark();
  const insets = useSafeAreaInsets();
  const biometric = useLock((s) => s.biometric);
  const [message, setMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const open = () => useLock.setState({ locked: false });

  const tryBiometric = useCallback(async () => {
    if (await askBiometric(t('unlock'), t('use_pin'))) open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (biometric) void tryBiometric();
  }, [biometric, tryBiometric]);

  const submit = async (value: string) => {
    const result = await checkPin(value);
    if (result.ok) return open();
    haptic.warning();
    setShake((n) => n + 1);
    reset();
    setMessage(result.waitSeconds ? t('try_later', { n: result.waitSeconds }) : t('wrong_pin'));
  };
  const { pin, onKey, reset } = usePinEntry({ onStart: () => setMessage(null), onComplete: (value) => void submit(value) });

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.lg, paddingHorizontal: GUTTER, gap: space.lg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <PinPad title={t('enter_pin')} message={message} pin={pin} onKey={onKey} shake={shake} />
      {biometric ? <Button kind="ghost" icon="fingerprint" label={t('use_biometric')} onPress={() => void tryBiometric()} /> : null}
    </View>
  );
}
