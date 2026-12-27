import { AppState } from 'react-native';
import { create } from 'zustand';

import { countRecords, eraseRecords, mergeSnapshot, takeSnapshot, type MergeReport } from '@/database/backup';
import { readSettings, writeSetting } from '@/database/repositories';
import { appCrypto } from '@/services/backup/crypto';
import { currentGoogleEmail, googleDrive, signInWithGoogle, signOutOfGoogle, type GoogleUser } from '@/services/backup/drive';
import { inspectBackup, openBackup, type BackupInfo } from '@/services/backup/envelope';
import { pushToAccount, type AccountState } from '@/services/backup/sync';
import { newId } from '@/utils/id';
import { cleanName } from '@/utils/name';

import { getDb, mutate, setSettings, useApp } from './app';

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
/** Whose records are on this phone. Kept after signing out, so the next account never gets them unasked. */
const OWNER_KEY = 'account_owner';
/** Quiet time after the last change before saving, so a run of entries is one upload. */
const WAIT_MS = 15_000;

async function remember(account: AccountState | null): Promise<void> {
  useAccount.setState({ account });
  await writeSetting(getDb(), KEY, JSON.stringify(account));
  if (account) await writeSetting(getDb(), OWNER_KEY, JSON.stringify(account.email));
}

/** The other person's email when this phone holds records that belong to them. */
async function otherOwner(email: string): Promise<string | null> {
  const saved = (await readSettings(getDb()))[OWNER_KEY];
  const owner = saved ? (JSON.parse(saved) as string | null) : useAccount.getState().account?.email;
  if (!owner || owner === email) return null;
  return countRecords(await takeSnapshot(getDb())) > 0 ? owner : null;
}

const startWith = (user: GoogleUser): AccountState => ({ email: user.email, device: newId(), seen: null, hash: null, savedAt: null });

/** The name chosen earlier wins, then the one in the account, then Google's. */
async function adoptName(...names: string[]): Promise<void> {
  const name = [useApp.getState().settings.userName, ...names].map(cleanName).find(Boolean);
  if (name) await setSettings({ userName: name });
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
 * `mayMix` is asked before records of one account are added to another.
 */
export async function signIn(mayMix: (owner: string, email: string) => Promise<boolean>): Promise<CloudCopy | null | undefined> {
  const user = await signInWithGoogle();
  if (!user) return undefined;
  const owner = await otherOwner(user.email);
  if (owner && !(await mayMix(owner, user.email))) {
    await signOutOfGoogle().catch(() => undefined);
    return undefined;
  }
  const { account } = useAccount.getState();
  if (account?.email === user.email) {
    // Only the permission had run out: carry on where this phone was.
    useAccount.setState({ status: 'idle' });
    void saveNow();
    return null;
  }
  const copy = await fetchCopy();
  await remember(startWith(user));
  await adoptName(copy?.info.name ?? '', user.name);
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

/** Saves everything and says whether it arrived, which must be so before anything is erased. */
async function savedAll(): Promise<boolean> {
  await saveNow();
  return useAccount.getState().status === 'idle';
}

/** Takes this account's records off the phone. They stay in the account. */
async function clearPhone(): Promise<void> {
  await mutate(eraseRecords);
  await writeSetting(getDb(), OWNER_KEY, 'null');
  await setSettings({ userName: '' });
}

/** With `erase`, the phone is emptied too, but only once everything is safe in the account. */
export async function signOut({ erase = false } = {}): Promise<void> {
  if (erase) {
    if (!(await savedAll())) throw new Error('save_first');
    await clearPhone();
  }
  await signOutOfGoogle().catch(() => undefined);
  await remember(null);
  useAccount.setState({ status: 'idle' });
  if (erase) await setSettings({ onboarded: false });
}

/** Nothing may be uploaded while Google already answers for the next account. */
let switching = false;

/**
 * Puts another account's records in place of this one's. The current records are saved first, and
 * nothing is erased until the next account has answered. Returns null when the user cancels.
 */
export async function switchAccount(): Promise<'switched' | 'new' | 'same' | null> {
  const { account } = useAccount.getState();
  if (!account) return null;
  if (!(await savedAll())) throw new Error('save_first');
  switching = true;
  try {
    // Google only offers the list of accounts to someone who is signed out.
    await signOutOfGoogle();
    const user = await signInWithGoogle();
    if (!user) {
      useAccount.setState({ status: 'signed_out' });
      return null;
    }
    if (user.email === account.email) return 'same';
    const copy = await fetchCopy();
    const snapshot = copy ? await openBackup(copy.text, null, appCrypto) : null;
    await clearPhone();
    await remember(startWith(user));
    await adoptName(copy?.info.name ?? '', user.name);
    if (!copy || !snapshot) {
      useAccount.setState({ status: 'idle' });
      await setSettings({ onboarded: false });
      return 'new';
    }
    await mutate((db) => mergeSnapshot(db, snapshot));
    await remember({ ...useAccount.getState().account!, seen: copy.id });
    useAccount.setState({ status: 'idle' });
    return 'switched';
  } catch (error) {
    // Still the first account's records: Google must not answer for anybody else.
    if (useAccount.getState().account?.email === account.email) {
      await signOutOfGoogle().catch(() => undefined);
      useAccount.setState({ status: 'signed_out' });
    }
    throw error;
  } finally {
    switching = false;
  }
}

let running: Promise<void> | null = null;
let again = false;

async function save(): Promise<void> {
  const { account, status } = useAccount.getState();
  if (!account || status === 'other_copy' || switching) return;
  useAccount.setState({ status: 'saving' });
  try {
    if ((await currentGoogleEmail()) !== account.email) throw new Error('signed_out');
    const { result, state } = await pushToAccount(getDb(), googleDrive, account, appCrypto, Date.now(), useApp.getState().settings.userName);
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
    if (now.dataVersion === before.dataVersion && now.settings.userName === before.settings.userName) return;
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
