import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PinPad } from '@/components/pin-pad';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { askBiometric, checkPin, PIN_LENGTH, useLock } from '@/services/lock';
import { GUTTER, space } from '@/theme/tokens';

export function LockScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const biometric = useLock((s) => s.biometric);
  const [pin, setPin] = useState('');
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

  const onKey = async (key: string) => {
    if (key === 'del' || key === 'clear') return setPin(key === 'del' ? pin.slice(0, -1) : '');
    if (pin.length >= PIN_LENGTH) return;
    const next = pin + key;
    setPin(next);
    setMessage(null);
    if (next.length < PIN_LENGTH) return;
    const result = await checkPin(next);
    if (result.ok) return open();
    haptic.warning();
    setShake((n) => n + 1);
    setPin('');
    setMessage(result.waitSeconds ? t('try_later', { n: result.waitSeconds }) : t('wrong_pin'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.lg, paddingHorizontal: GUTTER, gap: space.lg }}>
      <PinPad title={t('enter_pin')} message={message} pin={pin} onKey={(key) => void onKey(key)} shake={shake} />
      {biometric ? <Button kind="ghost" icon="fingerprint" label={t('use_biometric')} onPress={() => void tryBiometric()} /> : null}
    </View>
  );
}
