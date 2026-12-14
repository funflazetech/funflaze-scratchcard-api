import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base';
import { Claim } from './journey.entity';
import { Product } from './product.entity';
import { Retailer } from './retailer.entity';

export const BOX_CODE_STATUSES = ['AVAILABLE', 'USED', 'VOID'] as const;
export type BoxCodeStatus = (typeof BOX_CODE_STATUSES)[number];

@Entity('box_code_batches')
export class BoxCodeBatch extends BaseEntity {
  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn()
  product: Product;

  @Column({ type: 'integer' })
  batchNo: number;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ type: 'integer' })
  setSize: number;

  @Column({ type: 'varchar', length: 200, default: '' })
  note: string;
}

/** A print run of a batch: codes from_seq..to_seq, printed and sent to packing together. */
@Entity('box_code_sets')
export class BoxCodeSet extends BaseEntity {
  @Column({ type: 'uuid' })
  batchId: string;

  @ManyToOne(() => BoxCodeBatch, { onDelete: 'CASCADE' })
  @JoinColumn()
  batch: BoxCodeBatch;

  @Column({ type: 'integer' })
  setNo: number;

  @Column({ type: 'integer' })
  fromSeq: number;

  @Column({ type: 'integer' })
  toSeq: number;

  @Column({ type: 'timestamptz', nullable: true })
  printedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  packedAt: Date | null;
}

@Entity('box_codes')
export class BoxCode extends BaseEntity {
  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn()
  product: Product;

  @Column({ type: 'uuid' })
  batchId: string;

  @Column({ type: 'integer', nullable: true })
  seq: number | null;

  @Column({ type: 'varchar', length: 12, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 16, default: 'AVAILABLE' })
  status: BoxCodeStatus;

  @Column({ type: 'uuid', nullable: true, unique: true })
  claimId: string | null;

  @ManyToOne(() => Claim, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn()
  claim: Claim | null;

  @Column({ type: 'uuid', nullable: true })
  retailerId: string | null;

  @ManyToOne(() => Retailer, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn()
  retailer: Retailer | null;

  @Column({ type: 'timestamptz', nullable: true })
  usedAt: Date | null;
}
