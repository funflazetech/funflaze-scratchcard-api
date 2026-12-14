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
| Order (2026-12-14) | **OTP first, for everyone**: scan QR → phone + OTP → draw/scratch → (if won) box code + address. `scan_sessions.customer_id` / `verified_at` record the verified number |
| Draw | Needs a verified session (409 "Verify your mobile number first"). A win is allotted (claim created, REWARD_ALLOTTED) in the same transaction as the draw; drawing again returns the same card + voucher |
| Re-scan | Allowed — new session, new OTP, new draw. The claim rule (1 reward per phone per shop per day/week/campaign) is checked at OTP verify (`ALREADY_CLAIMED`, no card used) and again at draw |
| Pools | One **mixed weighted draw** over eligible dedicated + general batches |
| Better Luck | Only when no eligible batch has stock; no OTP/claim |
| Per-retailer stock | Strict — a shop never borrows another shop's allocation |
| Budget | Recorded only (`budget`, `cost_per_card`), not enforced |
| Claim limit | 1 claim per **phone per shop per day (IST)**, checked at OTP verify → "already rewarded today" (DB unique index `claims_one_per_day`) |
| Stock | Available = qty − active holds − unexpired claims − redeemed. Only redeem consumes; expired claims return to stock |
| Campaigns | Exactly one ACTIVE (DB unique index `campaigns_one_active`) |
| Redemption | Superseded 2026-12-14 — see Claiming / Box codes below |
| Voucher validity | `validity_hours` per batch |
| Retailers | Admin-registered only. One QR per retailer. QRs pre-generated, then assigned by typing the token or camera-scanning the sticker |
| Auth | **Admin: built** — email + password, JWT (HS256) in an httpOnly cookie or Bearer header, roles with permissions (see §5). Retailer phone + OTP. SMS provider TBD (`OTP_MODE=dev` for now) |
| Files | Vercel Blob (retailer documents, later) |
| Videos | How-to-play from FunFlaze YouTube playlist; ad from Bunny (unskippable). How-to-play opened from a retailer's QR session = +1 view for that retailer |
| Customer data | Phone (E.164 `+91…`) + city (taken from retailer) |
| Scale | ~100 shops, ~50k scans, Indore / Bhopal / Jabalpur |
| URLs | Local `APP_URL=http://localhost:3000`, shop QR = `{APP_URL}/q/{public_token}`; voucher QR = `{APP_URL}/redeem/{redeem_token}` |
| Card types (2026-12-14) | `PRIZE` (physical, admin `prizes` master), `E_VOUCHER` (Amazon/Flipkart, emailed manually — no code upload, nothing shown on screen), `FREE_GAME` (winner picks one game from the batch's list; shipped), `BETTER_LUCK`. `PERCENT_OFF` / `AMOUNT_OFF` are **retired**: can't be created or activated; old batches were paused by migration `box-codes`, old claims stay readable |
| Box codes (2026-12-14) | Every product box has a unique printed code = product `code_prefix` (2–4 letters, set on Items) + `-` + 6 chars from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, e.g. `FS-7K2Q9M`. Admin generates per item in `box_code_batches` (≤ 20,000 per run, numbered Batch 1, 2… per item). Each batch is split into **print sets** (`box_code_sets`, 500/1,000/2,000 labels; codes numbered `seq` 1…N). Each set is printed (A4 QR labels with optional cover sheet; label shows item · B{batch} · S{set} · #seq) or exported as CSV, and marked printed → sent to packing on its own; batch status = Not printed / Partly printed / Printed / Sent to packing. Prefix is locked once codes exist. Codes can be voided (damaged label) |
| Claiming (2026-12-14) | Nothing is redeemed at the shop. After OTP + win, the customer submits the claim form: box code (typed or scanned) + full name, alternate phone (≠ verified phone), Gmail, address, city, state, pincode (all required) + game for FREE_GAME, within `validity_hours`. In one transaction the code is locked and marked `USED` with the claim and the **shop of the scanned QR** (any code works at any shop); fulfilment → `REQUESTED`. Input is case-insensitive, dash optional. Wrong code → `claims.code_attempts`++, blocked after 10. Details editable until shipped; box code can't change |
| Fulfilment | Admin → Winners: prizes/free games "Mark shipped" (`ARRANGED`) → "Mark delivered" (`HANDED_OVER`); e-vouchers "Mark voucher sent" (`HANDED_OVER`) |
| Sales tracking | Used box codes = boxes sold, reported by item / shop / city / date (`GET /admin/box-codes/sales`), on the dashboard and in the retailer portal |
| Retailer portal | Read-only: QR, scans, winners, boxes sold by item, recent winners (masked phone). Redeem / lookup endpoints removed |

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
(QR_SCANNED → OTP_SENT → OTP_VERIFIED → GET_REWARD → REWARD_ALLOTTED → BOX_CODE, where BOX_CODE = claims with a used box code).
CARD_SCRATCHED is still recorded (client event) but not on the funnel, since the win is allotted before scratching.
Dashboard `boxSales`: today / last7 / last30 / total, plus `byProduct` and `byShop` (top 10) with the same windows.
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
| POST | `/sessions/:id/otp/send` | Send OTP to phone (first step; 409 once the session is verified) |
| POST | `/sessions/:id/otp/verify` | Verify → `{status:"VERIFIED"}` or `{status:"ALREADY_CLAIMED"}`; blocked number → 403 |
| POST | `/sessions/:id/draw` | Weighted draw for a verified session; a win returns `voucher` (claim already created) |
| GET | `/claims/:secureToken` | Show won reward + claim status |
| POST | `/claims/:secureToken/details` | Claim form: box code + delivery details (10/min) |

### Retailer (auth)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/retailer/auth/login` | Session/JWT |
| GET | `/retailer/me` | Shop + stats |
| GET | `/retailer/qr` | Assigned QR + poster payload |
| GET | `/retailer/summary` | Read-only stats: scans, winners, boxes sold by item, recent winners |

Hide card-pool internals from retailer responses.

### Admin (auth + roles)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/admin/auth/bootstrap` | One-time: first Super Admin. Header `x-setup-key: $ADMIN_SETUP_KEY`; refused once an active Super Admin exists. Returns a temporary password |
| POST | `/admin/auth/login` `/logout` | Email + password → JWT (cookie `ff_admin` + `accessToken` in the body for Swagger/API clients) |
| GET / POST | `/admin/auth/me` `/admin/auth/change-password` | Current admin; change password (ends other sessions) |
| GET/POST/PATCH | `/admin/users` `/admin/users/:id` `/admin/users/:id/reset-password` | Create (temporary password shown once), change role, turn on/off, reset password. Needs `users.manage` |
| GET/POST/PATCH/DELETE | `/admin/roles` `/admin/roles/permissions` `/admin/roles/:id` | Custom roles; the built-in Super Admin role (`*`) cannot be changed |
| CRUD | `/admin/retailers` | Onboard, approve, suspend |
| CRUD | `/admin/qr-codes` | Generate inventory |
| POST | `/admin/qr-codes/:id/assign` | Assign/reassign |
| CRUD | `/admin/batches` | Pools, weights, caps |
| CRUD | `/admin/campaigns` | |
| GET | `/admin/claims` `/admin/customers` `/admin/videos` | Ops views |
| POST/GET | `/admin/box-codes/generate` `/batches?productId&status&from&to` `/batches/:id` | Generate (with setSize), list with filters, batch + its sets |
| GET | `/admin/box-codes/batches/:id/codes?set=` `/batches/:id/export?set=` | Codes / CSV of a whole batch or one set |
| PATCH | `/admin/box-codes/batches/:id/sets/:setNo` | Mark a set printed / sent to packing (or undo) |
| GET/PATCH | `/admin/box-codes?productId&batchId&setNo&status&q` `/admin/box-codes/:id` | Find a code; void/restore |
| GET | `/admin/box-codes/sales?groupBy=product\|retailer\|city` | Boxes sold |

---

## 5. Auth (built for admin, 2026-12-14)

1. **Admin:** a global guard protects every `/v1/admin/*` route. A JWT (`sub`, `ver`, audience `ff-admin`, `ADMIN_SESSION_HOURS`) is read from the `ff_admin` httpOnly cookie or `Authorization: Bearer`. The user is re-loaded on every request, so turning a user off, changing a role, resetting or changing a password (bumps `token_version`) applies at once.
2. **Permissions:** each admin controller declares its area with `@Perm('boxcodes')`: GET needs `area.view`, other methods `area.manage` (manage includes view). A route with no `@Perm` is Super Admin only, so new routes are locked by default. Item, prize and campaign lists are open to any signed-in admin (dropdown data). The permission list lives in `modules/admin-auth/permissions.ts`.
3. **Passwords:** scrypt; temporary passwords must be changed at first login (all other admin routes answer 403 until then). Min 10 chars with letters and digits. 5 wrong passwords lock the account for 15 min; login is also rate-limited (10/min per IP).
4. **Guard rails:** you can't turn off yourself or change your own role; at least one active Super Admin always remains.
5. **Webapp:** `/scratch-admin/*` checks `/admin/auth/me` (client side), sends logged-out users to `/scratch-admin/login`, shows only the menu items the role allows. Users & roles: `/scratch-admin/users`. Own password: `/scratch-admin/account`.
6. Retailer: separate phone + OTP session (`/v1/retailer`). `/q/*` stays public; claims are OTP-gated in Nest.
7. CORS: the webapp calls the API through its own `/api/scratch` rewrite (same origin), so cookies stay first-party.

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
JWT_SECRET=            # admin JWT signing key, 32+ chars
ADMIN_SESSION_HOURS=12
ADMIN_SETUP_KEY=       # only to create the first Super Admin; remove after
SWAGGER=false          # true = keep /docs on in production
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
