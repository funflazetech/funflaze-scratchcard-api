import type { MigrationInterface, QueryRunner } from 'typeorm';

export class BoxCodes1764900000000 implements MigrationInterface {
  name = 'BoxCodes1764900000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.products ADD COLUMN code_prefix varchar(4) UNIQUE CHECK (code_prefix ~ '^[A-Z]{2,4}$')`);
    await q.query(`
      CREATE TABLE ${s}.box_code_batches (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id uuid NOT NULL REFERENCES ${s}.products (id) ON DELETE RESTRICT,
        quantity integer NOT NULL CHECK (quantity > 0),
        note varchar(200) NOT NULL DEFAULT '',
        printed_at timestamptz,
        packed_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`
      CREATE TABLE ${s}.box_codes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id uuid NOT NULL REFERENCES ${s}.products (id) ON DELETE RESTRICT,
        batch_id uuid NOT NULL REFERENCES ${s}.box_code_batches (id) ON DELETE RESTRICT,
        code varchar(12) NOT NULL UNIQUE,
        status varchar(16) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'USED', 'VOID')),
        claim_id uuid UNIQUE REFERENCES ${s}.claims (id) ON DELETE RESTRICT,
        retailer_id uuid REFERENCES ${s}.retailers (id) ON DELETE RESTRICT,
        used_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK ((status = 'USED') = (claim_id IS NOT NULL))
      )`);
    await q.query(`CREATE INDEX box_codes_batch ON ${s}.box_codes (batch_id, status)`);
    await q.query(`CREATE INDEX box_codes_product ON ${s}.box_codes (product_id, status)`);
    await q.query(`CREATE INDEX box_codes_sales ON ${s}.box_codes (used_at, retailer_id) WHERE status = 'USED'`);
    await q.query(`ALTER TABLE ${s}.claims ADD COLUMN code_attempts integer NOT NULL DEFAULT 0`);
    await q.query(`
      ALTER TABLE ${s}.winner_details
        ADD COLUMN alt_phone varchar(16),
        ADD COLUMN game_product_id uuid REFERENCES ${s}.products (id) ON DELETE RESTRICT`);
    // Bill discounts are retired: nothing is redeemed at the shop any more.
    await q.query(`UPDATE ${s}.card_batches SET status = 'PAUSED', updated_at = now() WHERE kind IN ('PERCENT_OFF', 'AMOUNT_OFF') AND status IN ('ACTIVE', 'SCHEDULED')`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.winner_details DROP COLUMN game_product_id, DROP COLUMN alt_phone`);
    await q.query(`ALTER TABLE ${s}.claims DROP COLUMN code_attempts`);
    await q.query(`DROP TABLE ${s}.box_codes`);
    await q.query(`DROP TABLE ${s}.box_code_batches`);
    await q.query(`ALTER TABLE ${s}.products DROP COLUMN code_prefix`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
