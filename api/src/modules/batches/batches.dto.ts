import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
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
} from 'class-validator';
import {
  BATCH_ALLOCATIONS,
  BATCH_STATUSES,
  CARD_KINDS,
  CARD_POOLS,
  CITIES,
  RETAILER_TYPES,
  type BatchAllocation,
  type BatchStatus,
  type CardKind,
  type CardPool,
  type City,
  type RetailerType,
} from '../../common/enums';
import { blankToNull } from '../../common/http';

export class CreateBatchDto {
  @IsUUID()
  campaignId: string;

  @IsString()
  @Length(2, 120)
  name: string;

  @IsIn(CARD_POOLS)
  pool: CardPool;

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

  @Type(() => Date)
  @IsDate()
  validFrom: Date;

  @Type(() => Date)
  @IsDate()
  validTo: Date;

  @IsOptional()
  @IsIn(BATCH_ALLOCATIONS)
  allocation?: BatchAllocation;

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
}

export class UpdateBatchDto {
  @IsOptional()
  @IsString()
  @Length(2, 120)
  name?: string;

  @IsOptional()
  @IsIn(BATCH_STATUSES)
  status?: BatchStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  weight?: number;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  terms?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  validTo?: Date;
}

export class BatchQuery {
  @IsOptional()
  @IsIn(CARD_POOLS)
  pool?: CardPool;

  @IsOptional()
  @IsIn(CARD_KINDS)
  kind?: CardKind;

  @IsOptional()
  @IsIn(BATCH_STATUSES)
  status?: BatchStatus;

  @IsOptional()
  @IsUUID()
  campaignId?: string;
}
