import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, IsNull } from 'typeorm';
import type { RetailerStatus } from '../../common/enums';
import { camelRows, qrUrl, tbl } from '../../common/http';
import { CardBatch, QrAssignment, Retailer, RetailerDocument } from '../../database/entities';
import { StockService } from '../batches/stock.service';
import type { CreateRetailerDto, RetailerQuery, UpdateRetailerDto } from './retailers.dto';

type RetailerListItem = {
  id: string;
  shopName: string;
  ownerName: string;
  phone: string;
  city: string;
  type: string;
  status: RetailerStatus;
  createdAt: string;
  qrToken: string | null;
  scans: number;
  claims: number;
};

@Injectable()
export class RetailersService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly stock: StockService,
  ) {}

  private get repo() {
    return this.ds.getRepository(Retailer);
  }

  async list(query: RetailerQuery) {
    const params: unknown[] = [];
    const where: string[] = [];
    const filter: string[] = [];
    if (query.city) {
      params.push(query.city);
      filter.push(`r.city = $${params.length}`);
    }
    if (query.q) {
      params.push(`%${query.q.trim()}%`);
      const p = `$${params.length}`;
      filter.push(`(r.shop_name ILIKE ${p} OR r.owner_name ILIKE ${p} OR r.city ILIKE ${p} OR r.phone ILIKE ${p})`);
    }
    where.push(...filter);
    const countParams = [...params];
    if (query.status) {
      params.push(query.status);
      where.push(`r.status = $${params.length}`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows, [{ total }], counts] = await Promise.all([
      this.ds.query(
        `SELECT r.id, r.shop_name, r.owner_name, r.phone, r.city, r.type, r.status, r.created_at,
                q.public_token AS qr_token,
                (SELECT COUNT(*)::int FROM ${tbl('scan_sessions')} s WHERE s.retailer_id = r.id) AS scans,
                (SELECT COUNT(*)::int FROM ${tbl('claims')} c WHERE c.retailer_id = r.id AND c.status <> 'VOID') AS claims
           FROM ${tbl('retailers')} r
           LEFT JOIN ${tbl('qr_assignments')} a ON a.retailer_id = r.id AND a.unassigned_at IS NULL
           LEFT JOIN ${tbl('qr_codes')} q ON q.id = a.qr_code_id
           ${whereSql}
          ORDER BY r.created_at DESC, r.shop_name
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, query.limit, (query.page - 1) * query.limit],
      ),
      this.ds.query(`SELECT COUNT(*)::int AS total FROM ${tbl('retailers')} r ${whereSql}`, params),
      this.ds.query(
        `SELECT r.status, COUNT(*)::int AS n FROM ${tbl('retailers')} r
          ${filter.length ? `WHERE ${filter.join(' AND ')}` : ''} GROUP BY r.status`,
        countParams,
      ),
    ]);

    return {
      items: camelRows<RetailerListItem>(rows),
      total,
      page: query.page,
      limit: query.limit,
      counts: Object.fromEntries((counts as { status: string; n: number }[]).map((c) => [c.status, c.n])),
    };
  }

  async get(id: string) {
    const retailer = await this.repo.findOneBy({ id });
    if (!retailer) throw new NotFoundException('Retailer not found');

    const [assignment, documents, [stats], batches] = await Promise.all([
      this.ds.getRepository(QrAssignment).findOne({
        where: { retailerId: id, unassignedAt: IsNull() },
        relations: { qrCode: true },
      }),
      this.ds.getRepository(RetailerDocument).find({ where: { retailerId: id }, order: { createdAt: 'ASC' } }),
      this.ds.query(
        `SELECT
           (SELECT COUNT(*)::int FROM ${tbl('scan_sessions')} WHERE retailer_id = $1) AS scans,
           (SELECT COUNT(*)::int FROM ${tbl('claims')} WHERE retailer_id = $1 AND status <> 'VOID') AS claims,
           (SELECT COUNT(*)::int FROM ${tbl('claims')} WHERE retailer_id = $1 AND status = 'REDEEMED') AS redeemed,
           (SELECT COUNT(*)::int FROM ${tbl('scan_events')} WHERE retailer_id = $1 AND type = 'HOW_TO_PLAY_OPENED') AS how_to_play_views`,
        [id],
      ),
      this.eligibleBatches(retailer),
    ]);

    return {
      ...retailer,
      qr: assignment
        ? {
            id: assignment.qrCode.id,
            publicToken: assignment.qrCode.publicToken,
            status: assignment.qrCode.status,
            url: qrUrl(assignment.qrCode.publicToken),
            assignedAt: assignment.assignedAt,
          }
        : null,
      documents,
      stats: { scans: stats.scans, claims: stats.claims, redeemed: stats.redeemed, howToPlayViews: stats.how_to_play_views },
      batches,
    };
  }

  create(dto: CreateRetailerDto) {
    return this.repo.save(this.repo.create({ ...dto, status: 'UNDER_REVIEW' }));
  }

  async update(id: string, dto: UpdateRetailerDto) {
    const retailer = await this.repo.findOneBy({ id });
    if (!retailer) throw new NotFoundException('Retailer not found');
    await this.repo.save(Object.assign(retailer, dto));
    return this.get(id);
  }

  approve(id: string) {
    return this.transition(id, ['PENDING', 'UNDER_REVIEW', 'REJECTED'], 'APPROVED', { approvedAt: new Date(), rejectReason: null });
  }

  reject(id: string, reason: string) {
    return this.transition(id, ['PENDING', 'UNDER_REVIEW'], 'REJECTED', { rejectReason: reason.trim() });
  }

  suspend(id: string) {
    return this.transition(id, ['APPROVED'], 'SUSPENDED');
  }

  reinstate(id: string) {
    return this.transition(id, ['SUSPENDED'], 'APPROVED');
  }

  private async transition(id: string, from: RetailerStatus[], to: RetailerStatus, patch: Partial<Retailer> = {}) {
    const retailer = await this.repo.findOneBy({ id });
    if (!retailer) throw new NotFoundException('Retailer not found');
    if (!from.includes(retailer.status)) {
      throw new ConflictException(`Cannot change a ${retailer.status.toLowerCase().replace('_', ' ')} retailer to ${to.toLowerCase()}`);
    }
    await this.repo.update({ id }, { ...patch, status: to });
    return this.get(id);
  }

  private async eligibleBatches(retailer: Retailer) {
    const batches: CardBatch[] = await this.ds
      .getRepository(CardBatch)
      .createQueryBuilder('b')
      .innerJoin('b.campaign', 'c')
      .where(`b.status = 'ACTIVE' AND c.status <> 'ENDED'`)
      .andWhere(
        `((b.pool = 'DEDICATED' AND EXISTS (SELECT 1 FROM ${tbl('card_batch_retailers')} t WHERE t.batch_id = b.id AND t.retailer_id = :rid))
          OR (b.pool = 'GENERAL' AND (cardinality(b.cities) = 0 OR :city = ANY(b.cities))
              AND (cardinality(b.retailer_types) = 0 OR :type = ANY(b.retailer_types))))`,
        { rid: retailer.id, city: retailer.city, type: retailer.type },
      )
      .orderBy('b.createdAt', 'DESC')
      .getMany();

    const stock = await this.stock.forBatches(
      batches.map((b) => b.id),
      retailer.id,
    );
    return batches.map((b) => ({
      id: b.id,
      name: b.name,
      pool: b.pool,
      kind: b.kind,
      rewardText: b.rewardText,
      remaining: stock.get(b.id)?.remaining ?? null,
    }));
  }
}
