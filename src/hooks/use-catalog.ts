import { useMemo } from 'react';

import { listCategories, listWallets } from '@/database/repositories';
import { useApp } from '@/store/app';
import type { Category, WalletWithBalance } from '@/types/models';

import { useQuery } from './use-query';

interface CatalogData {
  wallets: WalletWithBalance[];
  categories: Category[];
}

/**
 * The latest result, so a component that mounts later has names and defaults in its first render.
 * Forms rely on this to pick their starting wallet. Ignored once anything has been written since.
 */
let latest: { version: number; data: CatalogData } | null = null;

/** All wallets and categories (archived included, so old records keep their names), with id lookups. */
export function useCatalog() {
  const version = useApp((s) => s.dataVersion);
  const loaded = useQuery('catalog', async (db) => {
    const at = useApp.getState().dataVersion;
    const result: CatalogData = { wallets: await listWallets(db, true), categories: await listCategories(db, true) };
    latest = { version: at, data: result };
    return result;
  });
  const data = loaded ?? (latest?.version === version ? latest.data : undefined);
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
