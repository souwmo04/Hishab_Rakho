import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { countRecords, logBackup, takeSnapshot } from '@/database/backup';
import { listActivity, listCategories, listWallets } from '@/database/repositories';
import { createI18n } from '@/hooks/use-i18n';
import { getDb, mutate, useApp } from '@/store/app';
import { toLocalDate } from '@/utils/date';
import { newId } from '@/utils/id';

import { appCrypto } from './crypto';
import { minorToDecimal, toCsv } from './csv';
import { sealBackup } from './envelope';

const folder = () => new Directory(Paths.cache, 'exports');

/** Removes earlier export files, which are readable copies of the user's records. */
export function clearExports(): void {
  try {
    if (folder().exists) folder().delete();
  } catch {
    // A file another app still has open is removed next time.
  }
}

async function share(name: string, content: string, mimeType: string): Promise<void> {
  clearExports();
  folder().create({ intermediates: true, idempotent: true });
  const file = new File(folder(), name);
  await file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

export async function buildBackup(password: string | null): Promise<{ content: string; records: number }> {
  const snapshot = await takeSnapshot(getDb());
  return { content: await sealBackup(snapshot, password, appCrypto), records: countRecords(snapshot) };
}

export async function shareBackup(password: string | null): Promise<number> {
  const { content, records } = await buildBackup(password);
  await share(`hishab-rakho-${toLocalDate(new Date())}.json`, content, 'application/json');
  await mutate((db) => logBackup(db, newId(), 'export', 'file', records));
  return records;
}

/** Returns null when the user closes the picker. */
export async function pickBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const file = new File(result.assets[0].uri);
  try {
    if (file.size > 100_000_000) throw new Error('backup_invalid');
    return await file.text();
  } finally {
    file.delete();
  }
}

export async function shareCsv(): Promise<void> {
  const db = getDb();
  const { t, categoryName, walletName } = createI18n({ ...useApp.getState().settings, hideAmounts: false });
  const wallets = new Map((await listWallets(db, true)).map((w) => [w.id, walletName(w)]));
  const categories = new Map((await listCategories(db, true)).map((c) => [c.id, categoryName(c)]));
  const kinds = {
    expense: t('expense'), income: t('income'), transfer: t('transfer'), lent: t('i_lent'), borrowed: t('i_borrowed'),
    repaid_in: `${t('repayments')} (+)`, repaid_out: `${t('repayments')} (-)`,
  };
  const rows = (await listActivity(db, { limit: 1_000_000 })).map((a) => [
    a.localDate,
    new Date(a.occurredAt).toTimeString().slice(0, 5),
    kinds[a.kind],
    minorToDecimal(a.amountMinor),
    a.source === 'transaction' ? (categories.get(a.categoryId ?? '') ?? t('uncategorized')) : '',
    wallets.get(a.walletId ?? '') ?? '',
    wallets.get(a.toWalletId ?? '') ?? '',
    a.person ?? '',
    a.description ?? '',
    a.note ?? '',
  ]);
  const head = [t('date'), t('time'), t('type'), t('amount'), t('category'), t('wallet'), t('to_wallet'), t('person'), t('description'), t('note')];
  await share(`hishab-rakho-${toLocalDate(new Date())}.csv`, toCsv([head, ...rows]), 'text/csv');
}
