import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';
import type { City, ClaimStatus, DrawStatus, FulfilmentStatus, ScanEventType } from '../../common/enums';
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

  /** Set when the customer verifies their mobile with OTP (before scratching). */
  @Column({ type: 'uuid', nullable: true })
  customerId: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  verifiedAt: Date | null;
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
  redeemedBy: string | null;

  @Column({ type: 'integer', nullable: true })
  billAmount: number | null;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  discountAmount: string | null;

  @Column({ type: 'text', nullable: true })
  remarks: string | null;

  /** Wrong box codes tried on this claim (blocked after 10). */
  @Column({ type: 'integer', default: 0 })
  codeAttempts: number;

  @Column({ type: 'varchar', length: 16, default: 'NONE' })
  fulfilmentStatus: FulfilmentStatus;

  @Column({ type: 'uuid', nullable: true, unique: true })
  eVoucherCodeId: string | null;

  @Column({ type: 'text', nullable: true })
  adminNote: string | null;

  /** Shown to the winner in "My rewards". */
  @Column({ type: 'text', nullable: true })
  customerMessage: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  customerMessageAt: Date | null;
}

/** Contact + delivery details a prize / e-voucher winner fills in after claiming. */
@Entity('winner_details')
export class WinnerDetails {
  @PrimaryColumn({ type: 'uuid' })
  claimId: string;

  @ManyToOne(() => Claim, { onDelete: 'CASCADE' })
  @JoinColumn()
  claim: Claim;

  @Column({ type: 'varchar', length: 120 })
  fullName: string;

  @Column({ type: 'varchar', length: 254 })
  email: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  addressLine: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  city: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  state: string | null;

  @Column({ type: 'char', length: 6, nullable: true })
  pincode: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  altPhone: string | null;

  /** Free-game winners pick which game to receive. */
  @Column({ type: 'uuid', nullable: true })
  gameProductId: string | null;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  submittedAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  updatedAt: Date;
}

@Entity('claim_items')
export class ClaimItem {
  @PrimaryColumn({ type: 'uuid' })
  claimId: string;

  @PrimaryColumn({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Claim, { onDelete: 'CASCADE' })
  @JoinColumn()
  claim: Claim;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn()
  product: Product;
}
