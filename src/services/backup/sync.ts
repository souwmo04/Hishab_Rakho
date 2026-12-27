import { countRecords, takeSnapshot } from '@/database/backup';
import type { Db } from '@/database/db';

import { sealBackup, type BackupCrypto } from './envelope';

/** Where account copies live. The app uses Google Drive; tests use memory. */
export interface CloudStore {
  latest(): Promise<{ id: string; device: string | null } | null>;
  read(id: string): Promise<string>;
  /** Stores a new copy and returns its id. */
  save(content: string, device: string): Promise<string>;
}

export interface AccountState {
  email: string;
  /** Random id of this installation, so a phone recognises its own copies. */
  device: string;
  /** The newest copy already combined into this phone's records. */
  seen: string | null;
  /** Checksum of the records as last saved. */
  hash: string | null;
  savedAt: number | null;
}

export interface PushResult {
  result: 'saved' | 'same' | 'other_copy';
  state: AccountState;
}

/**
 * Saves the records to the account if they changed. It refuses while the account holds a copy this
 * phone has not taken in: otherwise a freshly installed, empty app would replace years of records.
 */
export async function pushToAccount(db: Db, cloud: CloudStore, state: AccountState, crypto: BackupCrypto, now = Date.now(), name = ''): Promise<PushResult> {
  const snapshot = await takeSnapshot(db);
  const hash = await crypto.sha256Hex(JSON.stringify(snapshot) + name);
  const latest = await cloud.latest();
  if (latest && latest.device !== state.device && latest.id !== state.seen) return { result: 'other_copy', state };
  if (latest && hash === state.hash) return { result: 'same', state };
  if (countRecords(snapshot) === 0) return { result: 'same', state };
  const id = await cloud.save(await sealBackup(snapshot, null, crypto, now, name), state.device);
  return { result: 'saved', state: { ...state, seen: id, hash, savedAt: now } };
}
