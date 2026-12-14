import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, type EntityManager } from 'typeorm';
import type { CardKind } from '../../common/enums';
import { defaultRewardText } from '../../common/rewards';
import { Campaign, CardBatch, CardBatchProduct, CardBatchRetailer, Prize, Product, Retailer } from '../../database/entities';
import type { BatchQuery, CreateBatchDto, UpdateBatchDto } from './batches.dto';
import { StockService } from './stock.service';

@Injectable()
export class BatchesService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly stock: StockService,
  ) {}

  async list(query: BatchQuery) {
    const batches = await this.ds.getRepository(CardBatch).find({
      where: { pool: query.pool, kind: query.kind, status: query.status, campaignId: query.campaignId },
      relations: { prize: true, campaign: true, set: true },
      order: { createdAt: 'DESC', setPosition: 'ASC' },
    });
    return this.withDetails(batches);
  }

  async get(id: string) {
    const batch = await this.ds.getRepository(CardBatch).findOne({ where: { id }, relations: { prize: true, campaign: true, set: true } });
    if (!batch) throw new NotFoundException('Card batch not found');
    const [item] = await this.withDetails([batch]);
    return item;
  }

  async create(dto: CreateBatchDto) {
    validateBatch(dto);
    const id = await this.ds.transaction(async (m) => {
      await this.checkCampaign(m, dto.campaignId);
      await this.checkRetailers(m, dto.retailerIds);
      return this.insert(m, dto, null);
    });
    return this.get(id);
  }

  async checkCampaign(m: EntityManager, campaignId: string) {
    const campaign = await m.findOneBy(Campaign, { id: campaignId });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (campaign.status === 'ENDED') throw new ConflictException('Cannot add cards to an ended campaign');
    return campaign;
  }

  /** Inserts one validated batch inside the caller's transaction (campaign and retailers already checked). */
  async insert(m: EntityManager, dto: CreateBatchDto, setId: string | null, setPosition: number | null = null) {
    const allocation = dto.pool === 'DEDICATED' ? (dto.allocation ?? 'SHARED') : 'SHARED';
    const gameIds = dto.kind === 'FREE_GAME' ? (dto.gameProductIds ?? []) : [];
    const prize = await this.checkPrize(m, dto);
    await this.checkGames(m, gameIds);

    const rewardText = dto.rewardText || defaultRewardText({ kind: dto.kind, discountValue: null, prize });
    const batch = await m.save(
      m.create(CardBatch, {
        campaignId: dto.campaignId,
        setId,
        setPosition,
        name: setId ? `${dto.name} · ${rewardText}`.slice(0, 120) : dto.name,
        pool: dto.pool,
        kind: dto.kind,
        rewardText,
        terms: dto.terms ?? '',
        quantity: dto.quantity,
        weight: dto.weight,
        validityHours: dto.validityHours,
        validFrom: dto.validFrom,
        validTo: dto.validTo,
        allocation,
        cities: dto.cities,
        retailerTypes: dto.retailerTypes,
        discountValue: null,
        minOrderAmount: null,
        maxDiscountAmount: null,
        prizeId: prize?.id ?? null,
        status: 'ACTIVE',
      }),
    );

    if (gameIds.length) await m.insert(CardBatchProduct, gameIds.map((productId) => ({ batchId: batch.id, productId })));
    if (dto.retailerIds.length) {
      await m.insert(
        CardBatchRetailer,
        dto.retailerIds.map((retailerId) => ({
          batchId: batch.id,
          retailerId,
          quantity: allocation === 'PER_RETAILER' ? dto.quantity : null,
        })),
      );
    }
    return batch.id;
  }

  async update(id: string, dto: UpdateBatchDto) {
    const repo = this.ds.getRepository(CardBatch);
    const batch = await repo.findOneBy({ id });
    if (!batch) throw new NotFoundException('Card batch not found');
    if (dto.status === 'ACTIVE' && RETIRED_KINDS.includes(batch.kind)) throw new ConflictException('Bill discount cards are retired and cannot be resumed');
    if (dto.validTo && dto.validTo <= batch.validFrom) throw new BadRequestException('"Valid until" must be after "Valid from"');
    await repo.save(Object.assign(batch, dto));
    return this.get(id);
  }

  private async checkPrize(m: EntityManager, dto: CreateBatchDto) {
    if (dto.kind !== 'PRIZE' && dto.kind !== 'E_VOUCHER') return null;
    const prize = await m.findOneBy(Prize, { id: dto.prizeId! });
    if (!prize) throw new NotFoundException('Prize not found');
    if (!prize.active) throw new ConflictException(`${prize.name} is hidden. Show it on the Prizes page first.`);
    const expected = dto.kind === 'PRIZE' ? 'PHYSICAL' : 'E_VOUCHER';
    if (prize.type !== expected) {
      throw new BadRequestException(dto.kind === 'PRIZE' ? 'Choose a physical prize' : 'Choose an Amazon/Flipkart style e-voucher');
    }
    return prize;
  }

  private async checkGames(m: EntityManager, ids: string[]) {
    if (!ids.length) return;
    const found = await m.countBy(Product, { id: In(ids), active: true });
    if (found !== ids.length) throw new BadRequestException('One or more free games were not found or are hidden');
  }

  async checkRetailers(m: EntityManager, ids: string[]) {
    if (!ids.length) return;
    const found = await m.find(Retailer, { where: { id: In(ids) }, select: { id: true, status: true, shopName: true } });
    if (found.length !== ids.length) throw new NotFoundException('One or more retailers were not found');
    const notApproved = found.filter((r) => r.status !== 'APPROVED');
    if (notApproved.length) {
      throw new ConflictException(`Only approved retailers can get dedicated cards: ${notApproved.map((r) => r.shopName).join(', ')}`);
    }
  }

  async withDetails(batches: CardBatch[]) {
    const ids = batches.map((b) => b.id);
    const [stock, targets, games] = await Promise.all([
      this.stock.forBatches(ids),
      ids.length ? this.ds.getRepository(CardBatchRetailer).find({ where: { batchId: In(ids) }, relations: { retailer: true } }) : [],
      ids.length ? this.ds.getRepository(CardBatchProduct).find({ where: { batchId: In(ids) }, relations: { product: true } }) : [],
    ]);
    return batches.map((b) => ({
      ...b,
      set: b.set ? { id: b.set.id, name: b.set.name } : null,
      campaign: b.campaign ? { id: b.campaign.id, name: b.campaign.name, status: b.campaign.status } : null,
      prize: b.prize ? { id: b.prize.id, name: b.prize.name, type: b.prize.type, faceValue: b.prize.faceValue } : null,
      games: games
        .filter((g) => g.batchId === b.id)
        .map((g) => ({ id: g.productId, itemCode: g.product.itemCode, name: g.product.name })),
      retailers: targets
        .filter((t) => t.batchId === b.id)
        .map((t) => ({ id: t.retailerId, shopName: t.retailer.shopName, quantity: t.quantity })),
      stock: stock.get(b.id)!,
    }));
  }
}

