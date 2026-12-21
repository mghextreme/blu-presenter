import { randomBytes } from 'node:crypto';
import {
  decryptToken,
  encryptToken,
  parseTokenEncryptionKey,
} from '../token-cipher';

describe('token-cipher', () => {
  const key = randomBytes(32);

  it('decrypts what it encrypts', () => {
    const encrypted = encryptToken('refresh-token', key);

    expect(encrypted).not.toContain('refresh-token');
    expect(decryptToken(encrypted, key)).toBe('refresh-token');
  });

  it('encrypts the same token differently each time', () => {
    expect(encryptToken('token', key)).not.toBe(encryptToken('token', key));
  });

  it('returns tokens stored before encryption unchanged', () => {
    expect(decryptToken('BQD-legacy.token_1//x', key)).toBe(
      'BQD-legacy.token_1//x',
    );
  });

  it('rejects a token encrypted under another key', () => {
    const encrypted = encryptToken('token', randomBytes(32));

    expect(() => decryptToken(encrypted, key)).toThrow();
  });

  it('rejects a tampered token', () => {
    const [iv, authTag, ciphertext] = encryptToken('token', key)
      .slice('enc:v1:'.length)
      .split('.');
    const flipped = Buffer.from(ciphertext, 'base64url').map(
      (byte) => byte ^ 0xff,
    );
    const tampered = `enc:v1:${iv}.${authTag}.${Buffer.from(flipped).toString('base64url')}`;

    expect(() => decryptToken(tampered, key)).toThrow();
  });

  it('rejects a malformed encrypted token', () => {
    expect(() => decryptToken('enc:v1:only-one-part', key)).toThrow(
      'Malformed encrypted token',
    );
  });

  describe('parseTokenEncryptionKey', () => {
    it('accepts a base64 key of 32 bytes', () => {
      const base64Key = key.toString('base64');

      expect(parseTokenEncryptionKey(base64Key).equals(key)).toBe(true);
    });

    it('rejects a key of another length', () => {
      expect(() =>
        parseTokenEncryptionKey(randomBytes(16).toString('base64')),
      ).toThrow('TOKEN_ENCRYPTION_KEY must be 32 bytes');
    });
  });
});
