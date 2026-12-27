export type SqlValue = string | number | null;

/**
 * The minimum SQL surface the repositories need. The app implements it with
 * expo-sqlite (SQLCipher); the tests implement it with node:sqlite, so the exact
 * SQL that ships is the SQL that is tested.
 */
export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<{ changes: number }>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  get<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  /** Runs `work` atomically. Calls are queued, so transactions never interleave. */
  tx<T>(work: () => Promise<T>): Promise<T>;
}

/** Serialises BEGIN/COMMIT blocks on a single shared connection. */
export function createTx(exec: (sql: string) => Promise<void>): Db['tx'] {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(work: () => Promise<T>): Promise<T> => {
    const run = async () => {
      await exec('BEGIN IMMEDIATE');
      try {
        const result = await work();
        await exec('COMMIT');
        return result;
      } catch (error) {
        await exec('ROLLBACK');
        throw error;
      }
    };
    const next = tail.then(run, run);
    tail = next.catch(() => undefined);
    return next;
  };
}
