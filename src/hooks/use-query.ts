import { useEffect, useState } from 'react';

import type { Db } from '@/database/db';
import { getDb, useApp } from '@/store/app';

/**
 * Reads from the database and re-reads after every write or when `key` changes.
 * The previous result stays on screen while the next one loads, so nothing flickers.
 */
export function useQuery<T>(key: string, read: (db: Db) => Promise<T>): T | undefined {
  const version = useApp((s) => s.dataVersion);
  const [state, setState] = useState<{ data?: T; error?: unknown }>({});

  useEffect(() => {
    let current = true;
    read(getDb()).then(
      (data) => current && setState({ data }),
      (error: unknown) => current && setState({ error }),
    );
    return () => {
      current = false;
    };
    // `key` stands for everything `read` closes over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  if (state.error) throw state.error;
  return state.data;
}
