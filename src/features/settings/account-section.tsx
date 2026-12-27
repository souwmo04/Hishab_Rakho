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
import type { MessageKey } from '@/i18n';
import { acceptCopy, findCopy, saveNow, signIn, signOut, useAccount, type CloudCopy } from '@/store/account';
import { askConfirm, showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import { toLocalDate } from '@/utils/date';

import { RestoreFlow } from './restore-flow';

const ERRORS: MessageKey[] = ['sign_in_not_ready', 'backup_invalid', 'backup_newer'];
export const accountError = (error: unknown): MessageKey => ERRORS.find((k) => error instanceof Error && error.message === k) ?? 'cloud_unreachable';

export function AccountSection() {
  const { t, relativeDate, time } = useI18n();
  const colors = useColors();
  const { account, status } = useAccount();
  const [busy, setBusy] = useState(false);
  const [copy, setCopy] = useState<CloudCopy | null>(null);
  const [open, setOpen] = useState(false);

  const run = async (work: () => Promise<CloudCopy | null | undefined>, done: () => void) => {
    setBusy(true);
    try {
      const found = await work();
      if (found) {
        setCopy(found);
        setOpen(true);
      } else if (found === null) done();
    } catch (error) {
      showToast(t(accountError(error)), { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };
  const leave = async () => {
    if (await askConfirm({ title: t('sign_out_q'), body: t('sign_out_body'), confirmLabel: t('sign_out') })) void signOut();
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
          {status === 'other_copy' ? <Button label={t(busy ? 'working' : 'account_see_copy')} disabled={busy} onPress={() => void run(findCopy, () => void saveNow())} /> : null}
          {status === 'signed_out' ? <GoogleButton label={t('continue_google')} disabled={busy} onPress={() => void run(signIn, () => showToast(t('signed_in')))} /> : null}
          <View>
            <Rule />
            {attention ? null : <LinkRow icon="cloud" label={t('account_save_now')} onPress={() => void saveNow()} />}
            {attention ? null : <Rule />}
            <LinkRow icon="close" label={t('sign_out')} onPress={() => void leave()} />
          </View>
        </Card>
      ) : (
        <Card style={{ gap: space.lg }}>
          <Txt tone="inkMuted">{t('account_why')}</Txt>
          <GoogleButton label={t(busy ? 'working' : 'continue_google')} disabled={busy} onPress={() => void run(signIn, () => showToast(t('signed_in')))} />
          <Txt variant="meta" tone="inkMuted">{t('account_where')}</Txt>
        </Card>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={t('account_found')}>
        {copy ? <RestoreFlow key={copy.id} backup={{ text: copy.text, info: copy.info, source: 'drive' }} onAccepted={() => void acceptCopy(copy.id)} onDone={() => setOpen(false)} /> : null}
      </Sheet>
    </Section>
  );
}
