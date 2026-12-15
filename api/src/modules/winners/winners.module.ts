import { Perm } from '../admin-auth/admin-auth.guard';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { DataSource } from 'typeorm';
import { PageQuery, blankToNull, camelRows, tbl } from '../../common/http';
import { CardBatch, Claim, ScanEvent } from '../../database/entities';

export const WINNER_STATES = ['AWAITING', 'RECEIVED', 'ARRANGED', 'DELIVERED', 'EXPIRED'] as const;
type WinnerState = (typeof WINNER_STATES)[number];

export class WinnerQuery extends PageQuery {
  @IsOptional()
  @IsIn(WINNER_STATES)
  state?: WinnerState;

  @IsOptional()
  @IsIn(['PRIZE', 'E_VOUCHER', 'FREE_GAME'])
  kind?: 'PRIZE' | 'E_VOUCHER' | 'FREE_GAME';

  @IsOptional()
  @IsString()
  @Length(1, 60)
  q?: string;
}

export class UpdateWinnerDto {
  @IsOptional()
  @IsIn(['REQUESTED', 'ARRANGED', 'HANDED_OVER'])
  fulfilmentStatus?: 'REQUESTED' | 'ARRANGED' | 'HANDED_OVER';

  @IsOptional()
  @Transform(blankToNull)
  @IsString()
  @Length(1, 2000)
  adminNote?: string | null;

  /** Shown to the winner in "My rewards". */
  @IsOptional()
  @Transform(blankToNull)
  @IsString()
  @Length(1, 500)
  customerMessage?: string | null;
}

/** Derived from claim + details: where is this winner in the hand-over process? */
const STATE_SQL = `CASE
  WHEN c.status = 'EXPIRED' OR (c.status = 'CLAIMED' AND c.expires_at <= now() AND c.fulfilment_status = 'NONE') THEN 'EXPIRED'
  WHEN c.fulfilment_status = 'HANDED_OVER' THEN 'DELIVERED'
  WHEN c.fulfilment_status = 'ARRANGED' THEN 'ARRANGED'
  WHEN w.claim_id IS NOT NULL THEN 'RECEIVED'
  ELSE 'AWAITING' END`;

@Injectable()
export class WinnersService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async list(query: WinnerQuery, claimId?: string) {
    const params: unknown[] = [];
    const where = [`b.kind IN ('PRIZE', 'E_VOUCHER', 'FREE_GAME')`, `c.status <> 'VOID'`];
    if (claimId) {
      params.push(claimId);
      where.push(`c.id = $${params.length}`);
    }
    if (query.kind) {
      params.push(query.kind);
      where.push(`b.kind = $${params.length}`);
    }
    if (query.q) {
      params.push(`%${query.q.trim()}%`);
      const p = `$${params.length}`;
      where.push(`(cu.phone ILIKE ${p} OR w.full_name ILIKE ${p} OR w.email ILIKE ${p} OR c.code ILIKE ${p} OR r.shop_name ILIKE ${p} OR bx.code ILIKE ${p})`);
    }
    const countWhere = [...where];
    const countParams = [...params];
    if (query.state) {
      params.push(query.state);
      where.push(`(${STATE_SQL}) = $${params.length}`);
    }
    const from = (w: string[]) => `FROM ${tbl('claims')} c
      JOIN ${tbl('card_batches')} b ON b.id = c.batch_id
      LEFT JOIN ${tbl('prizes')} pz ON pz.id = b.prize_id
      JOIN ${tbl('customers')} cu ON cu.id = c.customer_id
      JOIN ${tbl('retailers')} r ON r.id = c.retailer_id
      LEFT JOIN ${tbl('winner_details')} w ON w.claim_id = c.id
      LEFT JOIN ${tbl('box_codes')} bx ON bx.claim_id = c.id
      LEFT JOIN ${tbl('products')} bp ON bp.id = bx.product_id
      LEFT JOIN ${tbl('products')} gp ON gp.id = w.game_product_id
      WHERE ${w.join(' AND ')}`;

