import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { BatchAllocation, BatchStatus, CardKind, CardPool, City, RetailerType } from '../../common/enums';
import { BaseEntity } from './base';
import { Campaign } from './campaign.entity';
import { Prize } from './prize.entity';
import { Product } from './product.entity';
import { Retailer } from './retailer.entity';

@Entity('card_sets')
export class CardSet extends BaseEntity {
  @Column({ type: 'uuid' })
  campaignId: string;

  @ManyToOne(() => Campaign, { onDelete: 'RESTRICT' })
  @JoinColumn()
  campaign: Campaign;

  @Column({ type: 'varchar', length: 120 })
  name: string;
}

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

  @Column({ type: 'integer', nullable: true })
  discountValue: number | null;

  @Column({ type: 'integer', nullable: true })
  minOrderAmount: number | null;

  @Column({ type: 'integer', nullable: true })
  maxDiscountAmount: number | null;

  @Column({ type: 'uuid', nullable: true })
  prizeId: string | null;

  @ManyToOne(() => Prize, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn()
  prize: Prize | null;

  @Column({ type: 'uuid', nullable: true })
  setId: string | null;

  /** Row order inside its card set (rows share one created_at). */
  @Column({ type: 'smallint', nullable: true })
  setPosition: number | null;

  @ManyToOne(() => CardSet, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  set: CardSet | null;
}

@Entity('card_batch_products')
export class CardBatchProduct {
  @PrimaryColumn({ type: 'uuid' })
  batchId: string;

  @PrimaryColumn({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => CardBatch, { onDelete: 'CASCADE' })
  @JoinColumn()
  batch: CardBatch;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn()
  product: Product;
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
