import type { MigrationInterface, QueryRunner } from 'typeorm';

/** OTP now comes before scratching: a scan session records the verified customer. */
export class SessionCustomer1765200000000 implements MigrationInterface {
  name = 'SessionCustomer1765200000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.scan_sessions ADD COLUMN customer_id uuid REFERENCES ${s}.customers (id) ON DELETE SET NULL`);
    await q.query(`ALTER TABLE ${s}.scan_sessions ADD COLUMN verified_at timestamptz`);
    await q.query(`CREATE INDEX scan_sessions_customer ON ${s}.scan_sessions (customer_id) WHERE customer_id IS NOT NULL`);
    // Sessions that already claimed a win were verified the old way (OTP after scratching).
    await q.query(`
      UPDATE ${s}.scan_sessions ss SET customer_id = c.customer_id, verified_at = c.claimed_at
        FROM ${s}.claims c WHERE c.session_id = ss.id`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.scan_sessions DROP COLUMN verified_at`);
    await q.query(`ALTER TABLE ${s}.scan_sessions DROP COLUMN customer_id`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
