import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { CampaignStatus } from '../../common/enums';
import { tbl } from '../../common/http';
import { Campaign } from '../../database/entities';
import type { CreateCampaignDto, UpdateCampaignDto } from './campaigns.dto';

const ORDER: Record<CampaignStatus, number> = { ACTIVE: 0, PAUSED: 1, DRAFT: 2, ENDED: 3 };

type CampaignStats = { batches: number; scans: number; claims: number; redeemed: number };

@Injectable()
export class CampaignsService {
  constructor(
    @InjectRepository(Campaign) private readonly campaigns: Repository<Campaign>,
    @InjectDataSource() private readonly ds: DataSource,
  ) {}

  async list() {
    const [rows, stats] = await Promise.all([this.campaigns.find({ order: { startsAt: 'DESC' } }), this.stats()]);
    return rows
      .map((c) => ({ ...c, ...(stats.get(c.id) ?? emptyStats) }))
      .sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  }

  async detail(id: string) {
    const campaign = await this.get(id);
    const stats = await this.stats(id);
    return { ...campaign, ...(stats.get(id) ?? emptyStats) };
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
    const saved = await this.campaigns.save(this.campaigns.create({ ...dto, status: 'DRAFT' }));
    return this.detail(saved.id);
  }

  async update(id: string, dto: UpdateCampaignDto) {
    const campaign = await this.get(id);
    const onlyLimit = Object.keys(dto).every((k) => k === 'cardsPerDay');
    if (campaign.status !== 'DRAFT' && !(onlyLimit && campaign.status !== 'ENDED')) {
      throw new ConflictException('Only a draft campaign can be edited (cards per day can change any time before it ends)');
    }
    Object.assign(campaign, dto);
    assertRange(campaign.startsAt, campaign.endsAt);
    await this.campaigns.save(campaign);
    return this.detail(id);
  }

  activate(id: string) {
    return this.transition(id, ['DRAFT'], 'ACTIVE', 'Only a draft campaign can be activated', true);
  }

  suspend(id: string) {
    return this.transition(id, ['ACTIVE'], 'PAUSED', 'Only an active campaign can be suspended');
  }

  resume(id: string) {
    return this.transition(id, ['PAUSED'], 'ACTIVE', 'Only a suspended campaign can be resumed', true);
  }

  end(id: string) {
    return this.transition(id, ['ACTIVE', 'PAUSED'], 'ENDED', 'Only an active or suspended campaign can be ended');
  }

  private async transition(id: string, from: CampaignStatus[], to: CampaignStatus, message: string, mustNotHaveEnded = false) {
    const campaign = await this.get(id);
    if (!from.includes(campaign.status)) throw new ConflictException(message);
    if (mustNotHaveEnded && campaign.endsAt <= new Date()) {
      throw new BadRequestException('This campaign is past its end date. End it, or create a new campaign.');
    }
    campaign.status = to;
    await this.campaigns.save(campaign);
    return this.detail(id);
  }

  private async stats(id?: string) {
    const rows: (CampaignStats & { id: string })[] = await this.ds.query(
      `SELECT c.id,
              (SELECT COUNT(*)::int FROM ${tbl('card_batches')} b WHERE b.campaign_id = c.id) AS batches,
              (SELECT COUNT(*)::int FROM ${tbl('scan_sessions')} s WHERE s.campaign_id = c.id) AS scans,
              (SELECT COUNT(*)::int FROM ${tbl('claims')} x WHERE x.campaign_id = c.id AND x.status <> 'VOID') AS claims,
              (SELECT COUNT(*)::int FROM ${tbl('claims')} x WHERE x.campaign_id = c.id AND x.status = 'REDEEMED') AS redeemed
         FROM ${tbl('campaigns')} c
        WHERE $1::uuid IS NULL OR c.id = $1`,
      [id ?? null],
    );
    return new Map(rows.map(({ id: key, ...s }) => [key, s]));
  }
}

const emptyStats: CampaignStats = { batches: 0, scans: 0, claims: 0, redeemed: 0 };

function assertRange(startsAt: Date, endsAt: Date) {
  if (endsAt <= startsAt) throw new BadRequestException('End date must be after the start date');
}
