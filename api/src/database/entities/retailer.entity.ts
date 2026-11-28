import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import type { City, RetailerDocumentKind, RetailerStatus, RetailerType } from '../../common/enums';
import { BaseEntity } from './base';

@Entity('retailers')
export class Retailer extends BaseEntity {
  @Column({ type: 'varchar', length: 160 })
  shopName: string;

  @Column({ type: 'varchar', length: 120 })
  ownerName: string;

  @Column({ type: 'varchar', length: 16, unique: true })
  phone: string;

  @Column({ type: 'varchar', length: 254, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 300 })
  address: string;

  @Column({ type: 'varchar', length: 32 })
  city: City;

  @Column({ type: 'char', length: 6 })
  pincode: string;

  @Column({ type: 'varchar', length: 32 })
  type: RetailerType;

  @Column({ type: 'varchar', length: 15, nullable: true })
  gst: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  pan: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  upiId: string | null;

  @Column({ type: 'varchar', length: 16, default: 'PENDING' })
  status: RetailerStatus;

  @Column({ type: 'text', nullable: true })
  rejectReason: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  approvedAt: Date | null;
}

@Entity('retailer_documents')
export class RetailerDocument extends BaseEntity {
  @Column({ type: 'uuid' })
  retailerId: string;

  @ManyToOne(() => Retailer, { onDelete: 'CASCADE' })
  @JoinColumn()
  retailer: Retailer;

  @Column({ type: 'varchar', length: 16 })
  kind: RetailerDocumentKind;

  @Column({ type: 'text' })
  blobUrl: string;
}
