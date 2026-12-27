import { useEffect } from 'react';
import { View } from 'react-native';
import { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { useGuide } from '@/store/guide';
import { hideToast, useFeedback } from '@/store/toast';
import { GUTTER, radius, space } from '@/theme/tokens';

import { Button } from './button';
import { Icon } from './icon';
import { Press } from './press';
import { Reveal } from './reveal';
import { Sheet } from './sheet';
import { Txt } from './txt';

function Toast() {
  const toast = useFeedback((s) => s.toast);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const guideHeight = useGuide((s) => s.height);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, toast.action || toast.tone !== 'neutral' ? 5000 : 2600);
    return () => clearTimeout(timer);
  }, [toast]);
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: GUTTER, right: GUTTER, bottom: insets.bottom + 84 + guideHeight }}>
      <Reveal
        key={toast.id}
        entering={FadeInDown.duration(220)}
        exiting={FadeOutDown.duration(160)}
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, borderRadius: radius.md, backgroundColor: colors.ink, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
        {toast.tone === 'neutral' ? null : <Icon name="alert" size={20} color={colors.margin} />}
        <Txt variant="label" tone="sheet" style={{ flex: 1 }}>{toast.text}</Txt>
        {toast.action ? (
          <Press
            hitSlop={14}
            onPress={() => {
              toast.action?.run();
              hideToast();
            }}>
            <Txt variant="label" style={{ color: colors.marigold }}>{toast.action.label}</Txt>
          </Press>
        ) : null}
      </Reveal>
    </View>
  );
}

function Confirm() {
  const request = useFeedback((s) => s.confirm);
  const { t } = useI18n();
  return (
    <Sheet open={request !== null} onClose={() => request?.resolve(false)} title={request?.title}>
      {request ? (
        <>
          {request.body ? <Txt tone="inkMuted">{request.body}</Txt> : null}
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Button kind="secondary" label={t('cancel')} onPress={() => request.resolve(false)} style={{ flex: 1 }} />
            <Button kind="danger" label={request.confirmLabel} onPress={() => request.resolve(true)} style={{ flex: 1 }} />
          </View>
        </>
      ) : null}
    </Sheet>
  );
}

export function FeedbackHost() {
  return (
    <>
      <Toast />
      <Confirm />
    </>
  );
}
