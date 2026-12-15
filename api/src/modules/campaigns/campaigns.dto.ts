import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { CLAIM_RULES, type ClaimRule } from '../../common/enums';

export class CreateCampaignDto {
  @IsString()
  @Length(2, 120)
  name: string;

  @Type(() => Date)
  @IsDate()
  startsAt: Date;

  @Type(() => Date)
  @IsDate()
  endsAt: Date;

  @IsOptional()
  @IsIn(CLAIM_RULES)
  claimRule?: ClaimRule;

  @IsOptional()
  @IsInt()
  @Min(0)
  budget?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  cardsPerDay?: number;
}

export class UpdateCampaignDto extends PartialType(CreateCampaignDto) {}
