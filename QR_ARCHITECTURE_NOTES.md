# FunFlaze Retailer QR — Architecture Notes

Clear notes on how retailer QR codes will be generated, assigned, scanned, and managed.

---

## 1. Core idea

A printed QR is **permanent**.

It encodes only:

```text
https://go.funflaze.com/q/{public_token}
```

It does **not** encode:

- Retailer ID
- Shop name
- Campaign page
- Reward details
- Admin credentials
- Customer data

The server decides what that QR means after each scan.

---

## 2. Two IDs (important)

| Field | Purpose | Visible in QR URL? |
|-------|---------|--------------------|
| `id` (internal UUID) | Database primary key, used by foreign keys | No |
| `public_token` | Value encoded in the printed QR URL | Yes |

Example:

```text
id           = 018f52b1-d133-7aa8-9123-a841cf982011   ← internal only
public_token = K7M4PX9D2QWL                           ← printed in QR
```

Why separate them:

- Internal foreign keys stay stable.
- Public token can be rotated if a QR is compromised.
- Guessing other QR records becomes harder.

---

## 3. How a QR is generated

QR is created **once**, usually before or during retailer onboarding.

### Workflow

```text
1. Admin generates QR inventory
2. System creates a qr_codes row
3. System generates a random public_token
4. System builds URL: https://go.funflaze.com/q/{public_token}
5. System renders QR image from that URL
6. Poster / sticker is printed
```

### Rules

- `public_token` is generated **once at creation**, not on every scan.
- Every later scan of that physical QR uses the **same URL**.
- Status starts as `UNASSIGNED` if no retailer is linked yet.
- After retailer assignment, status becomes `ACTIVE`.

---

## 4. Separate QR table (yes)

Retailer QR data is stored separately from the retailer profile.

### Why

- Generate QRs before the shop exists
- Reassign QRs later
- Keep assignment history
- Add new columns / foreign keys without breaking the retailer table
- Track which physical QR was scanned

### Main tables

#### `qr_codes`

Permanent physical QR identity.

```text
id
public_token        UNIQUE
status              UNASSIGNED | ACTIVE | DISABLED | RETIRED
destination_id      optional (mutable portal/campaign config)
created_at
updated_at
```

#### `qr_assignments`

Current and past retailer links.

```text
id
qr_code_id          → qr_codes.id
retailer_id         → retailers.id
assigned_at
unassigned_at       NULL = currently active
assigned_by         → admin_users.id
```

Rule: only one active assignment per QR  
(`unassigned_at IS NULL` unique on `qr_code_id`)

#### `qr_destinations` (optional but recommended)

What the QR opens today.

```text
id
qr_code_id
campaign_id
portal_version
config_json
effective_from
effective_to
```

#### Related tables

```text
retailers
scan_sessions
scan_events
customers
claims
card_batches
inventory_ledger
```

---

## 5. How QR is managed after generation

### A. Assign to retailer

```text
QR (UNASSIGNED)
   ↓
Admin assigns to Sharma General Store
   ↓
qr_assignments row created
QR status = ACTIVE
```

Customer scan now opens Sharma General Store experience.

### B. Reassign to another retailer

```text
Close old assignment (set unassigned_at)
Create new assignment for new retailer
```

Printed QR stays the same.  
Old scans still keep the old retailer snapshot.

### C. Change destination / campaign page

Update `qr_destinations`.  
Printed QR stays the same.

### D. Disable QR

Set status to `DISABLED` or `RETIRED`.  
Scan shows inactive / not available.

### E. Rotate public token (rare)

Only if compromised or intentionally replaced:

1. Generate new `public_token`
2. Mark old token revoked
3. Optionally redirect old token temporarily
4. Print new poster for retailer portal download

---

## 6. What happens when a customer scans

```text
Customer scans printed QR
        ↓
GET https://go.funflaze.com/q/{public_token}
        ↓
Server looks up qr_codes by public_token
        ↓
Checks QR is ACTIVE
        ↓
Finds active qr_assignment → retailer
        ↓
Checks retailer is APPROVED
        ↓
Creates NEW scan_session_id for this visit
        ↓
Opens correct customer portal for that retailer
```

