import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { tbl } from '../../common/http';
import { Campaign } from '../../database/entities';
import type { CreateCampaignDto, UpdateCampaignDto } from './campaigns.dto';

const ORDER = { ACTIVE: 0, DRAFT: 1, ENDED: 2 } as const;

@Injectable()
export class CampaignsService {
  constructor(
    @InjectRepository(Campaign) private readonly campaigns: Repository<Campaign>,
    @InjectDataSource() private readonly ds: DataSource,
  ) {}

  async list() {
    const [rows, spent] = await Promise.all([
      this.campaigns.find({ order: { startsAt: 'DESC' } }),
      this.spentByCampaign(),
    ]);
    return rows
      .map((c) => ({ ...c, spent: spent.get(c.id) ?? 0 }))
      .sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  }

  async get(id: string) {
    const campaign = await this.campaigns.findOneBy({ id });
    if (!campaign) throw new NotFoundException('Campaign not found');
    return campaign;
  }

  findActive() {
    return this.campaigns.findOneBy({ status: 'ACTIVE' });
  }

  async create(dto: CreateCampaignDto) {
    assertRange(dto.startsAt, dto.endsAt);
    return this.campaigns.save(this.campaigns.create({ ...dto, status: 'DRAFT' }));
  }

  async update(id: string, dto: UpdateCampaignDto) {
    const campaign = await this.get(id);
    if (campaign.status === 'ENDED') throw new ConflictException('An ended campaign cannot be edited');
    Object.assign(campaign, dto);
    assertRange(campaign.startsAt, campaign.endsAt);
    return this.campaigns.save(campaign);
  }

  async activate(id: string) {
    const campaign = await this.get(id);
    if (campaign.status !== 'DRAFT') throw new ConflictException('Only a draft campaign can be activated');
    if (campaign.endsAt <= new Date()) throw new BadRequestException('This campaign has already ended. Change its end date first.');
    campaign.status = 'ACTIVE';
    return this.campaigns.save(campaign);
  }

  async end(id: string) {
    const campaign = await this.get(id);
    if (campaign.status !== 'ACTIVE') throw new ConflictException('Only the active campaign can be ended');
    campaign.status = 'ENDED';
    return this.campaigns.save(campaign);
  }

  async spentByCampaign() {
    const rows: { campaign_id: string; spent: number }[] = await this.ds.query(
      `SELECT c.campaign_id, COALESCE(SUM(b.cost_per_card), 0)::int AS spent
         FROM ${tbl('claims')} c JOIN ${tbl('card_batches')} b ON b.id = c.batch_id
        WHERE c.status = 'REDEEMED'
        GROUP BY c.campaign_id`,
    );
    return new Map(rows.map((r) => [r.campaign_id, r.spent]));
  }
}

function assertRange(startsAt: Date, endsAt: Date) {
  if (endsAt <= startsAt) throw new BadRequestException('End date must be after the start date');
}
