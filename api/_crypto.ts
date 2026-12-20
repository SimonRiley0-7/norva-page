import crypto from 'node:crypto';

const PREFIX = 'enc:v1:';

function resolveKey(keyOverride?: string): Buffer | null {
  const raw = (keyOverride ?? process.env.TOKEN_ENC_KEY ?? '').trim();
  if (!raw) return null;
  return crypto.createHash('sha256').update(raw).digest();
}

export function encryptToken(plaintext: string | null | undefined, keyOverride?: string): string | null {
  if (!plaintext) return null;
  if (plaintext.startsWith(PREFIX)) return plaintext;
  const key = resolveKey(keyOverride);
  if (!key) return plaintext;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptToken(stored: string | null | undefined, keyOverride?: string): string | null {
  if (!stored) return null;
  if (!stored.startsWith(PREFIX)) return stored;
  const key = resolveKey(keyOverride);
  if (!key) return null;

  const parts = stored.slice(PREFIX.length).split(':');
  if (parts.length !== 3) return null;
  const [ivB64, tagB64, dataB64] = parts;

  try {
    const iv = Buffer.from(ivB64, 'base64url');
    const tag = Buffer.from(tagB64, 'base64url');
    const data = Buffer.from(dataB64, 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}
