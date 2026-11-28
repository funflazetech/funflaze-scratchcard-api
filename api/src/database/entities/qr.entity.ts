import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import type { QrStatus } from '../../common/enums';
import { BaseEntity } from './base';
import { Campaign } from './campaign.entity';
import { Retailer } from './retailer.entity';

@Entity('qr_generation_batches')
export class QrGenerationBatch extends BaseEntity {
  @Column({ type: 'integer' })
  quantity: number;

  @Column({ type: 'uuid', nullable: true })
  campaignId: string | null;

  @ManyToOne(() => Campaign, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  campaign: Campaign | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  note: string | null;
}

@Entity('qr_codes')
export class QrCode extends BaseEntity {
  @Column({ type: 'varchar', length: 16, unique: true })
  publicToken: string;

  @Column({ type: 'varchar', length: 16, default: 'UNASSIGNED' })
  status: QrStatus;

  @Column({ type: 'uuid', nullable: true })
  generationBatchId: string | null;

  @ManyToOne(() => QrGenerationBatch, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  generationBatch: QrGenerationBatch | null;
}

@Entity('qr_assignments')
export class QrAssignment extends BaseEntity {
  @Column({ type: 'uuid' })
  qrCodeId: string;

  @ManyToOne(() => QrCode, { onDelete: 'RESTRICT' })
  @JoinColumn()
  qrCode: QrCode;

  @Column({ type: 'uuid' })
  retailerId: string;

  @ManyToOne(() => Retailer, { onDelete: 'RESTRICT' })
  @JoinColumn()
  retailer: Retailer;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  assignedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  unassignedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  assignedBy: string | null;
}
