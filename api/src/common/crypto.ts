import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env';

export const hmac = (purpose: string, value: string) =>
  createHmac('sha256', env.HASH_SECRET).update(`${purpose}:${value}`).digest('hex');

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
