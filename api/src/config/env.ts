import { existsSync } from 'node:fs';
import { z } from 'zod';

if (existsSync('.env')) process.loadEnvFile('.env');

const bool = z.enum(['true', 'false']).transform((v) => v === 'true');
const blankToUndefined = (v: unknown) => (v === '' ? undefined : v);
const optionalString = z.preprocess(blankToUndefined, z.string().optional());

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z.preprocess(blankToUndefined, z.string().url().optional()),
    DB_HOST: optionalString,
    DB_PORT: z.coerce.number().int().positive().default(5432),
    DB_NAME: optionalString,
    DB_USERNAME: optionalString,
    DB_PASSWORD: optionalString,
    DB_SCHEMA: z.string().regex(/^[a-z_][a-z0-9_]*$/).default('scratch'),
    DB_SSL: bool.default('false'),
    APP_URL: z.string().url(),
    CORS_ORIGIN: z.string().min(1),
    PUBLIC_QR_BASE_URL: z.string().url(),
    OTP_MODE: z.enum(['dev']).default('dev'),
    DEV_OTP: z.string().regex(/^\d{6}$/).default('123456'),
    HASH_SECRET: z.string().min(32),
    JWT_SECRET: z.string().min(32),
    ADMIN_SESSION_HOURS: z.coerce.number().int().min(1).max(72).default(12),
    /** Needed only to create the first Super Admin (POST /v1/admin/auth/bootstrap). Remove it afterwards. */
    ADMIN_SETUP_KEY: z.preprocess(blankToUndefined, z.string().min(16).optional()),
    /** Serve Swagger at /docs. Always on outside production. */
    SWAGGER: bool.default('false'),
    DRAW_HOLD_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
  })
  .refine((e) => e.DATABASE_URL || (e.DB_HOST && e.DB_NAME && e.DB_USERNAME), {
    message: 'Set DATABASE_URL (Neon) or DB_HOST + DB_NAME + DB_USERNAME (+ DB_PASSWORD) for local Postgres',
    path: ['DATABASE_URL'],
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid environment:\n${issues}`);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
