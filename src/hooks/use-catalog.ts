import { useMemo } from 'react';

import { listCategories, listWallets } from '@/database/repositories';
import type { Category, WalletWithBalance } from '@/types/models';

import { useQuery } from './use-query';

/** All wallets and categories (archived included, so old records keep their names), with id lookups. */
export function useCatalog() {
  const data = useQuery('catalog', async (db) => ({ wallets: await listWallets(db, true), categories: await listCategories(db, true) }));
  return useMemo(() => {
    const wallets: WalletWithBalance[] = data?.wallets ?? [];
    const categories: Category[] = data?.categories ?? [];
    return {
      ready: data !== undefined,
      wallets: wallets.filter((w) => !w.archived),
      archivedWallets: wallets.filter((w) => w.archived),
      categories: categories.filter((c) => !c.archived),
      walletById: new Map(wallets.map((w) => [w.id, w])),
      categoryById: new Map(categories.map((c) => [c.id, c])),
    };
  }, [data]);
}
