import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Admin users with password login, and roles that hold a list of permissions. */
export class AdminUsers1765100000000 implements MigrationInterface {
  name = 'AdminUsers1765100000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`
      CREATE TABLE ${s}.admin_roles (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(60) NOT NULL,
        description varchar(200) NOT NULL DEFAULT '',
        permissions text[] NOT NULL DEFAULT '{}',
        is_system boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE UNIQUE INDEX admin_roles_name ON ${s}.admin_roles (lower(name))`);
    await q.query(`
      CREATE TABLE ${s}.admin_users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(80) NOT NULL,
        email varchar(160) NOT NULL,
        password_hash varchar(200) NOT NULL,
        role_id uuid NOT NULL REFERENCES ${s}.admin_roles (id) ON DELETE RESTRICT,
        active boolean NOT NULL DEFAULT true,
        must_change_password boolean NOT NULL DEFAULT true,
        token_version integer NOT NULL DEFAULT 0,
        failed_logins integer NOT NULL DEFAULT 0,
        locked_until timestamptz,
        last_login_at timestamptz,
        created_by uuid REFERENCES ${s}.admin_users (id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (email = lower(email))
      )`);
    await q.query(`CREATE UNIQUE INDEX admin_users_email ON ${s}.admin_users (email)`);
    await q.query(`
      INSERT INTO ${s}.admin_roles (name, description, permissions, is_system)
      VALUES ('Super Admin', 'Full access, including users and roles. Cannot be edited.', '{*}', true)`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`DROP TABLE ${s}.admin_users`);
    await q.query(`DROP TABLE ${s}.admin_roles`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
