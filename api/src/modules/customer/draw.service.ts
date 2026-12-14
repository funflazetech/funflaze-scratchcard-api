import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomInt } from 'node:crypto';
import { DataSource, type EntityManager } from 'typeorm';
import { tbl } from '../../common/http';
import { env } from '../../config/env';
import { CardBatch, CardDraw, type Retailer } from '../../database/entities';
import { eligibleBatches } from '../batches/eligibility';
import { StockService } from '../batches/stock.service';

@Injectable()
export class DrawService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly stock: StockService,
  ) {}

  /** Mixed weighted draw over the retailer's dedicated + general batches. Better Luck only when nothing has stock. */
  async draw(m: EntityManager, sessionId: string, retailer: Retailer, campaignId: string | null) {
    const eligible = campaignId ? await eligibleBatches(m, retailer, campaignId) : [];
    const prizes = eligible.filter((b) => b.kind !== 'BETTER_LUCK');
    const luck = eligible.find((b) => b.kind === 'BETTER_LUCK') ?? null;

    await this.lockStock(m, prizes, retailer.id);
    const stock = await this.stock.forBatches(
      prizes.map((b) => b.id),
      retailer.id,
    );
    const available = prizes.filter((b) => {
      const remaining = stock.get(b.id)?.remaining;
      return remaining === null || (remaining ?? 0) > 0;
    });

    const picked = pickWeighted(available);
    const now = Date.now();
    return m.save(
      m.create(CardDraw, picked
        ? {
            sessionId,
            retailerId: retailer.id,
            batchId: picked.id,
            stockRetailerId: picked.allocation === 'PER_RETAILER' ? retailer.id : null,
            status: 'HELD',
            heldUntil: new Date(now + env.DRAW_HOLD_MINUTES * 60_000),
          }
        : { sessionId, retailerId: retailer.id, batchId: luck?.id ?? null, status: 'RELEASED', heldUntil: new Date(now) }),
    );
  }

  /** Re-check stock when a hold expired before the customer verified. */
  async stillAvailable(m: EntityManager, batch: CardBatch, retailerId: string) {
    await this.lockStock(m, [batch], retailerId);
    const remaining = (await this.stock.forBatches([batch.id], retailerId)).get(batch.id)?.remaining;
    return remaining === null || (remaining ?? 0) > 0;
  }

  private async lockStock(m: EntityManager, batches: CardBatch[], retailerId: string) {
    const shared = batches.filter((b) => b.allocation === 'SHARED').map((b) => b.id);
    const perRetailer = batches.filter((b) => b.allocation === 'PER_RETAILER').map((b) => b.id);
    if (shared.length) await m.query(`SELECT id FROM ${tbl('card_batches')} WHERE id = ANY($1) ORDER BY id FOR UPDATE`, [shared]);
    if (perRetailer.length) {
      await m.query(
        `SELECT batch_id FROM ${tbl('card_batch_retailers')} WHERE batch_id = ANY($1) AND retailer_id = $2 ORDER BY batch_id FOR UPDATE`,
        [perRetailer, retailerId],
      );
    }
  }
}

function pickWeighted(batches: CardBatch[]) {
  const total = batches.reduce((s, b) => s + b.weight, 0);
  if (total <= 0) return null;
  let roll = randomInt(total);
  for (const b of batches) {
    roll -= b.weight;
    if (roll < 0) return b;
  }
  return null;
}
