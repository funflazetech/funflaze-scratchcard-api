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
