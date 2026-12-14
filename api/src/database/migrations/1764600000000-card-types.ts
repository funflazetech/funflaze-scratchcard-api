import type { MigrationInterface, QueryRunner } from 'typeorm';

const timestamps = `created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()`;

const PHYSICAL_PRIZES = ['Bicycle', 'PS3', 'PS4', 'Cricket Bat', 'FunFlaze Cap', 'Water Bottle', 'School Bag', 'LCD TV'];
const E_VOUCHER_BRANDS = ['Amazon', 'Flipkart'];
const E_VOUCHER_VALUES = [100, 200, 500, 1000];

export class CardTypes1764600000000 implements MigrationInterface {
  name = 'CardTypes1764600000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);

    await q.query(`
      CREATE TABLE ${s}.prizes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(120) NOT NULL,
        type varchar(16) NOT NULL CHECK (type IN ('PHYSICAL', 'E_VOUCHER')),
        brand varchar(40),
        face_value integer CHECK (face_value > 0),
        active boolean NOT NULL DEFAULT true,
        sort_order integer NOT NULL DEFAULT 0,
        ${timestamps},
        CHECK (type = 'PHYSICAL' OR (brand IS NOT NULL AND face_value IS NOT NULL))
      )`);
    await q.query(`CREATE UNIQUE INDEX prizes_name_key ON ${s}.prizes (lower(name))`);

    let order = 0;
    for (const name of PHYSICAL_PRIZES) {
      order += 10;
      await q.query(`INSERT INTO ${s}.prizes (name, type, sort_order) VALUES ($1, 'PHYSICAL', $2)`, [name, order]);
    }
    for (const brand of E_VOUCHER_BRANDS) {
      for (const value of E_VOUCHER_VALUES) {
        order += 10;
        await q.query(
          `INSERT INTO ${s}.prizes (name, type, brand, face_value, sort_order) VALUES ($1, 'E_VOUCHER', $2, $3, $4)`,
          [`${brand} Gift Voucher ₹${value}`, brand, value, order],
        );
      }
    }

    await q.query(`
      CREATE TABLE ${s}.card_batch_products (
        batch_id uuid NOT NULL REFERENCES ${s}.card_batches (id) ON DELETE CASCADE,
        product_id uuid NOT NULL REFERENCES ${s}.products (id) ON DELETE RESTRICT,
        PRIMARY KEY (batch_id, product_id)
      )`);

    await q.query(`
      ALTER TABLE ${s}.card_batches
        ADD COLUMN discount_value integer,
        ADD COLUMN min_order_amount integer CHECK (min_order_amount >= 0),
        ADD COLUMN max_discount_amount integer CHECK (max_discount_amount > 0),
        ADD COLUMN prize_id uuid REFERENCES ${s}.prizes (id) ON DELETE RESTRICT`);

    await q.query(`ALTER TABLE ${s}.card_batches DROP CONSTRAINT card_batches_kind_check`);
    await q.query(
      `UPDATE ${s}.card_batches SET kind = 'PERCENT_OFF', discount_value = LEAST(100, GREATEST(1, substring(reward_text FROM '(\\d+)\\s*%')::int))
        WHERE kind = 'COUPON' AND reward_text ~ '\\d+\\s*%'`,
    );
    await q.query(
      `UPDATE ${s}.card_batches SET kind = 'AMOUNT_OFF', discount_value = GREATEST(1, COALESCE(substring(reward_text FROM '(\\d+)')::int, 1))
        WHERE kind IN ('COUPON', 'GIFT_VOUCHER')`,
    );
    await q.query(
      `INSERT INTO ${s}.card_batch_products (batch_id, product_id)
       SELECT id, product_id FROM ${s}.card_batches WHERE kind = 'FREE_PRODUCT' AND product_id IS NOT NULL`,
    );
    await q.query(`UPDATE ${s}.card_batches SET kind = 'FREE_GAME' WHERE kind = 'FREE_PRODUCT'`);
    await q.query(
      `ALTER TABLE ${s}.card_batches ADD CONSTRAINT card_batches_kind_check
        CHECK (kind IN ('PERCENT_OFF', 'AMOUNT_OFF', 'FREE_GAME', 'PRIZE', 'E_VOUCHER', 'BETTER_LUCK'))`,
    );
    await q.query(
      `ALTER TABLE ${s}.card_batches ADD CONSTRAINT card_batches_value_check
        CHECK (CASE kind WHEN 'PERCENT_OFF' THEN discount_value BETWEEN 1 AND 100
                         WHEN 'AMOUNT_OFF' THEN discount_value > 0
                         ELSE true END)`,
    );
    await q.query(
      `ALTER TABLE ${s}.card_batches ADD CONSTRAINT card_batches_prize_check
        CHECK (kind NOT IN ('PRIZE', 'E_VOUCHER') OR prize_id IS NOT NULL)`,
    );
    await q.query(`ALTER TABLE ${s}.card_batches DROP COLUMN product_id, DROP COLUMN cost_per_card`);

