import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { BatchAllocation, BatchStatus, CardKind, CardPool, City, RetailerType } from '../../common/enums';
import { BaseEntity } from './base';
import { Campaign } from './campaign.entity';
import { Product } from './product.entity';
import { Retailer } from './retailer.entity';

@Entity('card_batches')
export class CardBatch extends BaseEntity {
  @Column({ type: 'uuid' })
  campaignId: string;

  @ManyToOne(() => Campaign, { onDelete: 'RESTRICT' })
  @JoinColumn()
  campaign: Campaign;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 16 })
  pool: CardPool;

  @Column({ type: 'varchar', length: 16 })
  kind: CardKind;

  @Column({ type: 'varchar', length: 120 })
  rewardText: string;

  @Column({ type: 'text', default: '' })
  terms: string;

  @Column({ type: 'integer', default: 0 })
  costPerCard: number;

  @Column({ type: 'integer' })
  weight: number;

  @Column({ type: 'integer' })
  validityHours: number;

  @Column({ type: 'timestamptz' })
  validFrom: Date;

  @Column({ type: 'timestamptz' })
  validTo: Date;

  @Column({ type: 'varchar', length: 16, default: 'ACTIVE' })
  status: BatchStatus;

  @Column({ type: 'integer', nullable: true })
  quantity: number | null;

  @Column({ type: 'varchar', length: 16, default: 'SHARED' })
  allocation: BatchAllocation;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  cities: City[];

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  retailerTypes: RetailerType[];

  @Column({ type: 'uuid', nullable: true })
  productId: string | null;

  @ManyToOne(() => Product, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  product: Product | null;
}

@Entity('card_batch_retailers')
export class CardBatchRetailer {
  @PrimaryColumn({ type: 'uuid' })
  batchId: string;

  @PrimaryColumn({ type: 'uuid' })
  retailerId: string;

  @ManyToOne(() => CardBatch, { onDelete: 'CASCADE' })
  @JoinColumn()
  batch: CardBatch;

  @ManyToOne(() => Retailer, { onDelete: 'RESTRICT' })
  @JoinColumn()
  retailer: Retailer;

  @Column({ type: 'integer', nullable: true })
  quantity: number | null;
}
