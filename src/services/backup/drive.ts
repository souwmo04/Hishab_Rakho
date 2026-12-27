import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';

import type { CloudStore } from './sync';

/**
 * Signs in with Google and stores backups in the user's own Drive, in the hidden app-data folder:
 * this app can reach nothing else there, and no server of ours is involved.
 * Google recognises the app by package name and signing certificate; see docs/GOOGLE_SIGN_IN.md.
 */
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const NAME = 'hishab-rakho-backup.json';
const API = 'https://www.googleapis.com';
const KEEP = 5;
const TIMEOUT_MS = 60_000;
let configured = false;

function configure() {
  if (!configured) GoogleSignin.configure({ scopes: [SCOPE] });
  configured = true;
}

export interface GoogleUser {
  email: string;
  /** First name, to suggest as the user's name. */
  name: string;
}

/** Returns null when the user closes the dialog. */
export async function signInWithGoogle(): Promise<GoogleUser | null> {
  configure();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    const { email, givenName, name } = response.data.user;
    return { email, name: givenName ?? name ?? '' };
  } catch (error) {
    const code = isErrorWithCode(error) ? error.code : '';
    if (code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS) return null;
    // 10 is DEVELOPER_ERROR: Google does not know this package name and certificate yet.
    if (code === '10' || code === 'DEVELOPER_ERROR') throw new Error('sign_in_not_ready');
    throw new Error('cloud_unreachable');
  }
}

export async function signOutOfGoogle(): Promise<void> {
  configure();
  await GoogleSignin.signOut();
}

/** Which account Google would use now, or null when nobody is signed in. */
export async function currentGoogleEmail(): Promise<string | null> {
  configure();
  const user = GoogleSignin.getCurrentUser();
  if (user) return user.user.email;
  const silent = await GoogleSignin.signInSilently();
  return silent.type === 'success' ? silent.data.user.email : null;
}

async function accessToken(): Promise<string> {
  configure();
  if (!GoogleSignin.getCurrentUser() && (await GoogleSignin.signInSilently()).type !== 'success') throw new Error('signed_out');
  return (await GoogleSignin.getTokens()).accessToken;
}

async function request(url: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const token = await accessToken();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...init, signal: abort.signal, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
    if (response.status === 401 && retry) {
      await GoogleSignin.clearCachedAccessToken(token);
      return await request(url, init, false);
    }
    if (!response.ok) throw new Error(response.status === 401 ? 'signed_out' : `drive_${response.status}`);
    return response;
  } finally {
    clearTimeout(timer);
  }
}

interface DriveFile {
  id: string;
  appProperties?: { device?: string };
}

async function list(): Promise<DriveFile[]> {
  const query = new URLSearchParams({ spaces: 'appDataFolder', q: `name = '${NAME}' and trashed = false`, orderBy: 'createdTime desc', fields: 'files(id,appProperties)' });
  const { files } = (await (await request(`${API}/drive/v3/files?${query.toString()}`)).json()) as { files: DriveFile[] };
  return files;
}

export const googleDrive: CloudStore = {
  latest: async () => {
    const [file] = await list();
    return file ? { id: file.id, device: file.appProperties?.device ?? null } : null;
  },
  read: async (id) => (await request(`${API}/drive/v3/files/${id}?alt=media`)).text(),
  save: async (content, device) => {
    const boundary = `hishab${Date.now()}`;
    const type = 'Content-Type: application/json; charset=UTF-8';
    const meta = JSON.stringify({ name: NAME, parents: ['appDataFolder'], appProperties: { device } });
    const body = [`--${boundary}`, type, '', meta, `--${boundary}`, type, '', content, `--${boundary}--`, ''].join('\r\n');
    const response = await request(`${API}/upload/drive/v3/files?uploadType=multipart&fields=id`, {
      method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body,
    });
    const { id } = (await response.json()) as { id: string };
    // Older copies go only after the new one has fully arrived.
    try {
      for (const old of (await list()).slice(KEEP)) await request(`${API}/drive/v3/files/${old.id}`, { method: 'DELETE' });
    } catch {
      // An extra old copy does no harm; the next save tries again.
    }
    return id;
  },
};
