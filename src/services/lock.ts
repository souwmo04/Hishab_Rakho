import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

/**
 * The lock lives in the Android Keystore, outside the database, because the database is not
 * opened (and its encryption key is not read) until the lock is passed.
 */
interface LockRecord {
  salt: string;
  hash: string;
  biometric: boolean;
  failures: number;
  /** No attempts are accepted before this time. */
  waitUntil: number;
}

const KEY = 'hishab.lock';
export const PIN_LENGTH = 4;

interface LockState {
  enabled: boolean;
  biometric: boolean;
  locked: boolean;
}

export const useLock = create<LockState>(() => ({ enabled: false, biometric: false, locked: false }));

const read = async (): Promise<LockRecord | null> => {
  const text = await SecureStore.getItemAsync(KEY);
  return text ? (JSON.parse(text) as LockRecord) : null;
};
const write = (record: LockRecord) => SecureStore.setItemAsync(KEY, JSON.stringify(record));
const hashPin = (pin: string, salt: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

export async function loadLock(): Promise<void> {
  const record = await read();
  useLock.setState({ enabled: !!record, biometric: record?.biometric ?? false, locked: !!record });
}

export async function setPin(pin: string): Promise<void> {
  const salt = Crypto.randomUUID();
  const biometric = useLock.getState().biometric;
  await write({ salt, hash: await hashPin(pin, salt), biometric, failures: 0, waitUntil: 0 });
  useLock.setState({ enabled: true });
}

export async function removePin(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
  useLock.setState({ enabled: false, biometric: false, locked: false });
}

export type PinResult = { ok: true } | { ok: false; waitSeconds: number };

/** After five wrong tries each further one costs a growing wait, which survives a restart. */
export async function checkPin(pin: string): Promise<PinResult> {
  const record = await read();
  if (!record) return { ok: true };
  const now = Date.now();
  if (now < record.waitUntil) return { ok: false, waitSeconds: Math.ceil((record.waitUntil - now) / 1000) };
  if ((await hashPin(pin, record.salt)) === record.hash) {
    if (record.failures) await write({ ...record, failures: 0, waitUntil: 0 });
    return { ok: true };
  }
  const failures = record.failures + 1;
  const wait = failures < 5 ? 0 : Math.min(900, 30 * 2 ** (failures - 5));
  await write({ ...record, failures, waitUntil: wait ? now + wait * 1000 : 0 });
  return { ok: false, waitSeconds: wait };
}

export async function biometricsAvailable(): Promise<boolean> {
  return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
}

export async function askBiometric(prompt: string, cancel: string): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: cancel, disableDeviceFallback: true });
  return result.success;
}

export async function setBiometric(on: boolean): Promise<void> {
  const record = await read();
  if (!record) return;
  await write({ ...record, biometric: on });
  useLock.setState({ biometric: on });
}
