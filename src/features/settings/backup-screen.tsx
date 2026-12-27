import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/fields';
import { Card, LinkRow, Rule, Screen, Section } from '@/components/ui/layout';
import { Sheet } from '@/components/ui/sheet';
import { Txt } from '@/components/ui/txt';
import { countRecords, lastBackupAt, logBackup, takeSnapshot } from '@/database/backup';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { appCrypto } from '@/services/backup/crypto';
import { downloadFromDrive, driveEnabled, signOutOfDrive, uploadToDrive } from '@/services/backup/drive';
import { inspectBackup } from '@/services/backup/envelope';
import { buildBackup, pickBackup, shareBackup, shareCsv } from '@/services/backup/files';
import { mutate } from '@/store/app';
import { askConfirm, showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import { toLocalDate } from '@/utils/date';
import { newId } from '@/utils/id';

import { backupError, RestoreFlow, type FoundBackup } from './restore-flow';

type Target = 'file' | 'drive';

function PasswordForm({ target, onDone }: { target: Target; onDone: () => void }) {
  const { t } = useI18n();
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const create = async (password: string | null) => {
    setBusy(true);
    try {
      if (target === 'file') {
        const n = await shareBackup(password);
        onDone();
        showToast(t('backup_made', { n }));
      } else {
        const { content, records } = await buildBackup(password);
        if (await uploadToDrive(content)) {
          await mutate((db) => logBackup(db, newId(), 'export', 'drive', records));
          onDone();
          showToast(t('drive_done'));
        }
      }
    } catch {
      showToast(t(target === 'drive' ? 'drive_failed' : 'save_failed'), { tone: 'error' });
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
        <Input value={first} onChangeText={setFirst} secureTextEntry autoCapitalize="none" autoCorrect={false} accessibilityLabel={t('password')} />
      </Field>
      <Field label={t('password_again')} error={touched && first.length >= 6 && first !== second ? t('password_mismatch') : null}>
        <Input value={second} onChangeText={setSecond} secureTextEntry autoCapitalize="none" autoCorrect={false} accessibilityLabel={t('password_again')} onSubmitEditing={submit} />
      </Field>
      <Button label={t(busy ? 'working' : 'create_file')} disabled={busy} onPress={submit} />
      <Button kind="ghost" label={t('no_password')} disabled={busy} onPress={() => void skip()} />
    </>
  );
}

export function BackupScreen() {
  const { t, date } = useI18n();
  const info = useQuery('backup-info', async (db) => ({ records: countRecords(await takeSnapshot(db)), last: await lastBackupAt(db) }));
  const [making, setMaking] = useState<Target | null>(null);
  const [target, setTarget] = useState<Target>('file');
  const [found, setFound] = useState<FoundBackup | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const make = (next: Target) => {
    setTarget(next);
    setFormKey((k) => k + 1);
    setMaking(next);
  };

  const find = async (source: Target) => {
    let text: string | null | undefined;
    try {
      text = source === 'file' ? await pickBackup() : await downloadFromDrive();
    } catch {
      return showToast(t(source === 'drive' ? 'drive_failed' : 'backup_invalid'), { tone: 'error' });
    }
    if (source === 'drive' && text === null) return showToast(t('drive_none'));
    if (!text) return;
    try {
      const details = await inspectBackup(text, appCrypto);
      setFound({ text, info: details, source });
      setFormKey((k) => k + 1);
      setRestoring(true);
    } catch (e) {
      showToast(t(backupError(e)), { tone: 'error' });
    }
  };

  return (
    <Screen title={t('backup')}>
      <Section title={t('backup_local_title')}>
        <Txt tone="inkMuted">{t('backup_local_body', { n: info?.records ?? 0 })}</Txt>
        <Txt variant="label">{t('last_backup', { date: info?.last ? date(toLocalDate(info.last), 'full') : t('never') })}</Txt>
        <Card style={{ paddingVertical: space.xs }}>
          <LinkRow icon="file_out" label={t('make_backup')} hint={t('make_backup_hint')} onPress={() => make('file')} />
          <Rule />
          <LinkRow icon="file_in" label={t('restore_backup')} hint={t('restore_backup_hint')} onPress={() => void find('file')} />
          <Rule />
          <LinkRow
            icon="table"
            label={t('export_csv')}
            hint={t('export_csv_hint')}
            onPress={() => void shareCsv().catch(() => showToast(t('save_failed'), { tone: 'error' }))}
          />
        </Card>
      </Section>
      {driveEnabled ? (
        <Section title={t('drive_title')}>
          <Txt tone="inkMuted">{t('drive_hint')}</Txt>
          <Card style={{ paddingVertical: space.xs }}>
            <LinkRow icon="cloud" label={t('drive_backup')} onPress={() => make('drive')} />
            <Rule />
            <LinkRow icon="file_in" label={t('drive_restore')} onPress={() => void find('drive')} />
            <Rule />
            <LinkRow icon="close" label={t('drive_sign_out')} onPress={() => void signOutOfDrive()} />
          </Card>
        </Section>
      ) : null}
      <Sheet open={making !== null} onClose={() => setMaking(null)} title={t('backup_password')}>
        <PasswordForm key={formKey} target={target} onDone={() => setMaking(null)} />
      </Sheet>
      <Sheet open={restoring} onClose={() => setRestoring(false)} title={t('restore_backup')}>
        {found ? <RestoreFlow key={formKey} backup={found} onDone={() => setRestoring(false)} /> : null}
      </Sheet>
    </Screen>
  );
}
