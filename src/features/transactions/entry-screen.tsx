import { useLocalSearchParams } from 'expo-router';

import { getTransaction, getTransfer, recentCategoryIds } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useQuery } from '@/hooks/use-query';

import { EntryForm } from './entry-form';

/** Loads what is being edited, then hands over to the form, which owns the draft. */
export function EntryScreen() {
  const { id, transferId, categoryId, walletId, kind } = useLocalSearchParams<{ id?: string; transferId?: string; categoryId?: string; walletId?: string; kind?: 'expense' | 'income' | 'transfer' }>();
  const catalog = useCatalog();
  const data = useQuery(`entry:${id ?? ''}:${transferId ?? ''}`, async (db) => ({
    transaction: id ? await getTransaction(db, id) : null,
    transfer: transferId ? await getTransfer(db, transferId) : null,
    recent: [...(await recentCategoryIds(db, 'expense')), ...(await recentCategoryIds(db, 'income'))],
  }));
  if (!data || !catalog.ready) return null;
  return (
    <EntryForm
      transaction={data.transaction}
      transfer={data.transfer}
      recentCategoryIds={data.recent}
      initialCategoryId={categoryId ?? null}
      initialWalletId={walletId ?? null}
      initialMode={kind ?? 'expense'}
    />
  );
}
