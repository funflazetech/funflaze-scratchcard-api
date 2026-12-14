import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Splits each box-code batch into numbered print sets, each marked printed / sent to packing on its own. */
export class BoxCodeSets1765000000000 implements MigrationInterface {
  name = 'BoxCodeSets1765000000000';

  async up(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.box_code_batches ADD COLUMN batch_no integer, ADD COLUMN set_size integer`);
    await q.query(`
      UPDATE ${s}.box_code_batches b
         SET batch_no = n.no, set_size = b.quantity
        FROM (SELECT id, row_number() OVER (PARTITION BY product_id ORDER BY created_at, id)::int AS no FROM ${s}.box_code_batches) n
       WHERE n.id = b.id`);
    await q.query(`
      ALTER TABLE ${s}.box_code_batches
        ALTER COLUMN batch_no SET NOT NULL,
        ALTER COLUMN set_size SET NOT NULL,
        ADD CONSTRAINT box_code_batches_set_size CHECK (set_size > 0),
        ADD CONSTRAINT box_code_batches_no UNIQUE (product_id, batch_no)`);

    await q.query(`ALTER TABLE ${s}.box_codes ADD COLUMN seq integer`);
    await q.query(`
      UPDATE ${s}.box_codes c
         SET seq = n.seq
        FROM (SELECT id, row_number() OVER (PARTITION BY batch_id ORDER BY created_at, code)::int AS seq FROM ${s}.box_codes) n
       WHERE n.id = c.id`);
    await q.query(`ALTER TABLE ${s}.box_codes ADD CONSTRAINT box_codes_seq UNIQUE (batch_id, seq)`);

    await q.query(`
      CREATE TABLE ${s}.box_code_sets (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        batch_id uuid NOT NULL REFERENCES ${s}.box_code_batches (id) ON DELETE CASCADE,
        set_no integer NOT NULL CHECK (set_no > 0),
        from_seq integer NOT NULL,
        to_seq integer NOT NULL,
        printed_at timestamptz,
        packed_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (batch_id, set_no),
        CHECK (from_seq >= 1 AND to_seq >= from_seq),
        CHECK (packed_at IS NULL OR printed_at IS NOT NULL)
      )`);
    // Existing batches become one set each and keep their printed / packed dates.
    await q.query(`
      INSERT INTO ${s}.box_code_sets (batch_id, set_no, from_seq, to_seq, printed_at, packed_at)
      SELECT id, 1, 1, quantity, COALESCE(printed_at, packed_at), packed_at FROM ${s}.box_code_batches`);
    await q.query(`ALTER TABLE ${s}.box_code_batches DROP COLUMN printed_at, DROP COLUMN packed_at`);
  }

  async down(q: QueryRunner): Promise<void> {
    const s = schemaOf(q);
    await q.query(`ALTER TABLE ${s}.box_code_batches ADD COLUMN printed_at timestamptz, ADD COLUMN packed_at timestamptz`);
    await q.query(`
      UPDATE ${s}.box_code_batches b
         SET printed_at = x.printed_at, packed_at = x.packed_at
        FROM (SELECT batch_id,
                     CASE WHEN bool_and(printed_at IS NOT NULL) THEN max(printed_at) END AS printed_at,
                     CASE WHEN bool_and(packed_at IS NOT NULL) THEN max(packed_at) END AS packed_at
                FROM ${s}.box_code_sets GROUP BY batch_id) x
       WHERE x.batch_id = b.id`);
    await q.query(`DROP TABLE ${s}.box_code_sets`);
    await q.query(`ALTER TABLE ${s}.box_codes DROP CONSTRAINT box_codes_seq, DROP COLUMN seq`);
    await q.query(`ALTER TABLE ${s}.box_code_batches DROP CONSTRAINT box_code_batches_no, DROP CONSTRAINT box_code_batches_set_size, DROP COLUMN set_size, DROP COLUMN batch_no`);
  }
}

function schemaOf(q: QueryRunner) {
  const schema = (q.connection.options as { schema?: string }).schema ?? 'scratch';
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Unsafe schema name: ${schema}`);
  return schema;
}
