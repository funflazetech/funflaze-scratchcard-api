import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CardSets1764800000000 implements MigrationInterface {
  name = 'CardSets1764800000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`
      CREATE TABLE ${s}.card_sets (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_id uuid NOT NULL REFERENCES ${s}.campaigns (id) ON DELETE RESTRICT,
        name varchar(120) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`ALTER TABLE ${s}.card_batches ADD COLUMN set_id uuid REFERENCES ${s}.card_sets (id) ON DELETE SET NULL, ADD COLUMN set_position smallint`);
    await q.query(`CREATE INDEX card_batches_set ON ${s}.card_batches (set_id) WHERE set_id IS NOT NULL`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.card_batches DROP COLUMN set_id, DROP COLUMN set_position`);
    await q.query(`DROP TABLE ${s}.card_sets`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
