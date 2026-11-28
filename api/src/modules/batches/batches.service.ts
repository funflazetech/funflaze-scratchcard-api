import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { Campaign, CardBatch, CardBatchRetailer, Product, Retailer } from '../../database/entities';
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
      relations: { product: true, campaign: true },
      order: { createdAt: 'DESC' },
    });
    return this.withDetails(batches);
  }

  async get(id: string) {
    const batch = await this.ds.getRepository(CardBatch).findOne({ where: { id }, relations: { product: true, campaign: true } });
    if (!batch) throw new NotFoundException('Card batch not found');
    const [item] = await this.withDetails([batch]);
    return item;
  }

  async create(dto: CreateBatchDto) {
    const isLuck = dto.kind === 'BETTER_LUCK';
    const allocation = dto.pool === 'DEDICATED' ? (dto.allocation ?? 'SHARED') : 'SHARED';

    if (dto.validTo <= dto.validFrom) throw new BadRequestException('"Valid until" must be after "Valid from"');
    if (dto.quantity === null && !isLuck) throw new BadRequestException('Only "Better luck" cards can be unlimited');
    if (dto.pool === 'GENERAL' && dto.retailerIds.length) throw new BadRequestException('General pool cards cannot target specific retailers');
    if (dto.pool === 'DEDICATED' && dto.retailerIds.length === 0) throw new BadRequestException('Pick at least one retailer for dedicated cards');
    if (allocation === 'PER_RETAILER' && dto.quantity === null) throw new BadRequestException('Per-retailer stock needs a quantity');

    const id = await this.ds.transaction(async (m) => {
      const campaign = await m.findOneBy(Campaign, { id: dto.campaignId });
      if (!campaign) throw new NotFoundException('Campaign not found');
      if (campaign.status === 'ENDED') throw new ConflictException('Cannot add cards to an ended campaign');

      if (dto.productId && !(await m.existsBy(Product, { id: dto.productId }))) throw new NotFoundException('Item not found');

      if (dto.retailerIds.length) {
        const found = await m.find(Retailer, { where: { id: In(dto.retailerIds) }, select: { id: true, status: true, shopName: true } });
        if (found.length !== dto.retailerIds.length) throw new NotFoundException('One or more retailers were not found');
        const notApproved = found.filter((r) => r.status !== 'APPROVED');
        if (notApproved.length) {
          throw new ConflictException(`Only approved retailers can get dedicated cards: ${notApproved.map((r) => r.shopName).join(', ')}`);
        }
      }

      const batch = await m.save(
        m.create(CardBatch, {
          campaignId: dto.campaignId,
          name: dto.name,
          pool: dto.pool,
          kind: dto.kind,
          rewardText: dto.rewardText,
          terms: dto.terms ?? '',
          costPerCard: isLuck ? 0 : dto.costPerCard,
          quantity: dto.quantity,
          weight: dto.weight,
          validityHours: dto.validityHours,
          validFrom: dto.validFrom,
          validTo: dto.validTo,
          allocation,
          cities: dto.cities,
          retailerTypes: dto.retailerTypes,
          productId: dto.productId ?? null,
          status: 'ACTIVE',
        }),
      );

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
    });
    return this.get(id);
  }

  async update(id: string, dto: UpdateBatchDto) {
    const repo = this.ds.getRepository(CardBatch);
    const batch = await repo.findOneBy({ id });
    if (!batch) throw new NotFoundException('Card batch not found');
    if (dto.validTo && dto.validTo <= batch.validFrom) throw new BadRequestException('"Valid until" must be after "Valid from"');
    await repo.save(Object.assign(batch, dto));
    return this.get(id);
  }

  private async withDetails(batches: CardBatch[]) {
    const ids = batches.map((b) => b.id);
    const [stock, targets] = await Promise.all([
      this.stock.forBatches(ids),
      ids.length
        ? this.ds.getRepository(CardBatchRetailer).find({
            where: { batchId: In(ids) },
            relations: { retailer: true },
          })
        : Promise.resolve([]),
    ]);
    return batches.map((b) => ({
      ...b,
      campaign: b.campaign ? { id: b.campaign.id, name: b.campaign.name, status: b.campaign.status } : null,
      product: b.product ? { id: b.product.id, itemCode: b.product.itemCode, name: b.product.name } : null,
      retailers: targets
        .filter((t) => t.batchId === b.id)
        .map((t) => ({ id: t.retailerId, shopName: t.retailer.shopName, quantity: t.quantity })),
      stock: stock.get(b.id)!,
    }));
  }
}
