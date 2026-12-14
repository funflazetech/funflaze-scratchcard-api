import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';
import { normalizeIndianPhone } from '../../common/phone';

const phone = () => Transform(({ value }) => normalizeIndianPhone(value) ?? value);
const PHONE = /^\+91[6-9]\d{9}$/;
const PHONE_MESSAGE = 'Enter a valid 10-digit mobile number';

export class SendLoginOtpDto {
  @phone()
  @Matches(PHONE, { message: PHONE_MESSAGE })
  phone: string;
}

export class VerifyLoginOtpDto extends SendLoginOtpDto {
  @Matches(/^\d{6}$/, { message: 'OTP must be 6 digits' })
  code: string;
}
