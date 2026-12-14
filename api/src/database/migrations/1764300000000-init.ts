import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  BATCH_ALLOCATIONS,
  BATCH_STATUSES,
  CARD_POOLS,
  CITIES,
  CLAIM_RULES,
  CLAIM_STATUSES,
  DRAW_STATUSES,
  QR_STATUSES,
  RETAILER_DOCUMENT_KINDS,
  RETAILER_STATUSES,
  RETAILER_TYPES,
  SCAN_EVENT_TYPES,
} from '../../common/enums';

const list = (values: readonly string[]) => values.map((v) => `'${v.replace(/'/g, "''")}'`).join(', ');
const timestamps = `created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()`;

export class Init1764300000000 implements MigrationInterface {
  name = 'Init1764300000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);

    await q.query(`CREATE SCHEMA IF NOT EXISTS ${s}`);

    await q.query(`
      CREATE TABLE ${s}.campaigns (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(120) NOT NULL,
        status varchar(16) NOT NULL DEFAULT 'DRAFT' CHECK (status IN (${list(["DRAFT", "ACTIVE", "ENDED"])})),
        starts_at timestamptz NOT NULL,
        ends_at timestamptz NOT NULL,
        claim_rule varchar(16) NOT NULL DEFAULT 'PER_DAY' CHECK (claim_rule IN (${list(CLAIM_RULES)})),
        budget integer CHECK (budget >= 0),
        ${timestamps},
        CHECK (ends_at > starts_at)
      )`);
    await q.query(`CREATE UNIQUE INDEX campaigns_one_active ON ${s}.campaigns (status) WHERE status = 'ACTIVE'`);

    await q.query(`
      CREATE TABLE ${s}.products (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        item_code varchar(32) NOT NULL UNIQUE,
        name varchar(120) NOT NULL,
        active boolean NOT NULL DEFAULT true,
        sort_order integer NOT NULL DEFAULT 0,
        ${timestamps}
      )`);

    await q.query(`
      CREATE TABLE ${s}.retailers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        shop_name varchar(160) NOT NULL,
        owner_name varchar(120) NOT NULL,
        phone varchar(16) NOT NULL UNIQUE CHECK (phone ~ '^\\+91[6-9][0-9]{9}$'),
        email varchar(254),
        address varchar(300) NOT NULL,
        city varchar(32) NOT NULL CHECK (city IN (${list(CITIES)})),
        pincode char(6) NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),
        type varchar(32) NOT NULL CHECK (type IN (${list(RETAILER_TYPES)})),
        gst varchar(15),
        pan varchar(10),
        upi_id varchar(100),
        status varchar(16) NOT NULL DEFAULT 'PENDING' CHECK (status IN (${list(RETAILER_STATUSES)})),
        reject_reason text,
        approved_at timestamptz,
        ${timestamps}
      )`);
    await q.query(`CREATE INDEX retailers_status_city ON ${s}.retailers (status, city)`);

    await q.query(`
      CREATE TABLE ${s}.retailer_documents (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        retailer_id uuid NOT NULL REFERENCES ${s}.retailers (id) ON DELETE CASCADE,
        kind varchar(16) NOT NULL CHECK (kind IN (${list(RETAILER_DOCUMENT_KINDS)})),
        blob_url text NOT NULL,
        ${timestamps}
      )`);
    await q.query(`CREATE INDEX retailer_documents_retailer ON ${s}.retailer_documents (retailer_id)`);

    await q.query(`
      CREATE TABLE ${s}.qr_generation_batches (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        quantity integer NOT NULL CHECK (quantity > 0),
        campaign_id uuid REFERENCES ${s}.campaigns (id) ON DELETE SET NULL,
        note varchar(200),
        ${timestamps}
      )`);

    await q.query(`
      CREATE TABLE ${s}.qr_codes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        public_token varchar(16) NOT NULL UNIQUE,
        status varchar(16) NOT NULL DEFAULT 'UNASSIGNED' CHECK (status IN (${list(QR_STATUSES)})),
        generation_batch_id uuid REFERENCES ${s}.qr_generation_batches (id) ON DELETE SET NULL,
        ${timestamps}
      )`);
    await q.query(`CREATE INDEX qr_codes_status ON ${s}.qr_codes (status, created_at DESC)`);
    await q.query(`CREATE INDEX qr_codes_batch ON ${s}.qr_codes (generation_batch_id)`);

