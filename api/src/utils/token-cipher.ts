import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_BYTES = 32;
const IV_BYTES = 12;
/** Marks an encrypted value. Values without it were stored before
 * encryption was introduced and are read as plaintext. */
const ENCRYPTED_PREFIX = 'enc:v1:';

/** Decodes a base64 key of 32 bytes, as `openssl rand -base64 32` prints. */
export function parseTokenEncryptionKey(base64Key: string): Buffer {
  const key = Buffer.from(base64Key, 'base64');
  if (key.length !== KEY_BYTES) {
    throw new Error(
      `TOKEN_ENCRYPTION_KEY must be ${KEY_BYTES} bytes, base64-encoded (generate one with: openssl rand -base64 32)`,
    );
  }
  return key;
}

/** Encrypts a token with AES-256-GCM under a fresh random IV. */
export function encryptToken(plaintext: string, key: Buffer): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  return (
    ENCRYPTED_PREFIX +
    [iv, cipher.getAuthTag(), ciphertext]
      .map((part) => part.toString('base64url'))
      .join('.')
  );
}

/**
 * Decrypts a value written by `encryptToken`, and returns any other value
 * unchanged. Throws when the value was encrypted under another key or was
 * tampered with.
 */
export function decryptToken(stored: string, key: Buffer): string {
  if (!stored.startsWith(ENCRYPTED_PREFIX)) {
    return stored;
  }

  const parts = stored.slice(ENCRYPTED_PREFIX.length).split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted token');
  }
  const [iv, authTag, ciphertext] = parts.map((part) =>
    Buffer.from(part, 'base64url'),
  );

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString('utf8');
}
