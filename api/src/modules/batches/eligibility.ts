import type { EntityManager } from 'typeorm';
import { tbl } from '../../common/http';
import { CardBatch, type Retailer } from '../../database/entities';

/** Active, in-date batches a shop's customers can win: its dedicated cards plus matching general-pool cards. */
export function eligibleBatches(m: EntityManager, retailer: Pick<Retailer, 'id' | 'city' | 'type'>, campaignId: string) {
  return m
    .getRepository(CardBatch)
    .createQueryBuilder('b')
    .where(`b.campaign_id = :campaignId AND b.status = 'ACTIVE' AND b.valid_from <= now() AND b.valid_to > now()`, { campaignId })
    .andWhere(
      `((b.pool = 'DEDICATED' AND EXISTS (SELECT 1 FROM ${tbl('card_batch_retailers')} t WHERE t.batch_id = b.id AND t.retailer_id = :rid))
        OR (b.pool = 'GENERAL' AND (cardinality(b.cities) = 0 OR :city = ANY(b.cities))
            AND (cardinality(b.retailer_types) = 0 OR :type = ANY(b.retailer_types))))`,
      { rid: retailer.id, city: retailer.city, type: retailer.type },
    )
    .orderBy('b.id')
    .getMany();
}
