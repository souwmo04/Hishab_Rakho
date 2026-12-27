import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Field, PasswordInput } from '@/components/ui/fields';
import { Segmented } from '@/components/ui/segmented';
import { Txt } from '@/components/ui/txt';
import { logBackup, mergeSnapshot, type ConflictPolicy, type MergeReport, type Snapshot } from '@/database/backup';
import { useI18n } from '@/hooks/use-i18n';
import { appCrypto } from '@/services/backup/crypto';
import { openBackup, type BackupInfo } from '@/services/backup/envelope';
import { haptic } from '@/services/haptics';
import { getDb, mutate } from '@/store/app';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import type { MessageKey } from '@/i18n';
import { toLocalDate } from '@/utils/date';
import { newId } from '@/utils/id';

export interface FoundBackup {
  text: string;
  info: BackupInfo;
  source: 'file' | 'drive';
}

const KNOWN: MessageKey[] = ['wrong_password', 'backup_invalid', 'backup_newer'];
export const backupError = (error: unknown): MessageKey => KNOWN.find((k) => error instanceof Error && error.message === k) ?? 'backup_invalid';

/** Password, then a dry run showing exactly what would change, then the merge itself. */
export function RestoreFlow({ backup, onDone, onAccepted }: { backup: FoundBackup; onDone: () => void; /** Every record the user wants from the backup is now on this phone. */ onAccepted?: () => void }) {
  const { t, num, date } = useI18n();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [policy, setPolicy] = useState<ConflictPolicy>('keep_phone');
  const [plan, setPlan] = useState<{ snapshot: Snapshot; report: MergeReport } | null>(null);

  const open = async () => {
    setBusy(true);
    setError(null);
    try {
      const snapshot = await openBackup(backup.text, backup.info.encrypted ? password : null, appCrypto);
      setPlan({ snapshot, report: await mergeSnapshot(getDb(), snapshot, { policy: 'keep_phone', dryRun: true }) });
    } catch (e) {
      setError(backupError(e));
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    if (!plan) return;
    setBusy(true);
    try {
      const n = plan.report.added + (policy === 'use_backup' ? plan.report.conflicts : 0);
      await mutate(async (db) => {
        await mergeSnapshot(db, plan.snapshot, { policy, dryRun: false });
        await logBackup(db, newId(), 'restore', backup.source, n);
      });
      haptic.success();
      onAccepted?.();
      onDone();
      showToast(t('restored', { n }));
    } catch {
      setBusy(false);
      showToast(t('save_failed'), { tone: 'error' });
    }
  };

  const from = <Txt tone="inkMuted">{t('restore_preview', { date: date(toLocalDate(backup.info.createdAt), 'full') })}</Txt>;

  if (!plan) {
    return (
      <>
        {from}
        {backup.info.encrypted ? (
          <Field label={t('enter_backup_password')} error={error ? t(error) : null}>
            <PasswordInput onChangeText={setPassword} autoFocus accessibilityLabel={t('password')} onSubmitEditing={() => void open()} />
          </Field>
        ) : error ? (
          <Txt tone="danger">{t(error)}</Txt>
        ) : null}
        <Button label={t(busy ? 'working' : 'open_backup')} disabled={busy || (backup.info.encrypted && !password)} onPress={() => void open()} />
      </>
    );
  }

  const { report } = plan;
  const rows: [MessageKey, number][] = [['restore_new', report.added], ['restore_same', report.unchanged], ['restore_conflict', report.conflicts], ['restore_skipped', report.skipped]];
  const nothing = report.added === 0 && report.conflicts === 0;
  return (
    <>
      {from}
      <View style={{ gap: space.sm }}>
        {rows.filter(([key, n]) => n > 0 || key === 'restore_new').map(([key, n]) => (
          <View key={key} style={{ flexDirection: 'row' }}>
            <Txt style={{ flex: 1 }}>{t(key)}</Txt>
            <Txt variant="amount" tabular>{num(n)}</Txt>
          </View>
        ))}
      </View>
      {report.conflicts > 0 ? (
        <Field label={t('conflict_question')}>
          <Segmented value={policy} onChange={setPolicy} options={[{ value: 'keep_phone', label: t('keep_phone') }, { value: 'use_backup', label: t('use_backup') }]} />
        </Field>
      ) : null}
      {nothing ? <Txt tone="inkMuted">{t('restore_nothing')}</Txt> : null}
      <Button label={t(nothing ? 'done' : busy ? 'working' : 'restore_now')} disabled={busy} onPress={() => {
        if (!nothing) return void restore();
        onAccepted?.();
        onDone();
      }} />
    </>
  );
}
