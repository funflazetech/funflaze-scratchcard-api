import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { tbl } from '../../common/http';

export type Stock = {
  total: number | null;
  held: number;
  claimed: number;
  redeemed: number;
  issued: number;
  claimsTotal: number;
  remaining: number | null;
};

type UsageRow = { batch_id: string; stock_retailer_id: string | null; held: number; claimed: number; redeemed: number };

@Injectable()
export class StockService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  /**
   * Available = quantity − active holds − unexpired claims − redeemed.
   * PER_RETAILER batches keep one stock per retailer (card_batch_retailers.quantity).
   */
  async forBatches(batchIds: string[], retailerId?: string): Promise<Map<string, Stock>> {
    const result = new Map<string, Stock>();
    if (batchIds.length === 0) return result;

    const [batches, allocations, usage, issued] = await Promise.all([
      this.ds.query(`SELECT id, quantity, allocation FROM ${tbl('card_batches')} WHERE id = ANY($1)`, [batchIds]),
      this.ds.query(
        `SELECT batch_id, retailer_id, quantity FROM ${tbl('card_batch_retailers')} WHERE batch_id = ANY($1)`,
        [batchIds],
      ),
      this.ds.query(
        `SELECT batch_id, stock_retailer_id,
                COUNT(*) FILTER (WHERE k = 'held')::int AS held,
                COUNT(*) FILTER (WHERE k = 'claimed')::int AS claimed,
                COUNT(*) FILTER (WHERE k = 'redeemed')::int AS redeemed
           FROM (
             SELECT batch_id, stock_retailer_id, 'held' AS k
               FROM ${tbl('card_draws')}
              WHERE batch_id = ANY($1) AND status = 'HELD' AND held_until > now()
             UNION ALL
             SELECT batch_id, stock_retailer_id, CASE WHEN status = 'REDEEMED' THEN 'redeemed' ELSE 'claimed' END
               FROM ${tbl('claims')}
              WHERE batch_id = ANY($1)
                AND (status = 'REDEEMED' OR (status = 'CLAIMED' AND (expires_at > now() OR fulfilment_status <> 'NONE')))
           ) u
          GROUP BY batch_id, stock_retailer_id`,
        [batchIds],
      ) as Promise<UsageRow[]>,
      this.ds.query(
        `SELECT d.batch_id, COUNT(*)::int AS issued, COUNT(c.id)::int AS claims_total
           FROM ${tbl('card_draws')} d LEFT JOIN ${tbl('claims')} c ON c.draw_id = d.id
          WHERE d.batch_id = ANY($1)
          GROUP BY d.batch_id`,
        [batchIds],
      ),
    ]);
    const issuedBy = new Map<string, { issued: number; claims_total: number }>(
      issued.map((r: { batch_id: string; issued: number; claims_total: number }) => [r.batch_id, r]),
    );

    for (const b of batches as { id: string; quantity: number | null; allocation: string }[]) {
      const rows = usage.filter((u) => u.batch_id === b.id && (!retailerId || b.allocation !== 'PER_RETAILER' || u.stock_retailer_id === retailerId));
      const held = sum(rows, 'held');
      const claimed = sum(rows, 'claimed');
      const redeemed = sum(rows, 'redeemed');

      let total: number | null = b.quantity;
      if (b.allocation === 'PER_RETAILER') {
        const own = (allocations as { batch_id: string; retailer_id: string; quantity: number | null }[]).filter(
          (a) => a.batch_id === b.id && (!retailerId || a.retailer_id === retailerId),
        );
        total = own.some((a) => a.quantity === null) ? null : own.reduce((s, a) => s + (a.quantity ?? 0), 0);
      }

      const remaining = total === null ? null : Math.max(0, total - held - claimed - redeemed);

      result.set(b.id, {
        total,
        held,
        claimed,
        redeemed,
        issued: issuedBy.get(b.id)?.issued ?? 0,
        claimsTotal: issuedBy.get(b.id)?.claims_total ?? 0,
        remaining,
      });
    }
    return result;
  }
}

const sum = (rows: UsageRow[], key: 'held' | 'claimed' | 'redeemed') => rows.reduce((s, r) => s + r[key], 0);
