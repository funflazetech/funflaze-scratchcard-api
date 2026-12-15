import { Column, Entity } from 'typeorm';
import type { CampaignStatus, ClaimRule } from '../../common/enums';
import { BaseEntity } from './base';

@Entity('campaigns')
export class Campaign extends BaseEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 16, default: 'DRAFT' })
  status: CampaignStatus;

  @Column({ type: 'timestamptz' })
  startsAt: Date;

  @Column({ type: 'timestamptz' })
  endsAt: Date;

  @Column({ type: 'varchar', length: 16, default: 'PER_DAY' })
  claimRule: ClaimRule;

  @Column({ type: 'integer', nullable: true })
  budget: number | null;

  /** Scratch cards one mobile number may get per day (IST), all shops, wins and Better luck. */
  @Column({ type: 'integer', default: 5 })
  cardsPerDay: number;
}
