import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { camelRow, camelRows, tbl } from '../../common/http';
import { Customer } from '../../database/entities';
import { StockService } from '../batches/stock.service';
import { CampaignsService } from '../campaigns/campaigns.service';
import type { BlockCustomerDto, ClaimQuery, CustomerQuery } from './ops.dto';

const EFFECTIVE_STATUS = `CASE WHEN c.status = 'CLAIMED' AND c.expires_at <= now() THEN 'EXPIRED' ELSE c.status END`;
const IST_TODAY = `(date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata')`;

const FUNNEL = [
  { type: 'QR_SCANNED', label: 'QR scans' },
  { type: 'GET_REWARD', label: 'Get reward' },
  { type: 'CARD_SCRATCHED', label: 'Card scratched' },
  { type: 'OTP_VERIFIED', label: 'OTP verified' },
  { type: 'REWARD_ALLOTTED', label: 'Reward allotted' },
  { type: 'REDEEMED', label: 'Redeemed' },
] as const;

export type ClaimListItem = {
  id: string;
  code: string;
  status: string;
  phone: string;
  retailerId: string;
  shopName: string;
  rewardText: string;
  kind: string;
  pool: string;
  claimedAt: string;
  expiresAt: string;
  redeemedAt: string | null;
  redeemedItem: string | null;
};

