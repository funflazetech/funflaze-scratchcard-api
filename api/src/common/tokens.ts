import { randomBytes, randomInt } from 'node:crypto';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const TOKEN_PATTERN = /^[0-9A-HJKMNP-TV-Z]{12}$/;

export const randomCode = (length: number) =>
  Array.from({ length }, () => CROCKFORD[randomInt(CROCKFORD.length)]).join('');

export const newPublicToken = () => randomCode(12);

export const newClaimCode = () => `FZ-${randomCode(4)}-${randomCode(4)}`;

export const newRedeemToken = () => randomBytes(24).toString('base64url');

export function parseQrInput(input: string): string | null {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/\/q\/([^/?#\s]+)/i);
  const raw = (fromUrl ? fromUrl[1] : trimmed)
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0');
  return TOKEN_PATTERN.test(raw) ? raw : null;
}

/** Box codes: no 0/O/1/I/L so customers can't mistype them. 31^6 ≈ 887M per prefix. */
const BOX_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const newBoxCode = (prefix: string) =>
  `${prefix}-${Array.from({ length: 6 }, () => BOX_ALPHABET[randomInt(BOX_ALPHABET.length)]).join('')}`;

/** "fs 7k2q9m", "FS7K2Q9M" → "FS-7K2Q9M"; null when it can't be a box code. */
export function normalizeBoxCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const match = /^([A-Z]{2,4})([A-Z0-9]{6})$/.exec(raw);
  return match ? `${match[1]}-${match[2]}` : null;
}
