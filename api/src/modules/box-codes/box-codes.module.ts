import { Perm } from '../admin-auth/admin-auth.guard';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  ConflictException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, Min } from 'class-validator';
import { DataSource } from 'typeorm';
import { PageQuery, camelRows, tbl } from '../../common/http';
import { newBoxCode, normalizeBoxCode } from '../../common/tokens';
import { BOX_CODE_STATUSES, BoxCode, BoxCodeBatch, BoxCodeSet, Product, type BoxCodeStatus } from '../../database/entities';

const MAX_PER_BATCH = 20_000;
const CHUNK = 1_000;
const MIN_SET = 100;
const MAX_SET = 2_000;
const DEFAULT_SET = 2_000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class GenerateBoxCodesDto {
  @IsUUID()
  productId: string;

  @IsInt()
  @Min(1)
  @Max(MAX_PER_BATCH)
  quantity: number;

  @IsOptional()
  @IsInt()
  @Min(MIN_SET)
  @Max(MAX_SET)
  setSize?: number;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  note?: string;
}

export class UpdateBoxBatchDto {
  @IsString()
  @Length(0, 200)
  note: string;
}

export class UpdateBoxSetDto {
  @IsOptional()
  @IsBoolean()
  printed?: boolean;

  @IsOptional()
  @IsBoolean()
  packed?: boolean;
}

export class UpdateBoxCodeDto {
  @IsIn(['VOID', 'AVAILABLE'])
  status: 'VOID' | 'AVAILABLE';
}

export class BoxCodeQuery extends PageQuery {
  @IsOptional()
  @IsUUID()
  batchId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  setNo?: number;

  @IsOptional()
  @IsUUID()
  productId?: string;

  @IsOptional()
  @IsIn(BOX_CODE_STATUSES)
  status?: BoxCodeStatus;

  @IsOptional()
  @IsString()
  @Length(1, 40)
  q?: string;
}

export class SalesQuery {
  @IsOptional()
  @Matches(DATE)
  from?: string;

  @IsOptional()
  @Matches(DATE)
  to?: string;

  @IsOptional()
  @IsIn(['product', 'retailer', 'city'])
  groupBy: 'product' | 'retailer' | 'city' = 'product';

  @IsOptional()
  @IsUUID()
  retailerId?: string;
}

export const PRINT_STATUSES = ['NOT_PRINTED', 'PARTLY_PRINTED', 'PRINTED', 'PACKED'] as const;
export type PrintStatus = (typeof PRINT_STATUSES)[number];

export class BatchListQuery {
  @IsOptional()
  @IsUUID()
  productId?: string;

  @IsOptional()
  @IsIn(PRINT_STATUSES)
  status?: PrintStatus;

  @IsOptional()
  @Matches(DATE)
  from?: string;

  @IsOptional()
  @Matches(DATE)
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;
}

export class SetQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  set?: number;
}

type BatchRow = { id: string; batchNo: number; quantity: number; setSize: number; productName: string; codePrefix: string };
type SetRow = { setNo: number; fromSeq: number; toSeq: number; printedAt: Date | null; packedAt: Date | null; used: number; voided: number };

/** Batch row with print-set progress; print_status is derived from its sets. */
const BATCH_SELECT = `
  SELECT b.id, b.batch_no, b.quantity, b.set_size, b.note, b.created_at,
         p.id AS product_id, p.name AS product_name, p.code_prefix,
         st.sets, st.printed, st.packed, st.last_printed_at, st.last_packed_at,
         cc.used, cc.voided,
         CASE WHEN st.packed = st.sets THEN 'PACKED'
              WHEN st.printed = st.sets THEN 'PRINTED'
              WHEN st.printed > 0 THEN 'PARTLY_PRINTED'
              ELSE 'NOT_PRINTED' END AS print_status
    FROM ${tbl('box_code_batches')} b
    JOIN ${tbl('products')} p ON p.id = b.product_id
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS sets, COUNT(printed_at)::int AS printed, COUNT(packed_at)::int AS packed,
             MAX(printed_at) AS last_printed_at, MAX(packed_at) AS last_packed_at
        FROM ${tbl('box_code_sets')} WHERE batch_id = b.id) st
    CROSS JOIN LATERAL (
      SELECT COUNT(*) FILTER (WHERE status = 'USED')::int AS used, COUNT(*) FILTER (WHERE status = 'VOID')::int AS voided
        FROM ${tbl('box_codes')} WHERE batch_id = b.id AND status <> 'AVAILABLE') cc`;