@Injectable()
export class OpsService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly campaigns: CampaignsService,
    private readonly stock: StockService,
  ) {}

  async claims(query: ClaimQuery) {
    const params: unknown[] = [];
    const where: string[] = [];
    if (query.status) {
      params.push(query.status);
      where.push(`(${EFFECTIVE_STATUS}) = $${params.length}`);
    }
    if (query.retailerId) {
      params.push(query.retailerId);
      where.push(`c.retailer_id = $${params.length}`);
    }
    if (query.q) {
      params.push(`%${query.q.trim()}%`);
      where.push(`(c.code ILIKE $${params.length} OR cu.phone ILIKE $${params.length})`);
    }
    return this.claimPage(where, params, query.page, query.limit);
  }

  async customers(query: CustomerQuery) {
    const params: unknown[] = [];
    const where: string[] = [];
    if (query.q) {
      params.push(`%${query.q.replace(/\D/g, '')}%`);
      where.push(`cu.phone LIKE $${params.length}`);
    }
    if (query.blocked !== undefined) {
      params.push(query.blocked);
      where.push(`cu.blocked = $${params.length}`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows, [{ total }], [stats]] = await Promise.all([
      this.ds.query(
        `SELECT cu.id, cu.phone, cu.city, cu.first_seen_at, cu.blocked, cu.blocked_reason,
                (SELECT COUNT(DISTINCT o.session_id)::int FROM ${tbl('otp_requests')} o
                  WHERE o.phone = cu.phone AND o.consumed_at IS NOT NULL) AS scans,
                (SELECT COUNT(*)::int FROM ${tbl('claims')} c WHERE c.customer_id = cu.id AND c.status <> 'VOID') AS claims,
                (SELECT r.shop_name FROM ${tbl('claims')} c JOIN ${tbl('retailers')} r ON r.id = c.retailer_id
                  WHERE c.customer_id = cu.id ORDER BY c.claimed_at DESC LIMIT 1) AS last_retailer
           FROM ${tbl('customers')} cu
           ${whereSql}
          ORDER BY cu.first_seen_at DESC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, query.limit, (query.page - 1) * query.limit],
      ),
      this.ds.query(`SELECT COUNT(*)::int AS total FROM ${tbl('customers')} cu ${whereSql}`, params),
      this.ds.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE first_seen_at > now() - interval '7 days')::int AS new_this_week,
                COUNT(*) FILTER (WHERE blocked)::int AS blocked,
                (SELECT COUNT(*)::int FROM (
                   SELECT customer_id FROM ${tbl('claims')} WHERE status <> 'VOID'
                    GROUP BY customer_id HAVING COUNT(*) >= 2) x) AS repeat
           FROM ${tbl('customers')}`,
      ),
    ]);

    return {
      items: camelRows(rows),
      total,
      page: query.page,
      limit: query.limit,
      stats: {
        total: stats.total,
        newThisWeek: stats.new_this_week,
        blocked: stats.blocked,
        repeatPct: stats.total ? Math.round((stats.repeat / stats.total) * 100) : 0,
      },
    };
  }

  async setBlocked(id: string, dto: BlockCustomerDto) {
    const repo = this.ds.getRepository(Customer);
    const customer = await repo.findOneBy({ id });
    if (!customer) throw new NotFoundException('Customer not found');
    customer.blocked = dto.blocked;
    customer.blockedReason = dto.blocked ? (dto.reason ?? null) : null;
    return repo.save(customer);
  }

  async dashboard() {
    const active = await this.campaigns.findActive();
    const campaignId = active?.id ?? null;

    const [funnelRows, [totals], awaiting, latest, spent, lowStock] = await Promise.all([
      this.ds.query(
        `SELECT e.type, COUNT(DISTINCT e.session_id)::int AS n
           FROM ${tbl('scan_events')} e JOIN ${tbl('scan_sessions')} s ON s.id = e.session_id
          WHERE ($1::uuid IS NULL OR s.campaign_id = $1)
          GROUP BY e.type`,
        [campaignId],
      ),
      this.ds.query(
        `SELECT
           (SELECT COUNT(*)::int FROM ${tbl('scan_sessions')} WHERE created_at >= ${IST_TODAY}) AS scans_today,
           (SELECT COUNT(*)::int FROM ${tbl('claims')} WHERE ($1::uuid IS NULL OR campaign_id = $1) AND status = 'REDEEMED') AS redeemed,
           (SELECT COUNT(*)::int FROM ${tbl('retailers')} WHERE status = 'APPROVED') AS approved,
           (SELECT COUNT(*)::int FROM ${tbl('retailers')} WHERE status IN ('PENDING', 'UNDER_REVIEW')) AS awaiting,
           (SELECT COUNT(*)::int FROM ${tbl('qr_codes')} WHERE status = 'UNASSIGNED') AS free_qr`,
        [campaignId],
      ),
      this.ds.query(
        `SELECT id, shop_name, city, type, status, created_at FROM ${tbl('retailers')}
          WHERE status IN ('PENDING', 'UNDER_REVIEW') ORDER BY created_at DESC LIMIT 8`,
      ),
      this.claimPage([], [], 1, 5),
      this.campaigns.spentByCampaign(),
      this.lowStock(campaignId),
    ]);

    const counts = new Map<string, number>((funnelRows as { type: string; n: number }[]).map((r) => [r.type, r.n]));
    counts.set('REDEEMED', totals.redeemed);

    return {
      campaign: active ? { ...active, spent: spent.get(active.id) ?? 0 } : null,
      funnel: FUNNEL.map((f) => ({ ...f, value: counts.get(f.type) ?? 0 })),
      scansToday: totals.scans_today,
      approvedRetailers: totals.approved,
      awaitingCount: totals.awaiting,
      unassignedQrCodes: totals.free_qr,
      awaiting: camelRows(awaiting),
      latestClaims: latest.items,
      lowStock,
    };
  }

  private async lowStock(campaignId: string | null) {
    if (!campaignId) return [];
    const batches: { id: string; name: string; pool: string; kind: string; reward_text: string }[] = await this.ds.query(
      `SELECT id, name, pool, kind, reward_text FROM ${tbl('card_batches')}
        WHERE campaign_id = $1 AND status = 'ACTIVE' AND kind <> 'BETTER_LUCK'`,
      [campaignId],
    );
    const stock = await this.stock.forBatches(batches.map((b) => b.id));
    return batches
      .map((b) => ({ ...camelRow<{ id: string; name: string; pool: string; kind: string; rewardText: string }>(b), stock: stock.get(b.id)! }))
      .filter((b) => b.stock.total && b.stock.remaining !== null && b.stock.remaining / b.stock.total < 0.35)
      .sort((a, b) => a.stock.remaining! / a.stock.total! - b.stock.remaining! / b.stock.total!);
  }

  private async claimPage(where: string[], params: unknown[], page: number, limit: number) {
    const from = `FROM ${tbl('claims')} c
      JOIN ${tbl('customers')} cu ON cu.id = c.customer_id
      JOIN ${tbl('retailers')} r ON r.id = c.retailer_id
      JOIN ${tbl('card_batches')} b ON b.id = c.batch_id
      LEFT JOIN ${tbl('products')} p ON p.id = c.redeemed_product_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`;

    const [rows, [{ total }]] = await Promise.all([
      this.ds.query(
        `SELECT c.id, c.code, ${EFFECTIVE_STATUS} AS status, cu.phone, c.retailer_id, r.shop_name,
                b.reward_text, b.kind, b.pool, c.claimed_at, c.expires_at, c.redeemed_at, p.name AS redeemed_item
           ${from}
          ORDER BY c.claimed_at DESC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, (page - 1) * limit],
      ),
      this.ds.query(`SELECT COUNT(*)::int AS total ${from}`, params),
    ]);
    return { items: camelRows<ClaimListItem>(rows), total, page, limit };
  }
}