    await q.query(`
      CREATE TABLE ${s}.qr_assignments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        qr_code_id uuid NOT NULL REFERENCES ${s}.qr_codes (id) ON DELETE RESTRICT,
        retailer_id uuid NOT NULL REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        assigned_at timestamptz NOT NULL DEFAULT now(),
        unassigned_at timestamptz,
        assigned_by uuid,
        ${timestamps},
        CHECK (unassigned_at IS NULL OR unassigned_at >= assigned_at)
      )`);
    await q.query(`CREATE UNIQUE INDEX qr_assignments_active_qr ON ${s}.qr_assignments (qr_code_id) WHERE unassigned_at IS NULL`);
    await q.query(`CREATE UNIQUE INDEX qr_assignments_active_retailer ON ${s}.qr_assignments (retailer_id) WHERE unassigned_at IS NULL`);

    await q.query(`
      CREATE TABLE ${s}.card_batches (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_id uuid NOT NULL REFERENCES ${s}.campaigns (id) ON DELETE RESTRICT,
        name varchar(120) NOT NULL,
        pool varchar(16) NOT NULL CHECK (pool IN (${list(CARD_POOLS)})),
        kind varchar(16) NOT NULL CHECK (kind IN (${list(["COUPON", "FREE_PRODUCT", "GIFT_VOUCHER", "BETTER_LUCK"])})),
        reward_text varchar(120) NOT NULL,
        terms text NOT NULL DEFAULT '',
        cost_per_card integer NOT NULL DEFAULT 0 CHECK (cost_per_card >= 0),
        weight integer NOT NULL CHECK (weight > 0),
        validity_hours integer NOT NULL CHECK (validity_hours > 0),
        valid_from timestamptz NOT NULL,
        valid_to timestamptz NOT NULL,
        status varchar(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN (${list(BATCH_STATUSES)})),
        quantity integer CHECK (quantity >= 0),
        allocation varchar(16) NOT NULL DEFAULT 'SHARED' CHECK (allocation IN (${list(BATCH_ALLOCATIONS)})),
        cities text[] NOT NULL DEFAULT '{}',
        retailer_types text[] NOT NULL DEFAULT '{}',
        product_id uuid REFERENCES ${s}.products (id) ON DELETE SET NULL,
        ${timestamps},
        CHECK (valid_to > valid_from),
        CHECK (allocation = 'SHARED' OR pool = 'DEDICATED')
      )`);
    await q.query(`CREATE INDEX card_batches_campaign ON ${s}.card_batches (campaign_id, status, pool)`);

    await q.query(`
      CREATE TABLE ${s}.card_batch_retailers (
        batch_id uuid NOT NULL REFERENCES ${s}.card_batches (id) ON DELETE CASCADE,
        retailer_id uuid NOT NULL REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        quantity integer CHECK (quantity >= 0),
        PRIMARY KEY (batch_id, retailer_id)
      )`);
    await q.query(`CREATE INDEX card_batch_retailers_retailer ON ${s}.card_batch_retailers (retailer_id)`);

    await q.query(`
      CREATE TABLE ${s}.customers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        phone varchar(16) NOT NULL UNIQUE CHECK (phone ~ '^\\+91[6-9][0-9]{9}$'),
        city varchar(32) CHECK (city IN (${list(CITIES)})),
        blocked boolean NOT NULL DEFAULT false,
        blocked_reason text,
        first_seen_at timestamptz NOT NULL DEFAULT now(),
        ${timestamps}
      )`);

    await q.query(`
      CREATE TABLE ${s}.scan_sessions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        qr_code_id uuid NOT NULL REFERENCES ${s}.qr_codes (id) ON DELETE RESTRICT,
        retailer_id uuid NOT NULL REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        campaign_id uuid REFERENCES ${s}.campaigns (id) ON DELETE RESTRICT,
        ip_hash varchar(64),
        user_agent varchar(400),
        ${timestamps}
      )`);
    await q.query(`CREATE INDEX scan_sessions_retailer ON ${s}.scan_sessions (retailer_id, created_at DESC)`);

