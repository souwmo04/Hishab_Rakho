import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { CoverStatusBar } from '@/components/ui/cover-status-bar';
import { Chip, Field, Input, OptionRow } from '@/components/ui/fields';
import { GoogleButton } from '@/components/ui/google-button';
import { Icon } from '@/components/ui/icon';
import { Press } from '@/components/ui/press';
import { Reveal } from '@/components/ui/reveal';
import { Txt } from '@/components/ui/txt';
import { PERSONAS, WALLET_PRESETS, type Persona } from '@/constants/presets';
import { seed } from '@/database/seed';
import { useI18n } from '@/hooks/use-i18n';
import { useColors, useHue } from '@/hooks/use-theme';
import { useAccountWork } from '@/features/settings/use-sign-in';
import type { Language } from '@/i18n';
import { haptic } from '@/services/haptics';
import { restoreCopy, useAccount } from '@/store/account';
import { mutate, setSettings, useApp } from '@/store/app';
import { showToast } from '@/store/toast';
import { fonts, GUTTER, radius, space } from '@/theme/tokens';
import { cleanName, NAME_MAX } from '@/utils/name';

const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'bn', label: 'বাংলা' },
  { value: 'en', label: 'English' },
];

export function OnboardingScreen() {
  // After switching to a new account the sign-in is done already.
  const [step, setStep] = useState(() => (useAccount.getState().account ? 1 : 0));
  const [name, setName] = useState(() => useApp.getState().settings.userName);
  const [persona, setPersona] = useState<Persona>('student');
  const [wallets, setWallets] = useState<string[]>(['cash']);
  const [finishing, setFinishing] = useState(false);
  const { busy: entering, run, enter } = useAccountWork();
  const busy = finishing || entering;
  const { t } = useI18n();
  const colors = useColors();
  const hue = useHue();
  const insets = useSafeAreaInsets();
  const language = useApp((s) => s.settings.language);

  const finish = async () => {
    setFinishing(true);
    try {
      await mutate((db) => seed(db, persona, wallets));
      await setSettings({ onboarded: true, userName: cleanName(name) });
    } catch {
      showToast(t('save_failed'), { tone: 'error' });
      setFinishing(false);
    }
  };

  /** Returning users skip the setup: their own categories and wallets come back. */
  const enterWithGoogle = async () => {
    const copy = await enter();
    if (copy === undefined) return;
    if (copy === null) {
      showToast(t('signed_in'));
      setName(useApp.getState().settings.userName);
      setStep(1);
      return;
    }
    const report = await run(() => restoreCopy(copy));
    if (!report) return;
    // They know the app already; the guide stays available in Settings.
    await setSettings({ onboarded: true, guideSeen: true });
    haptic.success();
    showToast(t('restored', { n: report.added }));
  };

  if (step === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cover, paddingTop: insets.top + space.xxxl, paddingBottom: insets.bottom + space.xl, paddingLeft: GUTTER + 26, paddingRight: GUTTER }}>
        <CoverStatusBar />
        {/* The ledger's stitched binding, as on the app icon. */}
        <View style={{ position: 'absolute', left: GUTTER, top: 0, bottom: 0, justifyContent: 'space-evenly' }}>
          {Array.from({ length: 14 }, (_, i) => <View key={i} style={{ width: 5, height: 26, borderRadius: 3, backgroundColor: colors.marigold }} />)}
        </View>
        <Txt variant="label" tone="onCoverMuted">{t('app_name')}</Txt>
        <Txt tone="onCover" accessibilityRole="header" style={{ fontFamily: fonts.heavy, fontSize: 50, lineHeight: 64, marginTop: space.md }}>{t('welcome')}</Txt>
        <Txt tone="onCoverMuted" style={{ fontSize: 18, lineHeight: 28, marginTop: space.md }}>{t('welcome_body')}</Txt>
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.lg }}>
          {LANGUAGES.map(({ value, label }) => {
            const selected = value === language;
            return (
              <Press
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  haptic.tap();
                  void setSettings({ language: value, digits: value === 'bn' ? 'bangla' : 'latin' });
                }}
                style={{ flex: 1, minHeight: 52, borderRadius: radius.md, borderWidth: 1.5, borderColor: selected ? colors.onCover : colors.coverDeep, backgroundColor: colors.coverDeep, alignItems: 'center', justifyContent: 'center' }}>
                <Txt tone={selected ? 'onCover' : 'onCoverMuted'}>{label}</Txt>
              </Press>
            );
          })}
        </View>
        <Txt tone="onCover" style={{ fontFamily: fonts.bold, fontSize: 18, lineHeight: 26 }}>{t('save_account')}</Txt>
        <Txt variant="label" tone="onCoverMuted" style={{ marginBottom: space.md }}>{t('save_account_body')}</Txt>
        <GoogleButton label={t(entering ? 'working' : 'continue_google')} disabled={busy} onPress={() => void enterWithGoogle()} />
        <Press disabled={busy} onPress={() => setStep(1)} style={{ minHeight: 52, marginTop: space.sm, alignItems: 'center', justifyContent: 'center' }}>
          <Txt tone="onCover" style={{ fontFamily: fonts.semibold }}>{t('without_account')}</Txt>
        </Press>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.lg }}>
      <Reveal key={step} entering={FadeIn.duration(220)} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: space.xl }}>
          {step === 1 ? (
            <View style={{ marginBottom: space.xxl }}>
              <Txt variant="title" accessibilityRole="header" style={{ marginBottom: space.md }}>{t('name_title')}</Txt>
              <Field label={`${t('your_name')} (${t('optional')})`}>
                <Input value={name} onChangeText={setName} maxLength={NAME_MAX * 2} autoCapitalize="words" autoCorrect={false} placeholder={t('name_hint')} accessibilityLabel={t('your_name')} returnKeyType="done" />
              </Field>
            </View>
          ) : null}
          <Txt variant="title" accessibilityRole="header">{t(step === 1 ? 'who_are_you' : 'which_wallets')}</Txt>
          <Txt tone="inkMuted" style={{ marginTop: space.xs, marginBottom: space.xl }}>{t(step === 1 ? 'who_hint' : 'which_hint')}</Txt>
          {step === 1 ? (
            (Object.keys(PERSONAS) as Persona[]).map((key) => (
              <OptionRow key={key} icon={PERSONAS[key].icon} iconColor={colors.ink} label={t(`persona_${key}`)} selected={key === persona} onPress={() => setPersona(key)} />
            ))
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {WALLET_PRESETS.map(({ key, icon, color }) => (
                <Chip
                  key={key}
                  icon={icon}
                  iconColor={hue(color)}
                  label={t(`w_${key}` as 'w_cash')}
                  selected={wallets.includes(key)}
                  onPress={() => setWallets((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]))}
                />
              ))}
            </View>
          )}
        </ScrollView>
      </Reveal>
      <View style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: GUTTER, alignItems: 'center' }}>
        <Press accessibilityLabel={t('back')} onPress={() => setStep(step - 1)} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: colors.sunken }}>
          <Icon name="back" color={colors.ink} />
        </Press>
        <Button style={{ flex: 1 }} disabled={busy || (step === 2 && wallets.length === 0)} label={t(step === 1 ? 'next' : 'start')} onPress={() => (step === 1 ? setStep(2) : void finish())} />
      </View>
    </View>
  );
}
