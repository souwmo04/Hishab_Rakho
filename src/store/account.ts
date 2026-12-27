import { AppState } from 'react-native';
import { create } from 'zustand';

import { mergeSnapshot, type MergeReport } from '@/database/backup';
import { readSettings, writeSetting } from '@/database/repositories';
import { appCrypto } from '@/services/backup/crypto';
import { googleDrive, signInWithGoogle, signOutOfGoogle } from '@/services/backup/drive';
import { inspectBackup, openBackup, type BackupInfo } from '@/services/backup/envelope';
import { pushToAccount, type AccountState } from '@/services/backup/sync';
import { newId } from '@/utils/id';

import { getDb, mutate, useApp } from './app';

/** `other_copy`: the account holds records this phone has not taken in, so saving is paused. */
type Status = 'idle' | 'saving' | 'failed' | 'signed_out' | 'other_copy';

interface Account {
  account: AccountState | null;
  status: Status;
}

export interface CloudCopy {
  id: string;
  text: string;
  info: BackupInfo;
}

export const useAccount = create<Account>(() => ({ account: null, status: 'idle' }));

const KEY = 'account';
/** Quiet time after the last change before saving, so a run of entries is one upload. */
const WAIT_MS = 15_000;

async function remember(account: AccountState | null): Promise<void> {
  useAccount.setState({ account });
  await writeSetting(getDb(), KEY, JSON.stringify(account));
}

async function fetchCopy(): Promise<CloudCopy | null> {
  const latest = await googleDrive.latest();
  if (!latest) return null;
  const text = await googleDrive.read(latest.id);
  return { id: latest.id, text, info: await inspectBackup(text, appCrypto) };
}

/**
 * Signs in (Google creates the link on first use, so this is sign-up too) and looks for saved records.
 * Returns undefined when the user cancels, and null when the account has no copy yet.
 */
export async function signIn(): Promise<CloudCopy | null | undefined> {
  const email = await signInWithGoogle();
  if (!email) return undefined;
  const copy = await fetchCopy();
  await remember({ email, device: newId(), seen: null, hash: null, savedAt: null });
  useAccount.setState({ status: copy ? 'other_copy' : 'idle' });
  if (!copy) void saveNow();
  return copy;
}

/** Fetches the account's copy again, for when saving is paused. */
export const findCopy = fetchCopy;

/** Call once the copy's records are on this phone: saving may continue. */
export async function acceptCopy(id: string): Promise<void> {
  const { account } = useAccount.getState();
  if (!account) return;
  await remember({ ...account, seen: id });
  useAccount.setState({ status: 'idle' });
  void saveNow();
}

/** For a new installation: brings everything back without questions, as there is nothing to compare with. */
export async function restoreCopy(copy: CloudCopy): Promise<MergeReport> {
  const snapshot = await openBackup(copy.text, null, appCrypto);
  const report = await mutate((db) => mergeSnapshot(db, snapshot));
  await acceptCopy(copy.id);
  return report;
}

export async function signOut(): Promise<void> {
  await signOutOfGoogle().catch(() => undefined);
  await remember(null);
  useAccount.setState({ status: 'idle' });
}

let running: Promise<void> | null = null;
let again = false;

async function save(): Promise<void> {
  const { account, status } = useAccount.getState();
  if (!account || status === 'other_copy') return;
  useAccount.setState({ status: 'saving' });
  try {
    const { result, state } = await pushToAccount(getDb(), googleDrive, account, appCrypto);
    // The user may have signed out while the upload ran.
    if (useAccount.getState().account?.device !== account.device) return;
    if (result === 'saved') await remember(state);
    useAccount.setState({ status: result === 'other_copy' ? 'other_copy' : 'idle' });
  } catch (error) {
    if (useAccount.getState().account) useAccount.setState({ status: error instanceof Error && error.message === 'signed_out' ? 'signed_out' : 'failed' });
  }
}

/** One upload at a time; a request made during one runs after it. */
export function saveNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await save();
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Loads the signed-in account and keeps its copy up to date. Returns a function that stops it. */
export function watchAccount(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let changed = true;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!changed || !useAccount.getState().account) return;
    changed = false;
    void saveNow().then(() => {
      if (useAccount.getState().status === 'failed') changed = true;
    });
  };
  const stopData = useApp.subscribe((now, before) => {
    if (now.dataVersion === before.dataVersion) return;
    changed = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, WAIT_MS);
  });
  // Leaving saves at once; coming back retries anything that failed offline.
  const appState = AppState.addEventListener('change', (state) => {
    if (state !== 'inactive') flush();
  });
  void readSettings(getDb()).then((saved) => {
    const account = saved[KEY] ? (JSON.parse(saved[KEY]) as AccountState | null) : null;
    if (account) useAccount.setState({ account });
    flush();
  });
  return () => {
    if (timer) clearTimeout(timer);
    stopData();
    appState.remove();
  };
}
