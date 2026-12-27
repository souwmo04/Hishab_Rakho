import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PinPad } from '@/components/pin-pad';
import { ToggleRow } from '@/components/ui/fields';
import { Card, Header, LinkRow, Rule } from '@/components/ui/layout';
import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { usePinEntry } from '@/hooks/use-pin-entry';
import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { askBiometric, biometricsAvailable, checkPin, removePin, setBiometric, setPin, useLock } from '@/services/lock';
import { showToast } from '@/store/toast';
import { GUTTER, space } from '@/theme/tokens';

/** `current` proves the owner is present before the PIN is changed or removed. */
type Step = { name: 'menu' } | { name: 'current'; then: 'change' | 'remove' } | { name: 'create' } | { name: 'confirm'; first: string };

export function AppLockScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const enabled = useLock((s) => s.enabled);
  const biometric = useLock((s) => s.biometric);
  const [canUseBiometric, setCanUse] = useState(false);
  const [step, setStep] = useState<Step>({ name: 'menu' });
  const [message, setMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(0);

  useEffect(() => {
    void biometricsAvailable().then(setCanUse);
  }, []);

  const go = (next: Step, note: string | null = null) => {
    setStep(next);
    reset();
    setMessage(note);
  };
  const reject = (next: Step, note: string) => {
    haptic.warning();
    setShake((n) => n + 1);
    go(next, note);
  };

  const submit = async (value: string) => {
    if (step.name === 'create') return go({ name: 'confirm', first: value });
    if (step.name === 'confirm') {
      if (value !== step.first) return reject({ name: 'create' }, t('pin_mismatch'));
      await setPin(value);
      haptic.success();
      go({ name: 'menu' });
      return showToast(t('pin_set'));
    }
    if (step.name !== 'current') return;
    const result = await checkPin(value);
    if (!result.ok) return reject(step, result.waitSeconds ? t('try_later', { n: result.waitSeconds }) : t('wrong_pin'));
    if (step.then === 'change') return go({ name: 'create' });
    await removePin();
    go({ name: 'menu' });
    showToast(t('pin_off'));
  };

  const { pin, onKey, reset } = usePinEntry({ onStart: () => setMessage(null), onComplete: (value) => void submit(value) });

  const toggleBiometric = async (on: boolean) => {
    if (on && !(await askBiometric(t('use_biometric'), t('cancel')))) return;
    await setBiometric(on);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Header title={t('app_lock')} />
      <View style={{ flex: 1, paddingHorizontal: GUTTER, paddingTop: space.md, paddingBottom: insets.bottom + space.lg, gap: space.lg }}>
        {step.name === 'menu' ? (
          <>
            <Card style={{ paddingVertical: space.xs }}>
              <ToggleRow label={t('use_pin')} value={enabled} onChange={(on) => go(on ? { name: 'create' } : { name: 'current', then: 'remove' })} />
              {enabled ? (
                <>
                  <Rule />
                  <LinkRow icon="edit" label={t('change_pin')} onPress={() => go({ name: 'current', then: 'change' })} />
                </>
              ) : null}
              {enabled && canUseBiometric ? (
                <>
                  <Rule />
                  <ToggleRow label={t('use_biometric')} value={biometric} onChange={(on) => void toggleBiometric(on)} />
                </>
              ) : null}
            </Card>
            <Txt variant="meta" tone="inkMuted">{t('lock_warning')}</Txt>
          </>
        ) : (
          <PinPad
            title={t(step.name === 'current' ? 'current_pin' : step.name === 'create' ? 'create_pin' : 'confirm_pin')}
            message={message}
            pin={pin}
            onKey={onKey}
            shake={shake}
          />
        )}
      </View>
    </View>
  );
}
