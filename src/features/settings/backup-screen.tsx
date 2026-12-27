import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, PasswordInput } from '@/components/ui/fields';
import { Card, LinkRow, Rule, Screen, Section } from '@/components/ui/layout';
import { Sheet } from '@/components/ui/sheet';
import { Txt } from '@/components/ui/txt';
import { countRecords, lastBackupAt, takeSnapshot } from '@/database/backup';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { appCrypto } from '@/services/backup/crypto';
import { inspectBackup } from '@/services/backup/envelope';
import { pickBackup, shareBackup, shareCsv } from '@/services/backup/files';
import { askConfirm, showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import { toLocalDate } from '@/utils/date';

import { AccountSection } from './account-section';
import { backupError, RestoreFlow, type FoundBackup } from './restore-flow';

function PasswordForm({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const create = async (password: string | null) => {
    setBusy(true);
    try {
      const n = await shareBackup(password);
      onDone();
      showToast(t('backup_made', { n }));
    } catch {
      showToast(t('save_failed'), { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };
  const submit = () => {
    setTouched(true);
    if (first.length >= 6 && first === second) void create(first);
  };
  const skip = async () => {
    if (await askConfirm({ title: t('no_password'), body: t('no_password_warn'), confirmLabel: t('create_file') })) void create(null);
  };

  return (
    <>
      <Txt tone="inkMuted">{t('backup_password_hint')}</Txt>
      <Field label={t('password')} error={touched && first.length < 6 ? t('password_short') : null}>
        <PasswordInput onChangeText={setFirst} accessibilityLabel={t('password')} />
      </Field>
      <Field label={t('password_again')} error={touched && first.length >= 6 && first !== second ? t('password_mismatch') : null}>
        <PasswordInput onChangeText={setSecond} accessibilityLabel={t('password_again')} onSubmitEditing={submit} />
      </Field>
      <Button label={t(busy ? 'working' : 'create_file')} disabled={busy} onPress={submit} />
      <Button kind="ghost" label={t('no_password')} disabled={busy} onPress={() => void skip()} />
    </>
  );
}

export function BackupScreen() {
  const { t, date } = useI18n();
  const info = useQuery('backup-info', async (db) => ({ records: countRecords(await takeSnapshot(db)), last: await lastBackupAt(db) }));
  const [making, setMaking] = useState(false);
  const [found, setFound] = useState<FoundBackup | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const make = () => {
    setFormKey((k) => k + 1);
    setMaking(true);
  };

  const find = async () => {
    let text: string | null;
    try {
      text = await pickBackup();
    } catch {
      return showToast(t('backup_invalid'), { tone: 'error' });
    }
    if (!text) return;
    try {
      const details = await inspectBackup(text, appCrypto);
      setFound({ text, info: details, source: 'file' });
      setFormKey((k) => k + 1);
      setRestoring(true);
    } catch (e) {
      showToast(t(backupError(e)), { tone: 'error' });
    }
  };

  return (
    <Screen title={t('backup')}>
      <AccountSection />
      <Section title={t('backup_local_title')}>
        <Txt tone="inkMuted">{t('backup_local_body', { n: info?.records ?? 0 })}</Txt>
        <Txt variant="label">{t('last_backup', { date: info?.last ? date(toLocalDate(info.last), 'full') : t('never') })}</Txt>
        <Card style={{ paddingVertical: space.xs }}>
          <LinkRow icon="file_out" label={t('make_backup')} hint={t('make_backup_hint')} onPress={() => make()} />
          <Rule />
          <LinkRow icon="file_in" label={t('restore_backup')} hint={t('restore_backup_hint')} onPress={() => void find()} />
          <Rule />
          <LinkRow
            icon="table"
            label={t('export_csv')}
            hint={t('export_csv_hint')}
            onPress={() => void shareCsv().catch(() => showToast(t('save_failed'), { tone: 'error' }))}
          />
        </Card>
      </Section>
      <Sheet open={making} onClose={() => setMaking(false)} title={t('backup_password')}>
        <PasswordForm key={formKey} onDone={() => setMaking(false)} />
      </Sheet>
      <Sheet open={restoring} onClose={() => setRestoring(false)} title={t('restore_backup')}>
        {found ? <RestoreFlow key={formKey} backup={found} onDone={() => setRestoring(false)} /> : null}
      </Sheet>
    </Screen>
  );
}
