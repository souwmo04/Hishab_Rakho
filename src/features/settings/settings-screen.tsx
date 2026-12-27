import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Field, OptionRow, PickerField, ToggleRow } from '@/components/ui/fields';
import { Card, LinkRow, Rule, Screen, Section } from '@/components/ui/layout';
import { Segmented } from '@/components/ui/segmented';
import { Sheet } from '@/components/ui/sheet';
import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { useLock } from '@/services/lock';
import { setSettings, useApp } from '@/store/app';
import { startGuide } from '@/store/guide';
import { openNameSheet } from '@/store/name-sheet';
import { space } from '@/theme/tokens';
import type { WeekStart } from '@/utils/date';

import { AccountSection } from './account-section';

const WEEK_STARTS: WeekStart[] = [0, 1, 6];

export function SettingsScreen() {
  const { t, weekdays } = useI18n();
  const router = useRouter();
  const settings = useApp((s) => s.settings);
  const locked = useLock((s) => s.enabled);
  const [choosingWeek, setChoosingWeek] = useState(false);

  return (
    <Screen title={t('settings')}>
      <Card style={{ paddingVertical: space.xs }}>
        <LinkRow icon="user" label={t('your_name')} detail={settings.userName || t('not_set')} onPress={openNameSheet} />
      </Card>
      <AccountSection />
      <Section title={t('appearance')}>
        <Card style={{ gap: space.lg }}>
          <Field label={t('language')}>
            <Segmented
              value={settings.language}
              onChange={(language) => void setSettings({ language, digits: language === 'bn' ? 'bangla' : 'latin' })}
              options={[{ value: 'en', label: 'English' }, { value: 'bn', label: 'বাংলা' }]}
            />
          </Field>
          <Field label={t('digits')}>
            <Segmented value={settings.digits} onChange={(digits) => void setSettings({ digits })} options={[{ value: 'latin', label: '1 2 3' }, { value: 'bangla', label: '১ ২ ৩' }]} />
          </Field>
          <Field label={t('theme')}>
            <Segmented value={settings.theme} onChange={(theme) => void setSettings({ theme })} options={(['system', 'light', 'dark'] as const).map((value) => ({ value, label: t(`theme_${value}`) }))} />
          </Field>
          <Field label={t('week_starts')}><PickerField value={weekdays[settings.weekStart]} onPress={() => setChoosingWeek(true)} /></Field>
        </Card>
      </Section>
      <Section title={t('your_setup')}>
        <Card style={{ paddingVertical: space.xs }}>
          <LinkRow icon="shapes" label={t('categories')} onPress={() => router.push('/categories')} />
          <Rule />
          <LinkRow icon="percent" label={t('budgets')} onPress={() => router.push('/budgets')} />
          <Rule />
          <ToggleRow label={t('budget_alerts')} hint={t('budget_alerts_hint')} value={settings.budgetAlerts} onChange={(budgetAlerts) => void setSettings({ budgetAlerts })} />
          <Rule />
          <ToggleRow label={t('haptics')} value={settings.haptics} onChange={(haptics) => void setSettings({ haptics })} />
        </Card>
      </Section>
      <Section title={t('privacy')}>
        <Card style={{ paddingVertical: space.xs }}>
          <LinkRow icon="lock" label={t('app_lock')} detail={t(locked ? 'on' : 'off')} onPress={() => router.push('/app-lock')} />
          <Rule />
          <ToggleRow label={t('hide_amounts')} value={settings.hideAmounts} onChange={(hideAmounts) => void setSettings({ hideAmounts })} />
          <Rule />
          <LinkRow icon="file_out" label={t('backup')} onPress={() => router.push('/backup')} />
        </Card>
      </Section>
      <Card>
        <LinkRow
          icon="book"
          label={t('guide_again')}
          onPress={() => {
            startGuide();
            router.dismissTo('/');
          }}
        />
      </Card>
      <Txt variant="meta" tone="inkMuted">{t('about', { version: Constants.expoConfig?.version ?? '' })}</Txt>
      <Sheet open={choosingWeek} onClose={() => setChoosingWeek(false)} title={t('week_starts')}>
        <View>
          {WEEK_STARTS.map((day) => (
            <OptionRow
              key={day}
              label={weekdays[day]}
              selected={day === settings.weekStart}
              onPress={() => {
                void setSettings({ weekStart: day });
                setChoosingWeek(false);
              }}
            />
          ))}
        </View>
      </Sheet>
    </Screen>
  );
}
