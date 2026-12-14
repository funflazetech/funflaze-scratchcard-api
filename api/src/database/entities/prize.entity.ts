import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import type { EVoucherCodeStatus, PrizeType } from '../../common/enums';
import { BaseEntity } from './base';

@Entity('prizes')
export class Prize extends BaseEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 16 })
  type: PrizeType;

  @Column({ type: 'varchar', length: 40, nullable: true })
  brand: string | null;

  @Column({ type: 'integer', nullable: true })
  faceValue: number | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'integer', default: 0 })
  sortOrder: number;
}

@Entity('e_voucher_codes')
export class EVoucherCode extends BaseEntity {
  @Column({ type: 'uuid' })
  prizeId: string;

  @ManyToOne(() => Prize, { onDelete: 'RESTRICT' })
  @JoinColumn()
  prize: Prize;

  @Column({ type: 'text', select: false })
  codeEncrypted: string;

  @Column({ type: 'varchar', length: 64, select: false })
  codeHash: string;

  @Column({ type: 'varchar', length: 8 })
  last4: string;

  @Column({ type: 'varchar', length: 16, default: 'AVAILABLE' })
  status: EVoucherCodeStatus;

  @Column({ type: 'uuid', nullable: true, unique: true })
  claimId: string | null;
}
