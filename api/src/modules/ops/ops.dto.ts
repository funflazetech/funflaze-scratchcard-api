import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { CLAIM_STATUSES, type ClaimStatus } from '../../common/enums';
import { PageQuery, blankToNull } from '../../common/http';

export class ClaimQuery extends PageQuery {
  @IsOptional()
  @IsIn(CLAIM_STATUSES)
  status?: ClaimStatus;

  @IsOptional()
  @IsUUID()
  retailerId?: string;

  @IsOptional()
  @IsString()
  @Length(1, 40)
  q?: string;
}

export class CustomerQuery extends PageQuery {
  @IsOptional()
  @IsString()
  @Length(1, 20)
  q?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  blocked?: boolean;
}

export class BlockCustomerDto {
  @IsBoolean()
  blocked: boolean;

  @IsOptional()
  @Transform(blankToNull)
  @IsString()
  @Length(2, 300)
  reason?: string | null;
}
