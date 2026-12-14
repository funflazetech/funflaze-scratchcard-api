import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env';

export const hmac = (purpose: string, value: string) =>
  createHmac('sha256', env.HASH_SECRET).update(`${purpose}:${value}`).digest('hex');

const secretKey = (purpose: string) => createHash('sha256').update(`${purpose}:${env.HASH_SECRET}`).digest();

/** AES-256-GCM; output is iv.tag.ciphertext in base64url. */
export function encryptSecret(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secretKey('e-voucher'), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64url')).join('.');
}

export function decryptSecret(sealed: string) {
  const [iv, tag, data] = sealed.split('.').map((p) => Buffer.from(p, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', secretKey('e-voucher'), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

type SessionPayload = { sub: string; aud: string; exp: number };

const sign = (data: string) => createHmac('sha256', env.HASH_SECRET).update(`session:${data}`).digest('base64url');

export function signSession(sub: string, aud: string, ttlSeconds: number) {
  const payload: SessionPayload = { sub, aud, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${data}.${sign(data)}`;
}

export function verifySession(token: string | undefined, aud: string): string | null {
  if (!token) return null;
  const [data, signature] = token.split('.');
  if (!data || !signature || !safeEqual(signature, sign(data))) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString()) as SessionPayload;
    return payload.aud === aud && payload.exp > Date.now() / 1000 ? payload.sub : null;
  } catch {
    return null;
  }
}

export function readCookie(header: string | undefined, name: string) {
  for (const part of header?.split(';') ?? []) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}