const RETIRED_KINDS: CardKind[] = ['PERCENT_OFF', 'AMOUNT_OFF'];

export function validateBatch(dto: CreateBatchDto) {
  if (RETIRED_KINDS.includes(dto.kind)) {
    throw new BadRequestException('Bill discount cards are no longer offered. Use a prize, voucher or free game.');
  }
  const isLuck = dto.kind === 'BETTER_LUCK';
  const allocation = dto.pool === 'DEDICATED' ? (dto.allocation ?? 'SHARED') : 'SHARED';
  if (dto.validTo <= dto.validFrom) throw new BadRequestException('"Valid until" must be after "Valid from"');
  if (dto.quantity === null && !isLuck) throw new BadRequestException('Only "Better luck" cards can be unlimited');
  if (dto.pool === 'GENERAL' && dto.retailerIds.length) throw new BadRequestException('General pool cards cannot target specific retailers');
  if (dto.pool === 'DEDICATED' && dto.retailerIds.length === 0) throw new BadRequestException('Pick at least one retailer for dedicated cards');
  if (allocation === 'PER_RETAILER' && dto.quantity === null) throw new BadRequestException('Per-retailer stock needs a quantity');
  if (dto.kind === 'FREE_GAME' && !dto.gameProductIds?.length) throw new BadRequestException('Choose at least one free game');
  if ((dto.kind === 'PRIZE' || dto.kind === 'E_VOUCHER') && !dto.prizeId) throw new BadRequestException('Choose the prize');
}
