import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CampaignPaused1764500000000 implements MigrationInterface {
  name = 'CampaignPaused1764500000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.campaigns DROP CONSTRAINT campaigns_status_check`);
    await q.query(
      `ALTER TABLE ${s}.campaigns ADD CONSTRAINT campaigns_status_check CHECK (status IN ('DRAFT', 'ACTIVE', 'PAUSED', 'ENDED'))`,
    );
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`UPDATE ${s}.campaigns SET status = 'ENDED' WHERE status = 'PAUSED'`);
    await q.query(`ALTER TABLE ${s}.campaigns DROP CONSTRAINT campaigns_status_check`);
    await q.query(`ALTER TABLE ${s}.campaigns ADD CONSTRAINT campaigns_status_check CHECK (status IN ('DRAFT', 'ACTIVE', 'ENDED'))`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
