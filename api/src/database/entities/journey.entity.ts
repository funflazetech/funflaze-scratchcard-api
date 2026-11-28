import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { City, ClaimStatus, DrawStatus, ScanEventType } from '../../common/enums';
import { BaseEntity } from './base';
import { CardBatch } from './batch.entity';
import { Campaign } from './campaign.entity';
import { Product } from './product.entity';
import { QrCode } from './qr.entity';
import { Retailer } from './retailer.entity';

@Entity('customers')
export class Customer extends BaseEntity {
  @Column({ type: 'varchar', length: 16, unique: true })
  phone: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  city: City | null;

  @Column({ type: 'boolean', default: false })
  blocked: boolean;

  @Column({ type: 'text', nullable: true })
  blockedReason: string | null;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  firstSeenAt: Date;
}

@Entity('scan_sessions')
export class ScanSession extends BaseEntity {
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

  @Column({ type: 'uuid', nullable: true })
  campaignId: string | null;

  @ManyToOne(() => Campaign, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn()
  campaign: Campaign | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ipHash: string | null;

  @Column({ type: 'varchar', length: 400, nullable: true })
  userAgent: string | null;
}

@Entity('scan_events')
export class ScanEvent {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ type: 'uuid' })
  sessionId: string;

  @ManyToOne(() => ScanSession, { onDelete: 'CASCADE' })
  @JoinColumn()
  session: ScanSession;

  @Column({ type: 'uuid' })
  retailerId: string;

  @Column({ type: 'varchar', length: 32 })
  type: ScanEventType;

  @Column({ type: 'jsonb', nullable: true })
  payload: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity('card_draws')
export class CardDraw extends BaseEntity {
  @Column({ type: 'uuid', unique: true })
  sessionId: string;

  @ManyToOne(() => ScanSession, { onDelete: 'CASCADE' })
  @JoinColumn()
  session: ScanSession;

  @Column({ type: 'uuid' })
  retailerId: string;

  @Column({ type: 'uuid', nullable: true })
  batchId: string | null;

  @ManyToOne(() => CardBatch, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn()
  batch: CardBatch | null;

  @Column({ type: 'uuid', nullable: true })
  stockRetailerId: string | null;

  @Column({ type: 'varchar', length: 16, default: 'HELD' })
  status: DrawStatus;

  @Column({ type: 'timestamptz' })
  heldUntil: Date;
}

@Entity('otp_requests')
export class OtpRequest extends BaseEntity {
  @Column({ type: 'uuid' })
  sessionId: string;

  @ManyToOne(() => ScanSession, { onDelete: 'CASCADE' })
  @JoinColumn()
  session: ScanSession;

  @Column({ type: 'varchar', length: 16 })
  phone: string;

  @Column({ type: 'varchar', length: 64 })
  codeHash: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'smallint', default: 0 })
  attempts: number;

  @Column({ type: 'timestamptz', nullable: true })
  consumedAt: Date | null;
}

@Entity('claims')
export class Claim extends BaseEntity {
  @Column({ type: 'uuid', unique: true })
  drawId: string;

  @ManyToOne(() => CardDraw, { onDelete: 'RESTRICT' })
  @JoinColumn()
  draw: CardDraw;

  @Column({ type: 'uuid' })
  sessionId: string;

  @Column({ type: 'uuid' })
  customerId: string;

  @ManyToOne(() => Customer, { onDelete: 'RESTRICT' })
  @JoinColumn()
  customer: Customer;

  @Column({ type: 'uuid' })
  retailerId: string;

  @ManyToOne(() => Retailer, { onDelete: 'RESTRICT' })
  @JoinColumn()
  retailer: Retailer;

  @Column({ type: 'uuid' })
  campaignId: string;

  @Column({ type: 'uuid' })
  batchId: string;

  @ManyToOne(() => CardBatch, { onDelete: 'RESTRICT' })
  @JoinColumn()
  batch: CardBatch;

  @Column({ type: 'uuid', nullable: true })
  stockRetailerId: string | null;

  @Column({ type: 'varchar', length: 16, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  redeemToken: string;

  @Column({ type: 'varchar', length: 16, default: 'CLAIMED' })
  status: ClaimStatus;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  claimedAt: Date;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'date' })
  claimDay: string;

  @Column({ type: 'timestamptz', nullable: true })
  redeemedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  redeemedProductId: string | null;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn()
  redeemedProduct: Product | null;

  @Column({ type: 'uuid', nullable: true })
  redeemedBy: string | null;
}
