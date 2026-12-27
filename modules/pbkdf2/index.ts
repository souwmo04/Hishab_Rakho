import { requireOptionalNativeModule } from 'expo';

interface Pbkdf2 {
  deriveSha256Hex(password: string, saltHex: string, iterations: number): Promise<string>;
}

/** Null where the native module does not exist (iOS, web). */
export default requireOptionalNativeModule<Pbkdf2>('Pbkdf2');
