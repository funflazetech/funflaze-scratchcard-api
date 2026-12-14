import { Perm } from '../admin-auth/admin-auth.guard';
import { Body, Controller, Get, HttpException, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDate,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { DataSource, In, Not } from 'typeorm';
import {
  BATCH_ALLOCATIONS,
  CARD_KINDS,
  CARD_POOLS,
  CITIES,
  RETAILER_TYPES,
  type BatchAllocation,
  type CardKind,
  type CardPool,
  type City,
  type RetailerType,
} from '../../common/enums';
import { blankToNull, tbl } from '../../common/http';
import { CardBatch, CardSet, Retailer } from '../../database/entities';
import type { CreateBatchDto } from './batches.dto';
import { BatchesService, validateBatch } from './batches.service';
import { eligibleBatches } from './eligibility';
import { StockService } from './stock.service';

export class CardSetRowDto {
  @IsIn(CARD_KINDS)
  kind: CardKind;

  @IsOptional()
  @Transform(blankToNull)
  @IsString()
  @Length(1, 120)
  rewardText?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100_000)
  discountValue?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  minOrderAmount?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  maxDiscountAmount?: number | null;

  @IsOptional()
  @Transform(blankToNull)
  @IsUUID()
  prizeId?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(50)
  @IsUUID('all', { each: true })
  gameProductIds?: string[];

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  terms?: string;

  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(1)
  quantity: number | null;

  @IsInt()
  @Min(1)
  @Max(1000)
  weight: number;

  @IsInt()
  @Min(1)
  @Max(24 * 90)
  validityHours: number;
}

export class CreateCardSetDto {
  @IsUUID()
  campaignId: string;

  @IsString()
  @Length(2, 80)
  name: string;

  @IsIn(CARD_POOLS)
  pool: CardPool;

  @IsOptional()
  @IsIn(BATCH_ALLOCATIONS)
  allocation?: BatchAllocation;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  terms?: string;

  @Type(() => Date)
  @IsDate()
  validFrom: Date;

  @Type(() => Date)
  @IsDate()
  validTo: Date;

  @IsArray()
  @ArrayUnique()
  @IsIn(CITIES, { each: true })
  cities: City[];

  @IsArray()
  @ArrayUnique()
  @IsIn(RETAILER_TYPES, { each: true })
  retailerTypes: RetailerType[];

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(500)
  @IsUUID('all', { each: true })
  retailerIds: string[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CardSetRowDto)
  cards: CardSetRowDto[];
}

export class UpdateCardSetDto {
  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;

  @IsOptional()
  @IsIn(['ACTIVE', 'PAUSED'])
  status?: 'ACTIVE' | 'PAUSED';
}

export class DrawPreviewQuery {
  @IsUUID()
  campaignId: string;

  @IsUUID()
  retailerId: string;
}

@Injectable()
export class CardSetsService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly batches: BatchesService,
    private readonly stock: StockService,
  ) {}

  async create(dto: CreateCardSetDto) {
    const { cards, ...shared } = dto;
    const rows: CreateBatchDto[] = cards.map((card) => ({ ...shared, ...card, terms: card.terms ?? shared.terms ?? '' }));
    rows.forEach((row, i) => {
      try {
        validateBatch(row);
      } catch (e) {
        throw relabel(i, e);
      }
    });

    const id = await this.ds.transaction(async (m) => {
      await this.batches.checkCampaign(m, dto.campaignId);
      await this.batches.checkRetailers(m, dto.retailerIds);
      const set = await m.save(m.create(CardSet, { campaignId: dto.campaignId, name: dto.name }));
      for (const [i, row] of rows.entries()) {
        await this.batches.insert(m, row, set.id, i).catch((e) => Promise.reject(relabel(i, e)));
      }
      return set.id;
    });
    return this.get(id);
  }

  async get(id: string) {
    const set = await this.ds.getRepository(CardSet).findOne({ where: { id }, relations: { campaign: true } });
    if (!set) throw new NotFoundException('Card set not found');
    const batches = await this.ds.getRepository(CardBatch).find({
      where: { setId: id },
      relations: { prize: true, campaign: true, set: true },
      order: { setPosition: 'ASC' },
    });
    return {
      id: set.id,
      name: set.name,
      campaign: { id: set.campaign.id, name: set.campaign.name, status: set.campaign.status },
      createdAt: set.createdAt,
      batches: await this.batches.withDetails(batches),
    };
  }

  async update(id: string, dto: UpdateCardSetDto) {
    const repo = this.ds.getRepository(CardSet);
    const set = await repo.findOneBy({ id });
    if (!set) throw new NotFoundException('Card set not found');
    await this.ds.transaction(async (m) => {
      if (dto.name && dto.name !== set.name) {
        await m.update(CardSet, { id }, { name: dto.name });
        await m.query(
          `UPDATE ${tbl('card_batches')}
              SET name = left($2 || substr(name, length($3) + 1), 120)
            WHERE set_id = $1 AND starts_with(name, $3 || ' · ')`,
          [id, dto.name, set.name],
        );
      }
      if (dto.status) {
        await m.update(CardBatch, { setId: id, status: In(['ACTIVE', 'PAUSED']), kind: Not(In(['PERCENT_OFF', 'AMOUNT_OFF'])) }, { status: dto.status });
      }
    });
    return this.get(id);
  }

  /** What a shop's customers can win right now, so the set form can show real chances. */
  async drawPreview(query: DrawPreviewQuery) {
    const retailer = await this.ds.getRepository(Retailer).findOneBy({ id: query.retailerId });
    if (!retailer) throw new NotFoundException('Retailer not found');
    const batches = await eligibleBatches(this.ds.manager, retailer, query.campaignId);
    const stock = await this.stock.forBatches(
      batches.map((b) => b.id),
      retailer.id,
    );
    const sets = new Map(
      (await this.ds.getRepository(CardSet).findBy({ id: In(batches.flatMap((b) => (b.setId ? [b.setId] : []))) })).map((s) => [s.id, s.name]),
    );
    return {
      retailer: { id: retailer.id, shopName: retailer.shopName, city: retailer.city, type: retailer.type },
      batches: batches.map((b) => ({
        id: b.id,
        name: b.name,
        kind: b.kind,
        pool: b.pool,
        rewardText: b.rewardText,
        weight: b.weight,
        setName: b.setId ? (sets.get(b.setId) ?? null) : null,
        remaining: stock.get(b.id)?.remaining ?? null,
      })),
    };
  }
}

/** Prefix an error with the card row it came from ("Card 3: …"). */
function relabel(index: number, e: unknown) {
  return e instanceof HttpException ? new HttpException(`Card ${index + 1}: ${e.message}`, e.getStatus()) : e;
}

@ApiTags('admin · card sets')
@Perm('cards')
@Controller('admin/card-sets')
export class CardSetsController {
  constructor(private readonly service: CardSetsService) {}

  @Get('draw-preview')
  drawPreview(@Query() query: DrawPreviewQuery) {
    return this.service.drawPreview(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.get(id);
  }

  @Post()
  create(@Body() dto: CreateCardSetDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCardSetDto) {
    return this.service.update(id, dto);
  }
}
