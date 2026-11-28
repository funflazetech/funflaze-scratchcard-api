import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, Length, Matches } from 'class-validator';
import { CITIES, RETAILER_STATUSES, RETAILER_TYPES, type City, type RetailerStatus, type RetailerType } from '../../common/enums';
import { PageQuery, blankToNull } from '../../common/http';
import { normalizeIndianPhone } from '../../common/phone';

const upper = ({ value }: { value: unknown }) => {
  const v = blankToNull({ value });
  return typeof v === 'string' ? v.toUpperCase() : v;
};

export class CreateRetailerDto {
  @IsString()
  @Length(2, 160)
  shopName: string;

  @IsString()
  @Length(2, 120)
  ownerName: string;

  @Transform(({ value }) => normalizeIndianPhone(value) ?? value)
  @Matches(/^\+91[6-9]\d{9}$/, { message: 'phone must be a valid 10-digit Indian mobile number' })
  phone: string;

  @IsOptional()
  @Transform(blankToNull)
  @IsEmail()
  email?: string | null;

  @IsString()
  @Length(3, 300)
  address: string;

  @IsIn(CITIES)
  city: City;

  @Matches(/^[1-9]\d{5}$/, { message: 'pincode must be 6 digits' })
  pincode: string;

  @IsIn(RETAILER_TYPES)
  type: RetailerType;

  @IsOptional()
  @Transform(upper)
  @Matches(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, { message: 'GST number is not valid (e.g. 23ABCDE1234F1Z5)' })
  gst?: string | null;

  @IsOptional()
  @Transform(upper)
  @Matches(/^[A-Z]{5}\d{4}[A-Z]$/, { message: 'PAN is not valid (e.g. ABCDE1234F)' })
  pan?: string | null;

  @IsOptional()
  @Transform(blankToNull)
  @Matches(/^[\w.-]{2,256}@[a-zA-Z]{2,64}$/, { message: 'UPI ID is not valid (e.g. shopname@upi)' })
  upiId?: string | null;
}

export class UpdateRetailerDto extends PartialType(CreateRetailerDto) {}

export class RejectRetailerDto {
  @IsString()
  @Length(3, 500)
  reason: string;
}

export class RetailerQuery extends PageQuery {
  @IsOptional()
  @IsIn(RETAILER_STATUSES)
  status?: RetailerStatus;

  @IsOptional()
  @IsIn(CITIES)
  city?: City;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  q?: string;
}
