import type { MigrationInterface, QueryRunner } from 'typeorm';

/** A message from the FunFlaze team that the winner sees in "My rewards" (admin_note stays internal). */
export class CustomerMessage1765300000000 implements MigrationInterface {
  name = 'CustomerMessage1765300000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.claims ADD COLUMN customer_message text`);
    await q.query(`ALTER TABLE ${s}.claims ADD COLUMN customer_message_at timestamptz`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.claims DROP COLUMN customer_message_at`);
    await q.query(`ALTER TABLE ${s}.claims DROP COLUMN customer_message`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