    await q.query(`
      CREATE TABLE ${s}.e_voucher_codes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        prize_id uuid NOT NULL REFERENCES ${s}.prizes (id) ON DELETE RESTRICT,
        code_encrypted text NOT NULL,
        code_hash varchar(64) NOT NULL,
        last4 varchar(8) NOT NULL,
        status varchar(16) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'ASSIGNED', 'VOID')),
        claim_id uuid UNIQUE REFERENCES ${s}.claims (id) ON DELETE RESTRICT,
        ${timestamps},
        UNIQUE (prize_id, code_hash),
        CHECK (status <> 'ASSIGNED' OR claim_id IS NOT NULL)
      )`);
    await q.query(`CREATE INDEX e_voucher_codes_available ON ${s}.e_voucher_codes (prize_id, created_at) WHERE status = 'AVAILABLE'`);

    await q.query(`
      CREATE TABLE ${s}.claim_items (
        claim_id uuid NOT NULL REFERENCES ${s}.claims (id) ON DELETE CASCADE,
        product_id uuid NOT NULL REFERENCES ${s}.products (id) ON DELETE RESTRICT,
        PRIMARY KEY (claim_id, product_id)
      )`);
    await q.query(
      `INSERT INTO ${s}.claim_items (claim_id, product_id)
       SELECT id, redeemed_product_id FROM ${s}.claims WHERE redeemed_product_id IS NOT NULL`,
    );

    await q.query(`
      ALTER TABLE ${s}.claims
        ADD COLUMN bill_amount integer CHECK (bill_amount >= 0),
        ADD COLUMN discount_amount numeric(10, 2) CHECK (discount_amount >= 0),
        ADD COLUMN remarks text,
        ADD COLUMN fulfilment_status varchar(16) NOT NULL DEFAULT 'NONE'
          CHECK (fulfilment_status IN ('NONE', 'REQUESTED', 'ARRANGED', 'HANDED_OVER')),
        ADD COLUMN e_voucher_code_id uuid UNIQUE REFERENCES ${s}.e_voucher_codes (id) ON DELETE RESTRICT`);
    await q.query(`ALTER TABLE ${s}.claims DROP CONSTRAINT claims_check`);
    await q.query(`ALTER TABLE ${s}.claims DROP COLUMN redeemed_product_id`);
    await q.query(`ALTER TABLE ${s}.claims ADD CONSTRAINT claims_redeemed_check CHECK (status <> 'REDEEMED' OR redeemed_at IS NOT NULL)`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);

    await q.query(`ALTER TABLE ${s}.claims DROP CONSTRAINT claims_redeemed_check`);
    await q.query(`ALTER TABLE ${s}.claims ADD COLUMN redeemed_product_id uuid REFERENCES ${s}.products (id) ON DELETE RESTRICT`);
    await q.query(
      `UPDATE ${s}.claims c SET redeemed_product_id = (SELECT product_id FROM ${s}.claim_items i WHERE i.claim_id = c.id LIMIT 1)`,
    );
    await q.query(`UPDATE ${s}.claims SET status = 'VOID' WHERE status = 'REDEEMED' AND redeemed_product_id IS NULL`);
    await q.query(
      `ALTER TABLE ${s}.claims ADD CONSTRAINT claims_check
        CHECK (status <> 'REDEEMED' OR (redeemed_at IS NOT NULL AND redeemed_product_id IS NOT NULL))`,
    );
    await q.query(
      `ALTER TABLE ${s}.claims DROP COLUMN e_voucher_code_id, DROP COLUMN fulfilment_status, DROP COLUMN remarks,
         DROP COLUMN discount_amount, DROP COLUMN bill_amount`,
    );
    await q.query(`DROP TABLE ${s}.claim_items`);
    await q.query(`DROP TABLE ${s}.e_voucher_codes`);

    await q.query(
      `ALTER TABLE ${s}.card_batches ADD COLUMN cost_per_card integer NOT NULL DEFAULT 0 CHECK (cost_per_card >= 0),
         ADD COLUMN product_id uuid REFERENCES ${s}.products (id) ON DELETE SET NULL`,
    );
    await q.query(
      `UPDATE ${s}.card_batches b SET product_id = (SELECT product_id FROM ${s}.card_batch_products p WHERE p.batch_id = b.id LIMIT 1)`,
    );
    await q.query(`ALTER TABLE ${s}.card_batches DROP CONSTRAINT card_batches_prize_check, DROP CONSTRAINT card_batches_value_check`);
    await q.query(`ALTER TABLE ${s}.card_batches DROP CONSTRAINT card_batches_kind_check`);
    await q.query(`UPDATE ${s}.card_batches SET kind = 'COUPON' WHERE kind IN ('PERCENT_OFF', 'AMOUNT_OFF')`);
    await q.query(`UPDATE ${s}.card_batches SET kind = 'FREE_PRODUCT' WHERE kind = 'FREE_GAME'`);
    await q.query(`UPDATE ${s}.card_batches SET kind = 'GIFT_VOUCHER' WHERE kind IN ('PRIZE', 'E_VOUCHER')`);
    await q.query(
      `ALTER TABLE ${s}.card_batches ADD CONSTRAINT card_batches_kind_check
        CHECK (kind IN ('COUPON', 'FREE_PRODUCT', 'GIFT_VOUCHER', 'BETTER_LUCK'))`,
    );
    await q.query(
      `ALTER TABLE ${s}.card_batches DROP COLUMN prize_id, DROP COLUMN max_discount_amount, DROP COLUMN min_order_amount,
         DROP COLUMN discount_value`,
    );
    await q.query(`DROP TABLE ${s}.card_batch_products`);
    await q.query(`DROP TABLE ${s}.prizes`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
