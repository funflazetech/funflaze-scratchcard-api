# FunFlaze Scratch Card — Backend System Design (NestJS)

Companion to `QR_ARCHITECTURE_NOTES.md`.  
**UI** ships inside `funflaze-webapp` on Vercel (`www.funflaze.com`).  
**This repo** (`funflaze-scratchcard-app`) owns the Nest API + Scratch Postgres (folder `api/` — implement here).

Status: **Phase 1A built** (Nest 11 + TypeORM 0.3 + Postgres, schema `scratch`, health endpoints, full
schema migration, products seed — see `api/README.md`). Next: 1B admin APIs + `/scratch-admin` wiring,
1C customer flow, 1D retailer redeem. Update this file as the API lands.

## 0. Agreed business rules (2026-11-28)

| Topic | Rule |
|---|---|
| Draw | Server draws on "Get reward"; card **held 10 min** (`DRAW_HOLD_MINUTES`) for that scan session, released if no OTP |
| Re-scan | Allowed — new session, new draw. Limit only enforced at OTP verify |
| Pools | One **mixed weighted draw** over eligible dedicated + general batches |
| Better Luck | Only when no eligible batch has stock; no OTP/claim |
| Per-retailer stock | Strict — a shop never borrows another shop's allocation |
| Budget | Recorded only (`budget`, `cost_per_card`), not enforced |
| Claim limit | 1 claim per **phone per shop per day (IST)**, checked at OTP verify → "already rewarded today" (DB unique index `claims_one_per_day`) |
| Stock | Available = qty − active holds − unexpired claims − redeemed. Only redeem consumes; expired claims return to stock |
| Campaigns | Exactly one ACTIVE (DB unique index `campaigns_one_active`) |
| Redemption | Retailer scans customer's voucher QR in portal + picks item from admin **items master** (`products`); reporting only, incentives offline |
| Voucher validity | `validity_hours` per batch |
| Retailers | Admin-registered only. One QR per retailer. QRs pre-generated, then assigned by typing the token or camera-scanning the sticker |
| Auth | Admin JWT + OTP, retailer phone + OTP — later phase. SMS provider TBD (`OTP_MODE=dev` for now) |
| Files | Vercel Blob (retailer documents, later) |
| Videos | How-to-play from FunFlaze YouTube playlist; ad from Bunny (unskippable). How-to-play opened from a retailer's QR session = +1 view for that retailer |
| Customer data | Phone (E.164 `+91…`) + city (taken from retailer) |
| Scale | ~100 shops, ~50k scans, Indore / Bhopal / Jabalpur |
| URLs | Local `APP_URL=http://localhost:3000`, shop QR = `{APP_URL}/q/{public_token}`; voucher QR = `{APP_URL}/redeem/{redeem_token}` |

---

## 1. Target topology

```text
www.funflaze.com
  └─ Next.js (store + Scratch screens) on Vercel
       ├─ Payload + Neon  → e‑commerce / CMS
       └─ calls Scratch API ↓

api.funflaze.com   (or www rewrite /api/scratch/* → Nest)
  └─ NestJS on Railway
       └─ Postgres (Neon DB #2 / schema `scratch`, or Railway Postgres)
```

| Piece | Host | Notes |
|-------|------|--------|
| Store + Scratch UI | Vercel | One domain for customers |
| Store DB | Neon (existing) | Payload only |
| Scratch Nest API | **Railway** (default) | Long-running Node; OTP, claims, jobs |
| Scratch DB | Neon second DB **or** Railway Postgres | Nest owns schema; not Payload collections |

Alternatives to Railway: Render, Fly.io. Avoid Nest-as-main-API on Vercel serverless.

### Browser vs API

```text
GET  www.funflaze.com/q/{public_token}     → Next page
GET  www.funflaze.com/retailer             → Next page
GET  www.funflaze.com/scratch-admin        → Next page

POST api.funflaze.com/v1/...               → Nest
```

Optional: Vercel rewrite `www.funflaze.com/api/scratch/*` → Railway Nest so the browser mostly stays on www.

Permanent printed QR (preferred long-term):

```text
https://go.funflaze.com/q/{public_token}
```

`go` can resolve/redirect into the Next UI; Nest still does resolve/draw/OTP/claim.

---

## 2. Domains of responsibility

**Nest owns**

- QR inventory, assign/reassign, resolve by `public_token`
- Retailers lifecycle + approval
- Card batches / pools / weighted draw + inventory ledger
- Scan sessions + funnel events
- Customer OTP + claims + voucher/redeem tokens
- Scratch admin auth (roles) + retailer portal auth
- Campaigns, how-to-play video view counters (server-side)

**Next / Payload owns**

- E‑com catalog, cart, Razorpay, orders, blog, careers, media
- Payload admin at `/admin`

Do **not** model Scratch transactional tables as Payload collections.

---

## 3. Core data model (Scratch Postgres)

**Implemented** in `api/src/database/migrations/1764300000000-init.ts` (source of truth; entities in
`api/src/database/entities/`). Tables: `campaigns`, `products`, `retailers`, `retailer_documents`,
`qr_generation_batches`, `qr_codes`, `qr_assignments`, `card_batches`, `card_batch_retailers`,
`customers`, `scan_sessions`, `scan_events`, `card_draws`, `otp_requests`, `claims`.
Key DB-enforced rules: one ACTIVE campaign; one active assignment per QR and per retailer;
`PER_RETAILER` allocation only on DEDICATED pool; 1 claim per customer/retailer/campaign/day;
REDEEMED claims must carry `redeemed_at` + `redeemed_product_id`; enums as CHECK constraints.
Funnel = distinct sessions per `scan_events.type`
(QR_SCANNED → GET_REWARD → CARD_SCRATCHED → OTP_VERIFIED → REWARD_ALLOTTED → REDEEMED).
Later tables: `admin_users`, `retailer_users`, `how_to_play_videos`, `ad_videos`, `audit_log`.

