# FunFlaze Scratch API (NestJS + TypeORM + Postgres)

Design: `../BACKEND_SYSTEM_DESIGN.md`. UI lives in `funflaze-webapp` (`/q/[token]`, `/retailer`, `/scratch-admin`).

## Local setup

1. In pgAdmin create an empty database `funflaze_scratch` (the migration creates schema `scratch`).
2. `cp .env.example .env`, fill `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USERNAME` / `DB_PASSWORD`
   for your local Postgres, and set `HASH_SECRET` (32+ random chars). For Neon, set `DATABASE_URL`
   instead (it takes priority) and `DB_SSL=true`.
3. Install, migrate, seed, run:

```bash
pnpm install
pnpm migration:run
pnpm seed
pnpm start:dev
```

- Liveness: `GET http://localhost:4000/v1/health`
- Readiness (DB ping): `GET http://localhost:4000/v1/health/ready`
- Swagger (non-production only): `http://localhost:4000/docs`

## Migrations

Hand-written SQL in `src/database/migrations/` (partial unique indexes and CHECKs are explicit).
Do not use TypeORM's `migration:generate`; it would rename every constraint. `synchronize` is always off.

- `pnpm migration:run` – creates schema if missing, applies pending migrations
- `pnpm migration:revert` – undoes the last migration
- `pnpm migration:show` – pending or up to date

Production (Neon): same commands with `DB_SSL=true`; run migrations with the **direct (unpooled)** URL.

## Deploy (Railway)

1. New project → Deploy from GitHub repo `funflazetech/funflaze-scratchcard-api`.
2. Service **Settings → Root Directory**: `api`. Railway builds with `pnpm build` and runs `pnpm start`,
   which applies pending migrations and then starts the API. Keep **1 replica** (migrations run on start).
3. **Settings → Networking → Generate Domain**. Health check path: `/v1/health/ready`.
4. **Variables** (never commit these):
   - `NODE_ENV=production`
   - `DATABASE_URL` = Neon connection string (direct/unpooled), `DB_SSL=true`, `DB_SCHEMA=funflaze_scratch`
   - `APP_URL=https://www.funflaze.com`, `CORS_ORIGIN=https://www.funflaze.com`,
     `PUBLIC_QR_BASE_URL=https://www.funflaze.com/q`
   - `HASH_SECRET`, `JWT_SECRET`: two different random strings, 32+ chars
   - `OTP_MODE=dev`, `DEV_OTP` (until a real SMS provider is added), `ADMIN_SESSION_HOURS=12`
   - Optional: `SWAGGER=true` to keep `/docs` on; `ADMIN_SETUP_KEY` only until the first Super Admin exists.
   - Railway sets `PORT` itself.
5. In the webapp's Vercel project set `SCRATCH_API_URL` to the Railway URL (no `/v1`).
