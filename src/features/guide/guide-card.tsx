import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { FadeInDown } from 'react-native-reanimated';

import { Button, IconButton } from '@/components/ui/button';
import { Reveal } from '@/components/ui/reveal';
import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { useApp } from '@/store/app';
import { endGuide, guideNext, startGuide, useGuide } from '@/store/guide';
import { GUTTER, space } from '@/theme/tokens';

import { GUIDE_STEPS, GUIDE_TAB } from './steps';

/** Sits between the page and the tab bar, so it never covers what it explains. */
export function GuideCard({ active, onSelect }: { active: string; onSelect: (tab: string) => void }) {
  const { t } = useI18n();
  const colors = useColors();
  const seen = useApp((s) => s.settings.guideSeen);
  const { step, restore } = useGuide();
  const focused = useIsFocused();
  const shown = useRef<string | null>(null);

  useEffect(() => {
    if (!seen && !useGuide.getState().step) startGuide();
  }, [seen]);
  // Once per step, so the user may look around in between. A step can change under the entry screen,
  // and a tab only switches once that has closed.
  useEffect(() => {
    if (!step) {
      shown.current = null;
      return;
    }
    if (!focused || shown.current === step) return;
    shown.current = step;
    if (GUIDE_TAB[step] !== active) onSelect(GUIDE_TAB[step]);
  }, [active, focused, onSelect, step]);

  if (!step) return null;
  const at = GUIDE_STEPS.indexOf(step);
  const bringBack = async () => {
    await restore?.();
    guideNext();
  };
  return (
    <View
      onLayout={(e) => useGuide.setState({ height: e.nativeEvent.layout.height })}
      style={{ backgroundColor: colors.sheet, borderTopWidth: 3, borderTopColor: colors.marigold, paddingLeft: GUTTER, paddingRight: space.sm, paddingTop: space.sm, paddingBottom: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View accessible accessibilityLabel={t('guide_progress', { n: at + 1, total: GUIDE_STEPS.length })} style={{ flex: 1, flexDirection: 'row', gap: 5 }}>
          {GUIDE_STEPS.map((key, i) => <View key={key} style={{ width: 14, height: 4, borderRadius: 2, backgroundColor: i <= at ? colors.marigold : colors.sunken }} />)}
        </View>
        <IconButton icon="close" size={20} label={t('guide_close')} color={colors.inkMuted} onPress={endGuide} />
      </View>
      <Reveal key={step} entering={FadeInDown.duration(220)} style={{ paddingRight: space.md, gap: space.xs }}>
        <View accessibilityLiveRegion="polite">
          <Txt variant="heading" accessibilityRole="header">{t(`guide_${step}`)}</Txt>
          <Txt tone="inkMuted">{t(`guide_${step}_body`)}</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
          {step === 'start' ? <Button kind="secondary" style={{ flex: 1, minHeight: 48 }} label={t('guide_later')} onPress={endGuide} /> : null}
          {step === 'removed' && restore ? <Button kind="secondary" style={{ flex: 1, minHeight: 48 }} label={t('guide_restore')} onPress={() => void bringBack()} /> : null}
          <Button
            // While the user is asked to do something, moving on without doing it is the lesser choice.
            kind={step === 'add' || step === 'edit' || step === 'remove' ? 'secondary' : 'primary'}
            style={{ flex: 1, minHeight: 48 }}
            label={t(step === 'start' ? 'guide_go' : step === 'end' ? 'done' : step === 'remove' ? 'guide_keep' : step === 'add' || step === 'edit' ? 'guide_skip' : 'next')}
            onPress={guideNext}
          />
        </View>
      </Reveal>
    </View>
  );
}
