import { countRecords, parseSnapshot, type Snapshot } from '@/database/backup';
import { cleanName } from '@/utils/name';

export const BACKUP_VERSION = 1;
const FORMAT = 'hishab-rakho-backup';
const KDF_ITERATIONS = 210_000;

/** Crypto the envelope needs. The app uses expo-crypto and @noble/hashes; tests use node:crypto. */
export interface BackupCrypto {
  randomHex(bytes: number): Promise<string>;
  sha256Hex(text: string): Promise<string>;
  /** PBKDF2-SHA256, 256-bit result as hex. */
  deriveKeyHex(password: string, saltHex: string, iterations: number): Promise<string>;
  /** AES-256-GCM. The result carries IV and tag, as base64. */
  encrypt(text: string, keyHex: string): Promise<string>;
  decrypt(sealedBase64: string, keyHex: string): Promise<string>;
}

interface Envelope {
  format: typeof FORMAT;
  version: number;
  createdAt: number;
  records: number;
  encryption: { cipher: 'aes-256-gcm'; kdf: 'pbkdf2-sha256'; iterations: number; salt: string } | null;
  checksum: string;
  data: string;
  /** What the user is called. Only in account copies, which nobody else can open. */
  name?: string;
}

export type BackupInfo = Pick<Envelope, 'createdAt' | 'records'> & { encrypted: boolean; name: string };

export async function sealBackup(snapshot: Snapshot, password: string | null, crypto: BackupCrypto, now = Date.now(), name = ''): Promise<string> {
  const plain = JSON.stringify(snapshot);
  let encryption: Envelope['encryption'] = null;
  let data = plain;
  if (password) {
    const salt = await crypto.randomHex(16);
    encryption = { cipher: 'aes-256-gcm', kdf: 'pbkdf2-sha256', iterations: KDF_ITERATIONS, salt };
    data = await crypto.encrypt(plain, await crypto.deriveKeyHex(password, salt, KDF_ITERATIONS));
  }
  const envelope: Envelope = {
    format: FORMAT, version: BACKUP_VERSION, createdAt: now, records: countRecords(snapshot), encryption, checksum: await crypto.sha256Hex(data), data,
    ...(name ? { name } : null),
  };
  return JSON.stringify(envelope);
}

function readEnvelope(text: string): Envelope {
  let value: Partial<Envelope> | null;
  try {
    value = JSON.parse(text) as Partial<Envelope> | null;
  } catch {
    throw new Error('backup_invalid');
  }
  if (value?.format !== FORMAT || typeof value.version !== 'number' || typeof value.data !== 'string' || typeof value.checksum !== 'string' || typeof value.createdAt !== 'number') {
    throw new Error('backup_invalid');
  }
  if (value.version > BACKUP_VERSION) throw new Error('backup_newer');
  const e = value.encryption;
  if (e && (typeof e.salt !== 'string' || !Number.isInteger(e.iterations) || e.iterations < 1 || e.iterations > 1_000_000)) throw new Error('backup_invalid');
  return { ...value, encryption: e ?? null, records: Number(value.records) || 0 } as Envelope;
}

/** Reads the header and checks the file arrived whole (an interrupted download fails here). */
export async function inspectBackup(text: string, crypto: BackupCrypto): Promise<BackupInfo> {
  const e = readEnvelope(text);
  if ((await crypto.sha256Hex(e.data)) !== e.checksum) throw new Error('backup_invalid');
  return { createdAt: e.createdAt, records: e.records, encrypted: e.encryption !== null, name: typeof e.name === 'string' ? cleanName(e.name) : '' };
}

export async function openBackup(text: string, password: string | null, crypto: BackupCrypto): Promise<Snapshot> {
  await inspectBackup(text, crypto);
  const { encryption, data } = readEnvelope(text);
  let plain = data;
  if (encryption) {
    // Outside the try: a failure here is a fault in the app, not a wrong password.
    const key = await crypto.deriveKeyHex(password ?? '', encryption.salt, encryption.iterations);
    try {
      plain = await crypto.decrypt(data, key);
    } catch (cause) {
      console.warn('Backup did not decrypt:', cause instanceof Error ? cause.message : 'unknown');
      throw new Error('wrong_password');
    }
  }
  try {
    return parseSnapshot(JSON.parse(plain));
  } catch {
    throw new Error('backup_invalid');
  }
}
