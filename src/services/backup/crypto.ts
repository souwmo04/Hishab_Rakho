import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import * as Crypto from 'expo-crypto';

import type { BackupCrypto } from './envelope';

export const appCrypto: BackupCrypto = {
  randomHex: async (bytes) => bytesToHex(await Crypto.getRandomBytesAsync(bytes)),
  sha256Hex: (text) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
  deriveKeyHex: async (password, saltHex, iterations) =>
    bytesToHex(await pbkdf2Async(sha256, password.normalize('NFKC'), hexToBytes(saltHex), { c: iterations, dkLen: 32, asyncTick: 24 })),
  encrypt: async (text, keyHex) => {
    const key = await Crypto.AESEncryptionKey.import(keyHex, 'hex');
    const sealed = await Crypto.aesEncryptAsync(new TextEncoder().encode(text), key);
    return sealed.combined('base64');
  },
  decrypt: async (sealedBase64, keyHex) => {
    const key = await Crypto.AESEncryptionKey.import(keyHex, 'hex');
    const bytes = await Crypto.aesDecryptAsync(Crypto.AESSealedData.fromCombined(sealedBase64), key);
    return new TextDecoder().decode(bytes);
  },
};
