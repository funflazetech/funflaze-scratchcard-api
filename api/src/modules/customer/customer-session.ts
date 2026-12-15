import type { Response } from 'express';
import { readCookie, signSession, verifySession } from '../../common/crypto';
import { isProd } from '../../config/env';

/** Customer stays signed in after one OTP: later scans on this phone skip the OTP. */
export const CUSTOMER_COOKIE = 'ff_customer';
const AUDIENCE = 'ff-customer';
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, secure: isProd, path: '/' };

export const customerIdFrom = (cookieHeader: string | undefined) => verifySession(readCookie(cookieHeader, CUSTOMER_COOKIE), AUDIENCE);

export const setCustomerCookie = (res: Response, customerId: string) =>
  res.cookie(CUSTOMER_COOKIE, signSession(customerId, AUDIENCE, SESSION_SECONDS), { ...cookieOptions, maxAge: SESSION_SECONDS * 1000 });

export const clearCustomerCookie = (res: Response) => res.clearCookie(CUSTOMER_COOKIE, cookieOptions);
