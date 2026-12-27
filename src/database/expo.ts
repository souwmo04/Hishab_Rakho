import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';

import { createTx, type Db } from './db';
import { migrate } from './migrations';

const KEY_NAME = 'hishab.db.key';
const DB_NAME = 'hishab.db';

/** A random 256-bit key, held by the Android Keystore through SecureStore. */
async function databaseKey(): Promise<string> {
  const saved = await SecureStore.getItemAsync(KEY_NAME);
  if (saved) return saved;
  const bytes = await Crypto.getRandomBytesAsync(32);
  const key = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(KEY_NAME, key);
  return key;
}

export async function openAppDatabase(): Promise<Db> {
  const native = await SQLite.openDatabaseAsync(DB_NAME);
  const cipher = await native.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
  if (!cipher) throw new Error('sqlcipher_missing');
  await native.execAsync(`PRAGMA key = "x'${await databaseKey()}'"`);
  await native.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const exec = (sql: string) => native.execAsync(sql);
  const db: Db = {
    exec,
    run: async (sql, params = []) => ({ changes: (await native.runAsync(sql, params)).changes }),
    all: (sql, params = []) => native.getAllAsync(sql, params),
    get: (sql, params = []) => native.getFirstAsync(sql, params),
    tx: createTx(exec),
  };
  await migrate(db);
  return db;
}
