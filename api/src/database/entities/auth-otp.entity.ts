import { Column, Entity } from 'typeorm';
import { BaseEntity } from './base';

export type OtpPurpose = 'RETAILER_LOGIN';

@Entity('auth_otps')
export class AuthOtp extends BaseEntity {
  @Column({ type: 'varchar', length: 24 })
  purpose: OtpPurpose;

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
