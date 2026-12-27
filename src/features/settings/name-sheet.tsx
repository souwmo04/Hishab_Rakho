import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/fields';
import { Sheet } from '@/components/ui/sheet';
import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { haptic } from '@/services/haptics';
import { setSettings, useApp } from '@/store/app';
import { closeNameSheet, useNameSheet } from '@/store/name-sheet';
import { cleanName, NAME_MAX } from '@/utils/name';

function NameForm() {
  const { t } = useI18n();
  const saved = useApp((s) => s.settings.userName);
  const [name, setName] = useState(saved);
  const save = () => {
    void setSettings({ userName: cleanName(name) });
    haptic.success();
    closeNameSheet();
  };
  return (
    <>
      <Txt tone="inkMuted">{t('name_why')}</Txt>
      <Input value={name} onChangeText={setName} autoFocus maxLength={NAME_MAX * 2} autoCapitalize="words" autoCorrect={false} placeholder={t('name_hint')} accessibilityLabel={t('your_name')} returnKeyType="done" onSubmitEditing={save} />
      <Button label={t('save')} disabled={!cleanName(name) && !saved} onPress={save} />
    </>
  );
}

export function NameSheet() {
  const { t } = useI18n();
  const open = useNameSheet((s) => s.open);
  return (
    <Sheet open={open} onClose={closeNameSheet} title={t('name_title')}>
      <NameForm />
    </Sheet>
  );
}
