import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';
import { normalizeIndianPhone } from '../../common/phone';

const PHONE = /^\+91[6-9]\d{9}$/;
const PHONE_MESSAGE = 'Enter a valid 10-digit mobile number';

export const CLIENT_EVENTS = ['CARD_SCRATCHED', 'HOW_TO_PLAY_OPENED'] as const;

export class SessionEventDto {
  @IsIn(CLIENT_EVENTS)
  type: (typeof CLIENT_EVENTS)[number];

  @IsOptional()
  @IsString()
  @Length(1, 40)
  itemCode?: string;
}

export class SendClaimOtpDto {
  @Transform(({ value }) => normalizeIndianPhone(value) ?? value)
  @Matches(PHONE, { message: PHONE_MESSAGE })
  phone: string;
}

export class WinnerDetailsDto {
  /** Printed on the card inside the product box, e.g. FS-7K2Q9M. Optional only when editing details later. */
  @IsOptional()
  @IsString()
  @Length(6, 24)
  boxCode?: string;

  @IsString()
  @Length(2, 120)
  fullName: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail({}, { message: 'Enter a valid email address' })
  @Length(5, 254)
  email: string;

  @IsString()
  @Length(10, 16)
  altPhone: string;

  @IsString()
  @Length(5, 300)
  addressLine: string;

  @IsString()
  @Length(2, 80)
  city: string;

  @IsString()
  @Length(2, 80)
  state: string;

  @Matches(/^[1-9]\d{5}$/, { message: 'Pincode must be 6 digits' })
  pincode: string;

  @IsOptional()
  @IsUUID()
  gameProductId?: string;
}

export class VerifyClaimOtpDto extends SendClaimOtpDto {
  @Matches(/^\d{6}$/, { message: 'OTP must be 6 digits' })
  code: string;
}
