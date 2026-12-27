import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { GoogleButton } from '@/components/ui/google-button';
import { Icon } from '@/components/ui/icon';
import { Card, LinkRow, Rule, Section } from '@/components/ui/layout';
import { Sheet } from '@/components/ui/sheet';
import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { acceptCopy, findCopy, saveNow, signOut, switchAccount, useAccount, type CloudCopy } from '@/store/account';
import { openNameSheet } from '@/store/name-sheet';
import { askConfirm, showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import { toLocalDate } from '@/utils/date';

import { RestoreFlow } from './restore-flow';
import { useAccountWork } from './use-sign-in';

export function AccountSection() {
  const { t, relativeDate, time } = useI18n();
  const colors = useColors();
  const router = useRouter();
  const { account, status } = useAccount();
  const { busy, run, enter } = useAccountWork();
  const [copy, setCopy] = useState<CloudCopy | null>(null);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const show = (found: CloudCopy) => {
    setCopy(found);
    setOpen(true);
  };
  const signIn = async () => {
    const found = await enter();
    if (found) return show(found);
    if (found === undefined) return;
    showToast(t('signed_in'));
    openNameSheet();
  };
  const check = async () => {
    const found = await run(findCopy);
    if (found) show(found);
    else if (found === null) void saveNow();
  };
  const change = async () => {
    if (!(await askConfirm({ title: t('switch_q'), body: t('switch_body'), confirmLabel: t('switch_account') }))) return;
    const result = await run(switchAccount);
    if (result === 'same') showToast(t('switch_same'));
    if (result === 'switched') {
      showToast(t('switched', { email: useAccount.getState().account?.email ?? '' }));
      router.dismissTo('/');
    }
  };
  const leave = (erase: boolean) => {
    setLeaving(false);
    void run(() => signOut({ erase }));
  };

  const saved = account?.savedAt ? t('account_saved', { when: `${relativeDate(toLocalDate(account.savedAt))}, ${time(account.savedAt)}` }) : t('account_not_saved');
  const line = status === 'saving' ? t('account_saving') : status === 'failed' ? t('account_waiting') : status === 'signed_out' ? t('account_expired') : status === 'other_copy' ? t('account_other_copy') : saved;
  const attention = status === 'signed_out' || status === 'other_copy';

  return (
    <Section title={t('account')}>
      {account ? (
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name={attention ? 'alert' : 'cloud'} color={attention ? colors.warning : status === 'failed' ? colors.inkMuted : colors.income} />
            <View style={{ flex: 1 }}>
              <Txt numberOfLines={1}>{account.email}</Txt>
              <Txt variant="meta" tone="inkMuted" accessibilityLiveRegion="polite">{line}</Txt>
            </View>
          </View>
          {status === 'other_copy' ? <Button label={t(busy ? 'working' : 'account_see_copy')} disabled={busy} onPress={() => void check()} /> : null}
          {status === 'signed_out' ? <GoogleButton label={t('continue_google')} disabled={busy} onPress={() => void signIn()} /> : null}
          <View>
            <Rule />
            {attention ? null : <LinkRow icon="cloud" label={t('account_save_now')} onPress={() => void saveNow()} />}
            {attention ? null : <Rule />}
            {attention ? null : <LinkRow icon="users" label={t(busy ? 'working' : 'switch_account')} hint={t('switch_hint')} onPress={() => (busy ? undefined : void change())} />}
            {attention ? null : <Rule />}
            <LinkRow icon="sign_out" label={t('sign_out')} onPress={() => (busy ? undefined : setLeaving(true))} />
          </View>
        </Card>
      ) : (
        <Card style={{ gap: space.lg }}>
          <View style={{ gap: space.xs }}>
            <Txt variant="heading">{t('save_account')}</Txt>
            <Txt tone="inkMuted">{t('account_why')}</Txt>
          </View>
          <GoogleButton label={t(busy ? 'working' : 'continue_google')} disabled={busy} onPress={() => void signIn()} />
          <Txt variant="meta" tone="inkMuted">{t('account_where')}</Txt>
        </Card>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={t('account_found')}>
        {copy ? <RestoreFlow key={copy.id} backup={{ text: copy.text, info: copy.info, source: 'drive' }} onAccepted={() => void acceptCopy(copy.id)} onDone={() => setOpen(false)} /> : null}
      </Sheet>
      <Sheet open={leaving} onClose={() => setLeaving(false)} title={t('sign_out_q')}>
        <Txt tone="inkMuted">{t('sign_out_body')}</Txt>
        <View style={{ gap: space.sm }}>
          <Button kind="secondary" label={t('sign_out_keep')} onPress={() => leave(false)} />
          {attention ? null : <Button kind="danger" label={t('sign_out_erase')} onPress={() => leave(true)} />}
          {attention ? null : <Txt variant="meta" tone="inkMuted">{t('sign_out_erase_hint')}</Txt>}
        </View>
      </Sheet>
    </Section>
  );
}