    await q.query(`
      CREATE TABLE ${s}.scan_events (
        id bigserial PRIMARY KEY,
        session_id uuid NOT NULL REFERENCES ${s}.scan_sessions (id) ON DELETE CASCADE,
        retailer_id uuid NOT NULL REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        type varchar(32) NOT NULL CHECK (type IN (${list(SCAN_EVENT_TYPES)})),
        payload jsonb,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX scan_events_type_time ON ${s}.scan_events (type, created_at)`);
    await q.query(`CREATE INDEX scan_events_retailer_type ON ${s}.scan_events (retailer_id, type, created_at)`);
    await q.query(`CREATE INDEX scan_events_session ON ${s}.scan_events (session_id)`);

    await q.query(`
      CREATE TABLE ${s}.card_draws (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id uuid NOT NULL UNIQUE REFERENCES ${s}.scan_sessions (id) ON DELETE CASCADE,
        retailer_id uuid NOT NULL REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        batch_id uuid REFERENCES ${s}.card_batches (id) ON DELETE RESTRICT,
        stock_retailer_id uuid REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        status varchar(16) NOT NULL DEFAULT 'HELD' CHECK (status IN (${list(DRAW_STATUSES)})),
        held_until timestamptz NOT NULL,
        ${timestamps}
      )`);
    await q.query(`CREATE INDEX card_draws_held ON ${s}.card_draws (batch_id, stock_retailer_id, held_until) WHERE status = 'HELD'`);

    await q.query(`
      CREATE TABLE ${s}.otp_requests (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id uuid NOT NULL REFERENCES ${s}.scan_sessions (id) ON DELETE CASCADE,
        phone varchar(16) NOT NULL,
        code_hash varchar(64) NOT NULL,
        expires_at timestamptz NOT NULL,
        attempts smallint NOT NULL DEFAULT 0,
        consumed_at timestamptz,
        ${timestamps}
      )`);
    await q.query(`CREATE INDEX otp_requests_session ON ${s}.otp_requests (session_id, created_at DESC)`);
    await q.query(`CREATE INDEX otp_requests_phone ON ${s}.otp_requests (phone, created_at DESC)`);

    await q.query(`
      CREATE TABLE ${s}.claims (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        draw_id uuid NOT NULL UNIQUE REFERENCES ${s}.card_draws (id) ON DELETE RESTRICT,
        session_id uuid NOT NULL REFERENCES ${s}.scan_sessions (id) ON DELETE RESTRICT,
        customer_id uuid NOT NULL REFERENCES ${s}.customers (id) ON DELETE RESTRICT,
        retailer_id uuid NOT NULL REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        campaign_id uuid NOT NULL REFERENCES ${s}.campaigns (id) ON DELETE RESTRICT,
        batch_id uuid NOT NULL REFERENCES ${s}.card_batches (id) ON DELETE RESTRICT,
        stock_retailer_id uuid REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        code varchar(16) NOT NULL UNIQUE,
        redeem_token varchar(64) NOT NULL UNIQUE,
        status varchar(16) NOT NULL DEFAULT 'CLAIMED' CHECK (status IN (${list(CLAIM_STATUSES)})),
        claimed_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL,
        claim_day date NOT NULL,
        redeemed_at timestamptz,
        redeemed_product_id uuid REFERENCES ${s}.products (id) ON DELETE RESTRICT,
        redeemed_by uuid,
        ${timestamps},
        CHECK (status <> 'REDEEMED' OR (redeemed_at IS NOT NULL AND redeemed_product_id IS NOT NULL))
      )`);
    await q.query(
      `CREATE UNIQUE INDEX claims_one_per_day ON ${s}.claims (customer_id, retailer_id, campaign_id, claim_day) WHERE status <> 'VOID'`,
    );
    await q.query(`CREATE INDEX claims_stock ON ${s}.claims (batch_id, stock_retailer_id, status, expires_at)`);
    await q.query(`CREATE INDEX claims_retailer_time ON ${s}.claims (retailer_id, claimed_at DESC)`);
    await q.query(`CREATE INDEX claims_customer ON ${s}.claims (customer_id, claimed_at DESC)`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    const tables = [
      'claims',
      'otp_requests',
      'card_draws',
      'scan_events',
      'scan_sessions',
      'customers',
      'card_batch_retailers',
      'card_batches',
      'qr_assignments',
      'qr_codes',
      'qr_generation_batches',
      'retailer_documents',
      'retailers',
      'products',
      'campaigns',
    ];
    for (const t of tables) await q.query(`DROP TABLE IF EXISTS ${s}.${t}`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
