import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';
import { QR_STATUSES, type QrStatus } from '../../common/enums';
import { PageQuery, blankToNull } from '../../common/http';

export class GenerateQrDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  quantity: number;

  @IsOptional()
  @IsUUID()
  campaignId?: string | null;

  @IsOptional()
  @Transform(blankToNull)
  @IsString()
  @Length(1, 200)
  note?: string | null;
}

export class QrQuery extends PageQuery {
  @IsOptional()
  @IsIn(QR_STATUSES)
  status?: QrStatus;

  @IsOptional()
  @IsUUID()
  batchId?: string;

  @IsOptional()
  @IsString()
  @Length(1, 60)
  q?: string;
}

export class AssignQrDto {
  @IsString()
  @Length(4, 300)
  code: string;

  @IsUUID()
  retailerId: string;
}
