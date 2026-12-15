import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Most scratch cards one mobile number may get per day (IST), across all shops: wins and Better luck.
 * Drops the one-reward-per-shop-per-day index: a customer who claimed with a box code may buy another
 * box and win again the same day. The draw gate enforces the limits, under a lock on the customer row.
 */
export class CardsPerDay1765400000000 implements MigrationInterface {
  name = 'CardsPerDay1765400000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(
      `ALTER TABLE ${s}.campaigns ADD COLUMN cards_per_day integer NOT NULL DEFAULT 5
         CONSTRAINT campaigns_cards_per_day_check CHECK (cards_per_day BETWEEN 1 AND 50)`,
    );
    await q.query(`DROP INDEX IF EXISTS ${s}.claims_one_per_day`);
    await q.query(`CREATE INDEX IF NOT EXISTS claims_customer_day ON ${s}.claims (customer_id, claim_day)`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`DROP INDEX IF EXISTS ${s}.claims_customer_day`);
    // Fails if a number already has two rewards at one shop on one day; void the extra claims first.
    await q.query(
      `CREATE UNIQUE INDEX claims_one_per_day ON ${s}.claims (customer_id, retailer_id, campaign_id, claim_day) WHERE status <> 'VOID'`,
    );
    await q.query(`ALTER TABLE ${s}.campaigns DROP COLUMN cards_per_day`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
