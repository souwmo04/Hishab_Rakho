import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
import Constants from 'expo-constants';

/**
 * Optional Google Drive storage. Off until a Google Cloud OAuth client exists for this app's
 * package name and signing certificate; see docs/GOOGLE_DRIVE.md. The file lives in Drive's
 * hidden app-data folder, so the app can reach nothing else in the user's Drive.
 */
export const driveEnabled = Constants.expoConfig?.extra?.googleDriveBackup === true;

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const NAME = 'hishab-rakho-backup.json';
const API = 'https://www.googleapis.com';
let configured = false;

/** Returns null when the user closes the Google dialog. */
async function accessToken(): Promise<string | null> {
  if (!configured) {
    GoogleSignin.configure({ scopes: [SCOPE] });
    configured = true;
  }
  await GoogleSignin.hasPlayServices();
  if (!GoogleSignin.getCurrentUser()) {
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
  }
  return (await GoogleSignin.getTokens()).accessToken;
}

async function request(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`drive_${response.status}`);
  return response;
}

async function listFiles(token: string): Promise<{ id: string }[]> {
  const query = new URLSearchParams({ spaces: 'appDataFolder', q: `name = '${NAME}'`, orderBy: 'createdTime desc', fields: 'files(id)' });
  const { files } = (await (await request(token, `${API}/drive/v3/files?${query.toString()}`)).json()) as { files: { id: string }[] };
  return files;
}

/**
 * Uploads a new file first and removes older ones only after it has fully arrived, so an
 * interrupted upload always leaves the previous backup in place. The last three are kept.
 */
export async function uploadToDrive(content: string): Promise<boolean> {
  const token = await accessToken();
  if (!token) return false;
  const boundary = `hishab${Date.now()}`;
  const body = [
    `--${boundary}`, 'Content-Type: application/json; charset=UTF-8', '', JSON.stringify({ name: NAME, parents: ['appDataFolder'] }),
    `--${boundary}`, 'Content-Type: application/json; charset=UTF-8', '', content, `--${boundary}--`, '',
  ].join('\r\n');
  await request(token, `${API}/upload/drive/v3/files?uploadType=multipart`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body });
  for (const file of (await listFiles(token)).slice(3)) await request(token, `${API}/drive/v3/files/${file.id}`, { method: 'DELETE' });
  return true;
}

/** `undefined`: the user cancelled. `null`: nothing is stored in this account. */
export async function downloadFromDrive(): Promise<string | null | undefined> {
  const token = await accessToken();
  if (!token) return undefined;
  const [latest] = await listFiles(token);
  return latest ? (await request(token, `${API}/drive/v3/files/${latest.id}?alt=media`)).text() : null;
}

export const signOutOfDrive = () => GoogleSignin.signOut();