@Injectable()
export class BoxCodesService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async generate(dto: GenerateBoxCodesDto) {
    const product = await this.ds.getRepository(Product).findOneBy({ id: dto.productId });
    if (!product) throw new NotFoundException('Item not found');
    if (!product.codePrefix) throw new ConflictException(`Set a code prefix for ${product.name} on the Items page first`);
    const prefix = product.codePrefix;
    const setSize = Math.min(dto.setSize ?? DEFAULT_SET, dto.quantity);

    const id = await this.ds.transaction(async (m) => {
      // Lock the item so two runs at once can't take the same batch number.
      await m.query(`SELECT 1 FROM ${tbl('products')} WHERE id = $1 FOR UPDATE`, [product.id]);
      const [{ next }] = await m.query(
        `SELECT COALESCE(MAX(batch_no), 0) + 1 AS next FROM ${tbl('box_code_batches')} WHERE product_id = $1`,
        [product.id],
      );
      const batch = await m.save(
        m.create(BoxCodeBatch, { productId: product.id, batchNo: next, quantity: dto.quantity, setSize, note: dto.note?.trim() ?? '' }),
      );
      let made = 0;
      for (let round = 0; made < dto.quantity; round += 1) {
        if (round > dto.quantity / CHUNK + 20) throw new ConflictException('Could not create enough unique codes. Try again.');
        const want = Math.min(CHUNK, dto.quantity - made);
        const codes = [...new Set(Array.from({ length: want }, () => newBoxCode(prefix)))];
        const inserted: unknown[] = await m.query(
          `INSERT INTO ${tbl('box_codes')} (product_id, batch_id, code)
           SELECT $1, $2, unnest($3::text[]) ON CONFLICT (code) DO NOTHING RETURNING 1`,
          [product.id, batch.id, codes],
        );
        // Number the new codes after the ones already made, so labels print in a fixed order.
        await m.query(
          `UPDATE ${tbl('box_codes')} c SET seq = $2 + n.rn
             FROM (SELECT id, row_number() OVER (ORDER BY code)::int AS rn
                     FROM ${tbl('box_codes')} WHERE batch_id = $1 AND seq IS NULL) n
            WHERE c.id = n.id`,
          [batch.id, made],
        );
        made += inserted.length;
      }
      await m.query(
        `INSERT INTO ${tbl('box_code_sets')} (batch_id, set_no, from_seq, to_seq)
         SELECT $1, g, (g - 1) * $2 + 1, LEAST(g * $2, $3)
           FROM generate_series(1, CEIL($3::numeric / $2)::int) g`,
        [batch.id, setSize, dto.quantity],
      );
      return batch.id;
    });
    return this.batch(id);
  }

  async batches(query: BatchListQuery) {
    const params: unknown[] = [];
    const where: string[] = [];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace('?', `$${params.length}`));
    };
    if (query.productId) add('product_id = ?', query.productId);
    if (query.status) add('print_status = ?', query.status);
    if (query.from) add(`(created_at AT TIME ZONE 'Asia/Kolkata')::date >= ?::date`, query.from);
    if (query.to) add(`(created_at AT TIME ZONE 'Asia/Kolkata')::date <= ?::date`, query.to);
    const rows = await this.ds.query(
      `SELECT * FROM (${BATCH_SELECT}) x
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY created_at DESC
        LIMIT ${query.limit ?? 200}`,
      params,
    );
    return camelRows(rows);
  }

  /** One batch with its print sets. */
  async batch(id: string) {
    const [row] = await this.ds.query(`SELECT * FROM (${BATCH_SELECT}) x WHERE id = $1`, [id]);
    if (!row) throw new NotFoundException('Code batch not found');
    const sets = await this.ds.query(
      `SELECT s.set_no, s.from_seq, s.to_seq, s.printed_at, s.packed_at,
              COUNT(c.id) FILTER (WHERE c.status = 'USED')::int AS used,
              COUNT(c.id) FILTER (WHERE c.status = 'VOID')::int AS voided
         FROM ${tbl('box_code_sets')} s
         LEFT JOIN ${tbl('box_codes')} c
           ON c.batch_id = s.batch_id AND c.seq BETWEEN s.from_seq AND s.to_seq AND c.status <> 'AVAILABLE'
        WHERE s.batch_id = $1
        GROUP BY s.id
        ORDER BY s.set_no`,
      [id],
    );
    return { ...camelRows<BatchRow>([row])[0], sets: camelRows<SetRow>(sets) };
  }

  async updateBatch(id: string, dto: UpdateBoxBatchDto) {
    const repo = this.ds.getRepository(BoxCodeBatch);
    const batch = await repo.findOneBy({ id });
    if (!batch) throw new NotFoundException('Code batch not found');
    batch.note = dto.note.trim();
    await repo.save(batch);
    return this.batch(id);
  }

  /** Mark one print set printed / sent to packing (or undo). Sending to packing implies printed. */
  async updateSet(id: string, setNo: number, dto: UpdateBoxSetDto) {
    const repo = this.ds.getRepository(BoxCodeSet);
    const set = await repo.findOneBy({ batchId: id, setNo });
    if (!set) throw new NotFoundException('Print set not found');
    const now = new Date();
    if (dto.printed !== undefined) {
      set.printedAt = dto.printed ? (set.printedAt ?? now) : null;
      if (!dto.printed) set.packedAt = null;
    }
    if (dto.packed !== undefined) {
      set.packedAt = dto.packed ? (set.packedAt ?? now) : null;
      if (dto.packed) set.printedAt ??= now;
    }
    await repo.save(set);
    return this.batch(id);
  }

  /** Codes of a batch in print order, for labels and CSV. With `set`, only that print set. */
  async batchCodes(id: string, setNo?: number) {
    const batch = await this.batch(id);
    let range = { from: 1, to: batch.quantity };
    if (setNo !== undefined) {
      const set = batch.sets.find((s) => s.setNo === setNo);
      if (!set) throw new NotFoundException('Print set not found');
      range = { from: set.fromSeq, to: set.toSeq };
    }
    const codes: { seq: number; code: string; status: BoxCodeStatus }[] = await this.ds.query(
      `SELECT seq, code, status FROM ${tbl('box_codes')} WHERE batch_id = $1 AND seq BETWEEN $2 AND $3 ORDER BY seq`,
      [id, range.from, range.to],
    );
    return { batch, setNo: setNo ?? null, codes };
  }

  async csv(id: string, setNo?: number) {
    const { batch, codes } = await this.batchCodes(id, setNo);
    const name = batch.productName.replace(/"/g, '""');
    const size = batch.setSize;
    return (
      ['no,code,product,batch,set,status', ...codes.map((c) => `${c.seq},${c.code},"${name}",${batch.batchNo},${Math.floor((c.seq - 1) / size) + 1},${c.status}`)].join('\n') +
      '\n'
    );
  }

  async list(query: BoxCodeQuery) {
    const params: unknown[] = [];
    const where: string[] = [];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace('?', `$${params.length}`));
    };
    if (query.batchId) add('c.batch_id = ?', query.batchId);
    if (query.setNo) add('(c.seq - 1) / b.set_size + 1 = ?', query.setNo);
    if (query.productId) add('c.product_id = ?', query.productId);
    if (query.status) add('c.status = ?', query.status);
    if (query.q) {
      const exact = normalizeBoxCode(query.q);
      if (exact) add('c.code = ?', exact);
      else add('c.code ILIKE ?', `%${query.q.trim().toUpperCase()}%`);
    }
    const from = `FROM ${tbl('box_codes')} c
      JOIN ${tbl('products')} p ON p.id = c.product_id
      JOIN ${tbl('box_code_batches')} b ON b.id = c.batch_id
      LEFT JOIN ${tbl('retailers')} r ON r.id = c.retailer_id
      LEFT JOIN ${tbl('claims')} cl ON cl.id = c.claim_id
      LEFT JOIN ${tbl('customers')} cu ON cu.id = cl.customer_id
      LEFT JOIN ${tbl('winner_details')} w ON w.claim_id = cl.id
      LEFT JOIN ${tbl('card_batches')} cb ON cb.id = cl.batch_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`;
    const [rows, [{ total }]] = await Promise.all([
      this.ds.query(
        `SELECT c.id, c.code, c.seq, c.status, c.used_at, c.batch_id, b.batch_no, (c.seq - 1) / b.set_size + 1 AS set_no,
                b.note AS batch_note, b.created_at AS batch_created_at,
                p.name AS product_name, r.id AS retailer_id, r.shop_name, r.city AS shop_city,
                cl.id AS claim_id, cl.code AS claim_code, cu.phone, w.full_name, cb.reward_text
           ${from}
          ORDER BY c.used_at DESC NULLS LAST, b.created_at DESC, c.seq
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, query.limit, (query.page - 1) * query.limit],
      ),
      this.ds.query(`SELECT COUNT(*)::int AS total ${from}`, params),
    ]);
    return { items: camelRows(rows), total, page: query.page, limit: query.limit };
  }

  async updateCode(id: string, dto: UpdateBoxCodeDto) {
    const repo = this.ds.getRepository(BoxCode);
    const code = await repo.findOneBy({ id });
    if (!code) throw new NotFoundException('Box code not found');
    if (code.status === 'USED') throw new ConflictException('This code was already used by a winner');
    code.status = dto.status;
    await repo.save(code);
    return { id: code.id, code: code.code, status: code.status };
  }

  /** Boxes sold = box codes used by winners, by product / shop / city. Dates are IST calendar days. */
  async sales(query: SalesQuery) {
    const to = query.to ?? istDay(0);
    const from = query.from ?? istDay(-29);
    if (from > to) throw new BadRequestException('"From" must be before "To"');
    const params: unknown[] = [from, to];
    let extra = '';
    if (query.retailerId) {
      params.push(query.retailerId);
      extra = `AND c.retailer_id = $${params.length}`;
    }
    const group = {
      product: { key: 'p.id', label: 'p.name', sub: 'p.code_prefix' },
      retailer: { key: 'r.id', label: 'r.shop_name', sub: 'r.city' },
      city: { key: 'r.city', label: 'r.city', sub: 'NULL' },
    }[query.groupBy];
    const rows = await this.ds.query(
      `SELECT ${group.key}::text AS id, ${group.label} AS label, ${group.sub} AS sub, COUNT(*)::int AS boxes
         FROM ${tbl('box_codes')} c
         JOIN ${tbl('products')} p ON p.id = c.product_id
         JOIN ${tbl('retailers')} r ON r.id = c.retailer_id
        WHERE c.status = 'USED'
          AND (c.used_at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN $1::date AND $2::date ${extra}
        GROUP BY 1, 2, 3
        ORDER BY boxes DESC, label`,
      params,
    );
    const items = camelRows<{ id: string; label: string; sub: string | null; boxes: number }>(rows);
    return { from, to, groupBy: query.groupBy, total: items.reduce((s, r) => s + r.boxes, 0), items };
  }
}

function istDay(offsetDays: number) {
  return new Date(Date.now() + offsetDays * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

@ApiTags('admin · box codes')
@Perm('boxcodes')
@Controller('admin/box-codes')
export class BoxCodesController {
  constructor(private readonly service: BoxCodesService) {}

  @Post('generate')
  generate(@Body() dto: GenerateBoxCodesDto) {
    return this.service.generate(dto);
  }

  @Get('batches')
  batches(@Query() query: BatchListQuery) {
    return this.service.batches(query);
  }

  @Get('batches/:id')
  batch(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.batch(id);
  }

  @Get('batches/:id/codes')
  batchCodes(@Param('id', ParseUUIDPipe) id: string, @Query() query: SetQuery) {
    return this.service.batchCodes(id, query.set);
  }

  @Get('batches/:id/export')
  @Header('content-type', 'text/csv; charset=utf-8')
  @Header('content-disposition', 'attachment; filename="box-codes.csv"')
  csv(@Param('id', ParseUUIDPipe) id: string, @Query() query: SetQuery) {
    return this.service.csv(id, query.set);
  }

  @Patch('batches/:id')
  updateBatch(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateBoxBatchDto) {
    return this.service.updateBatch(id, dto);
  }

  @Patch('batches/:id/sets/:setNo')
  updateSet(@Param('id', ParseUUIDPipe) id: string, @Param('setNo', ParseIntPipe) setNo: number, @Body() dto: UpdateBoxSetDto) {
    return this.service.updateSet(id, setNo, dto);
  }

  @Get('sales')
  sales(@Query() query: SalesQuery) {
    return this.service.sales(query);
  }

  @Get()
  list(@Query() query: BoxCodeQuery) {
    return this.service.list(query);
  }

  @Patch(':id')
  updateCode(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateBoxCodeDto) {
    return this.service.updateCode(id, dto);
  }
}

@Module({
  controllers: [BoxCodesController],
  providers: [BoxCodesService],
  exports: [BoxCodesService],
})
export class BoxCodesModule {}
