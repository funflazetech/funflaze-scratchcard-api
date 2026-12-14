import type { MigrationInterface, QueryRunner } from 'typeorm';

export class WinnerDetails1764700000000 implements MigrationInterface {
  name = 'WinnerDetails1764700000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`
      CREATE TABLE ${s}.winner_details (
        claim_id uuid PRIMARY KEY REFERENCES ${s}.claims (id) ON DELETE CASCADE,
        full_name varchar(120) NOT NULL,
        email varchar(254) NOT NULL,
        address_line varchar(300),
        city varchar(80),
        state varchar(80),
        pincode char(6) CHECK (pincode ~ '^[1-9][0-9]{5}$'),
        submitted_at timestamptz NOT NULL DEFAULT now(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`ALTER TABLE ${s}.claims ADD COLUMN admin_note text`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.claims DROP COLUMN admin_note`);
    await q.query(`DROP TABLE ${s}.winner_details`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
