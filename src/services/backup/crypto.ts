import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import * as Crypto from 'expo-crypto';

import Pbkdf2 from '../../../modules/pbkdf2';
import type { BackupCrypto } from './envelope';

export const appCrypto: BackupCrypto = {
  randomHex: async (bytes) => bytesToHex(await Crypto.getRandomBytesAsync(bytes)),
  sha256Hex: (text) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
  deriveKeyHex: async (password, saltHex, iterations) => {
    const text = password.normalize('NFKC');
    if (Pbkdf2) return Pbkdf2.deriveSha256Hex(text, saltHex, iterations);
    // Same result, but many times slower in JavaScript.
    return bytesToHex(await pbkdf2Async(sha256, text, hexToBytes(saltHex), { c: iterations, dkLen: 32, asyncTick: 24 }));
  },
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