    const [rows, [{ total }], counts] = await Promise.all([
      this.ds.query(
        `SELECT c.id, c.code, b.kind, b.reward_text, pz.name AS prize_name, pz.brand, pz.face_value,
                cu.phone, c.retailer_id, r.shop_name, r.city AS shop_city,
                c.claimed_at, c.expires_at, c.fulfilment_status, c.remarks, c.admin_note, c.customer_message, c.customer_message_at, ${STATE_SQL} AS state,
                w.full_name, w.email, w.alt_phone, w.address_line, w.city, w.state AS address_state, w.pincode, w.submitted_at,
                bx.code AS box_code, bp.name AS box_product, gp.name AS game_name
           ${from(where)}
          ORDER BY c.claimed_at DESC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, query.limit, (query.page - 1) * query.limit],
      ),
      this.ds.query(`SELECT COUNT(*)::int AS total ${from(where)}`, params),
      this.ds.query(`SELECT ${STATE_SQL} AS state, COUNT(*)::int AS n ${from(countWhere)} GROUP BY 1`, countParams),
    ]);

    return {
      items: camelRows(rows),
      total,
      page: query.page,
      limit: query.limit,
      counts: Object.fromEntries((counts as { state: string; n: number }[]).map((c) => [c.state, c.n])),
    };
  }

  async update(claimId: string, dto: UpdateWinnerDto) {
    await this.ds.transaction(async (m) => {
      const claim = await m.findOne(Claim, { where: { id: claimId }, lock: { mode: 'pessimistic_write' } });
      if (!claim) throw new NotFoundException('Winner not found');
      const batch = await m.findOneByOrFail(CardBatch, { id: claim.batchId });
      if (!['PRIZE', 'E_VOUCHER', 'FREE_GAME'].includes(batch.kind)) throw new BadRequestException('This claim is not a prize, voucher or free game');

      const patch: Partial<Claim> = {};
      if (dto.adminNote !== undefined) patch.adminNote = dto.adminNote;
      if (dto.customerMessage !== undefined) {
        patch.customerMessage = dto.customerMessage;
        patch.customerMessageAt = dto.customerMessage ? new Date() : null;
      }
      if (dto.fulfilmentStatus) {
        if (claim.status === 'EXPIRED' || claim.status === 'VOID') throw new ConflictException('This prize claim has expired');
        if (claim.fulfilmentStatus === 'NONE') throw new ConflictException('The winner has not filled the claim form yet');
        patch.fulfilmentStatus = dto.fulfilmentStatus;
        if (dto.fulfilmentStatus === 'HANDED_OVER' && claim.status !== 'REDEEMED') {
          patch.status = 'REDEEMED';
          patch.redeemedAt = new Date();
          await m.save(m.create(ScanEvent, { sessionId: claim.sessionId, retailerId: claim.retailerId, type: 'REDEEMED', payload: { claimId: claim.id, delivered: batch.kind === 'E_VOUCHER' ? 'emailed' : 'shipped' } }));
        }
      }
      await m.update(Claim, { id: claimId }, patch);
    });
    const { items } = await this.list(Object.assign(new WinnerQuery(), { page: 1, limit: 1 }), claimId);
    return items[0];
  }
}

@ApiTags('admin · winners')
@Perm('winners')
@Controller('admin/winners')
export class WinnersController {
  constructor(private readonly service: WinnersService) {}

  @Get()
  list(@Query() query: WinnerQuery) {
    return this.service.list(query);
  }

  @Patch(':claimId')
  update(@Param('claimId', ParseUUIDPipe) claimId: string, @Body() dto: UpdateWinnerDto) {
    return this.service.update(claimId, dto);
  }
}

@Module({
  controllers: [WinnersController],
  providers: [WinnersService],
})
export class WinnersModule {}