The original sketch below is kept for reference. See also `QR_ARCHITECTURE_NOTES.md` for QR rules.

### Identity & access

```text
admin_users          id, email, password_hash, role (SUPER_ADMIN|OPS|...), mfa, created_at
retailer_users       id, retailer_id, phone/email, password_hash or OTP-only, created_at
```

### Retail & QR

```text
retailers            id, shop_name, owner, phone, email, address, city, pincode, gst, type, status, ...
qr_codes             id, public_token UNIQUE, status (UNASSIGNED|ACTIVE|DISABLED|RETIRED), created_at
qr_assignments       id, qr_code_id, retailer_id, assigned_at, unassigned_at NULL=active, assigned_by
                     UNIQUE partial: one active assignment per qr_code_id
qr_destinations      optional — campaign/portal config over time
```

### Rewards

```text
campaigns
card_batches         pool DEDICATED|GENERAL, kind, reward, weight, qty, issued, claimed, retailer filters, dates, status
inventory_ledger     append-only stock movements (draw/claim/void)
```

### Customer journey

```text
customers            id, phone UNIQUE (normalized), ...
scan_sessions        id, qr_code_id, retailer_id (snapshot), public_token, started_at, ...
scan_events          session_id, event_type, payload_json, at
claims               id, session_id, customer_id, batch_id, code, status, secure_redeem_token, expires_at, ...
```

**Rules**

- Printed QR encodes only `public_token` (not retailer id).
- Each scan creates a **new** `scan_session`; token does not rotate.
- Draw + decrement inventory **only on server**, inside a transaction.
- Claim after OTP; enforce campaign rules (e.g. 1 reward / phone / day).

---

## 4. API surface (v1 sketch)

Prefix: `/v1`. All mutating admin/retailer routes require auth.

### Public / customer

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/q/:publicToken/resolve` | Active QR → retailer + portal config (or inactive) |
| POST | `/q/:publicToken/sessions` | Start scan session |
| POST | `/sessions/:id/events` | Funnel events (how-to-play, scratch start, …) |
| POST | `/sessions/:id/draw` | Server-side weighted draw |
| POST | `/sessions/:id/otp/send` | Send OTP to phone |
| POST | `/sessions/:id/otp/verify` | Verify + create claim |
| GET | `/claims/:secureToken` | Redeem/display voucher (counter) |

### Retailer (auth)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/retailer/auth/login` | Session/JWT |
| GET | `/retailer/me` | Shop + stats |
| GET | `/retailer/qr` | Assigned QR + poster payload |
| GET | `/retailer/claims` | Recent claims to honour |

Hide card-pool internals from retailer responses.

### Admin (auth + roles)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/admin/auth/login` | Session/JWT + MFA later |
| CRUD | `/admin/retailers` | Onboard, approve, suspend |
| CRUD | `/admin/qr-codes` | Generate inventory |
| POST | `/admin/qr-codes/:id/assign` | Assign/reassign |
| CRUD | `/admin/batches` | Pools, weights, caps |
| CRUD | `/admin/campaigns` | |
| GET | `/admin/claims` `/admin/customers` `/admin/videos` | Ops views |

---

## 5. Auth plan (UI gates)

1. Nest issues httpOnly session cookie or JWT (admin vs retailer audiences).
2. Next middleware:
   - `/scratch-admin/*` → require admin session (else login page)
   - `/retailer/*` → require retailer session
   - `/q/*` → public; claim still OTP-gated in Nest
3. CORS: allow `www.funflaze.com` only (or same-origin via rewrite).

---

## 6. Suggested Nest module layout (`api/`)

```text
api/
  src/
    main.ts
    app.module.ts
    config/
    modules/
      auth/
      retailers/
      qr/
      batches/
      campaigns/
      scans/
      claims/
      customers/
      admin/
    common/          # guards, zod pipes, pagination
  prisma/ or drizzle/
  Dockerfile
```

Chosen: **TypeORM** with hand-written migrations (no `synchronize`). class-validator DTOs on every
input; zod validates env at boot.

---

## 7. Env (Nest)

```text
DATABASE_URL=
JWT_SECRET= or SESSION_SECRET=
OTP_PROVIDER_*=
CORS_ORIGIN=https://www.funflaze.com
PUBLIC_QR_BASE_URL=https://go.funflaze.com/q
APP_URL=https://www.funflaze.com
```

---

## 8. Implementation order

1. Scaffold Nest in `api/`, connect Postgres, migrate `retailers` + `qr_codes` + `qr_assignments`.
2. `GET resolve` + wire `funflaze-webapp` `/q/[token]` to Nest (drop static token map).
3. Sessions + draw + OTP + claims.
4. Admin auth + protect `/scratch-admin`; retailer auth + `/retailer`.
5. Batches/inventory hard rules; metrics; MFA for admin.

---

## 9. Explicit non-goals (this phase)

- Nest on Vercel as primary Scratch API
- Mixing Scratch claims into Payload Orders
- Encoding retailer id or reward text as the only shop-QR payload
- Trusting client-side `drawCard` / claim codes in production

---

## 10. Cross-links

| Doc | Location |
|-----|----------|
| QR deep dive | `./QR_ARCHITECTURE_NOTES.md` |
| UI handoff (moved into webapp) | `../funflaze-webapp/SCRATCH_CONTEXT.md` |
| Old UI prototype | `./ui/` (reference only; production UI is webapp) |
