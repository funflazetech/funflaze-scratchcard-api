import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AuthOtps1764400000000 implements MigrationInterface {
  name = 'AuthOtps1764400000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`
      CREATE TABLE ${s}.auth_otps (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        purpose varchar(24) NOT NULL CHECK (purpose IN ('RETAILER_LOGIN')),
        phone varchar(16) NOT NULL,
        code_hash varchar(64) NOT NULL,
        expires_at timestamptz NOT NULL,
        attempts smallint NOT NULL DEFAULT 0,
        consumed_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX auth_otps_lookup ON ${s}.auth_otps (purpose, phone, created_at DESC)`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS ${schemaOf(q)}.auth_otps`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