### Two different IDs during scan

| ID | Changes every scan? | Meaning |
|----|---------------------|---------|
| `public_token` | No | Identifies the physical QR |
| `scan_session_id` | Yes | Identifies this one visit |

Example:

```text
QR public_token: K7M4PX9D2QWL   ← same forever for that sticker

Scan 1 → session S-1001
Scan 2 → session S-1002
Scan 3 → session S-1003
```

### Attribution kept forever

Each scan/claim stores:

- Which QR was scanned
- Which retailer owned it at that time
- Which customer verified (after OTP)
- Which reward/batch was issued
- Timestamp and funnel events

---

## 7. Domain / URL rules

### Recommended permanent scan domain

```text
https://go.funflaze.com/q/{public_token}
```

Keep this hostname long-term.

### If hosting / servers change

No problem. Keep the same domain and point DNS to new infrastructure.

### If subdomain must change later

Already printed QRs **cannot be rewritten**.

Options:

1. Keep old subdomain alive and redirect:

```text
go.funflaze.com/q/{token}
        ↓ 301/302
scan.funflaze.com/q/{token}
```

2. Issue new QR from retailer portal with the new domain, and replace physical posters over time.

Best practice: choose `go.funflaze.com` once and never abandon it.

---

## 8. Security — what is primary control

The QR token is an **identifier**, not a login password.

### Primary security controls

1. Server-side QR validation (exists, active, assigned, retailer approved)
2. Customer OTP before reward claim
3. Campaign claim rules (e.g. 1 reward per phone per day)
4. Server-side reward draw + inventory transactions
5. Retailer portal authentication
6. Admin authentication + roles + MFA
7. Rate limiting
8. HTTPS + secure session cookies
9. Database uniqueness / constraints
10. Audit logs

Even if someone knows a valid QR URL, they still must pass OTP, claim limits, and server business rules.

---

## 9. Two different QR types

Keep these separate:

### A. Shop QR (permanent)

```text
https://go.funflaze.com/q/{public_token}
```

Purpose: open customer portal and identify scan source.

### B. Voucher / redemption QR (per claim)

```text
https://go.funflaze.com/redeem/{secure_claim_token}
```

Purpose: verify one claimed reward at the counter.

Do not put editable reward text as the only QR payload.

---

## 10. Practical operating flow

```text
Admin creates QR inventory
   ↓
Print posters / stickers
   ↓
Register retailer
   ↓
Approve retailer
   ↓
Assign QR to retailer
   ↓
Retailer downloads poster from retailer portal
   ↓
Customer scans shop QR
   ↓
Server resolves QR → retailer → portal
   ↓
Customer scratches / verifies OTP / claims
   ↓
Claim is tied to QR + retailer + customer + scan session
```

---

## 11. Current prototype vs production

### Already in UI prototype

- QR rendering
- `/s/[token]` style routing
- Token → retailer lookup
- Approval gate
- Customer portal flow

### Must build for production

- Real `qr_codes` + `qr_assignments` tables
- Permanent `go.funflaze.com` resolver
- Scan session logging
- Real OTP
- Server-side draw + inventory
- Persistent claims
- Admin QR generate / assign / reassign UI
- Retailer auth + poster download of assigned QR

---

## 12. Short answers

**Will each scan generate a new public token?**  
No. Public token is fixed at QR creation. Each scan creates a new scan session.

**Can we generate QR first and assign retailer later?**  
Yes. Separate `qr_codes` + `qr_assignments` tables.

**Can we update the destination later without reprinting?**  
Yes. Update destination/assignment in DB. Printed URL stays the same.

**Can we change subdomain later?**  
Only safely with redirects from the old domain, or by issuing new posters.

**Is UUID fine?**  
Yes for internal `id`. Prefer a separate random `public_token` in the URL.

**Is hiding UUID the main security?**  
No. Server validation, OTP, auth, rate limits, and claim rules are the main security.
