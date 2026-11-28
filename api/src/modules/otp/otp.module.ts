import { HttpException, HttpStatus, Injectable, Logger, Module } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomInt } from 'node:crypto';
import { DataSource, IsNull, MoreThan } from 'typeorm';
import { hmac, safeEqual } from '../../common/crypto';
import { env } from '../../config/env';
import { AuthOtp, type OtpPurpose } from '../../database/entities';

const TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_WINDOW = 3;
const SEND_WINDOW_MS = 10 * 60_000;

@Injectable()
export class OtpService {
  private readonly logger = new Logger('OTP');

  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async send(purpose: OtpPurpose, phone: string) {
    const repo = this.ds.getRepository(AuthOtp);
    const recent = await repo.countBy({ purpose, phone, createdAt: MoreThan(new Date(Date.now() - SEND_WINDOW_MS)) });
    if (recent >= MAX_SENDS_PER_WINDOW) {
      throw new HttpException('Too many OTP requests. Try again in a few minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = env.OTP_MODE === 'dev' ? env.DEV_OTP : String(randomInt(0, 1_000_000)).padStart(6, '0');
    await repo.save(repo.create({ purpose, phone, codeHash: hmac(`otp:${purpose}:${phone}`, code), expiresAt: new Date(Date.now() + TTL_MS) }));

    if (env.OTP_MODE === 'dev') this.logger.log(`[dev] ${purpose} OTP for ${phone}: ${code}`);
  }

  async verify(purpose: OtpPurpose, phone: string, code: string) {
    const repo = this.ds.getRepository(AuthOtp);
    const otp = await repo.findOne({
      where: { purpose, phone, consumedAt: IsNull(), expiresAt: MoreThan(new Date()) },
      order: { createdAt: 'DESC' },
    });
    if (!otp || otp.attempts >= MAX_ATTEMPTS) {
      throw new HttpException('OTP expired or too many attempts. Request a new OTP.', HttpStatus.UNAUTHORIZED);
    }
    if (!safeEqual(otp.codeHash, hmac(`otp:${purpose}:${phone}`, code))) {
      await repo.increment({ id: otp.id }, 'attempts', 1);
      throw new HttpException('Wrong OTP. Please try again.', HttpStatus.UNAUTHORIZED);
    }
    await repo.update({ id: otp.id }, { consumedAt: new Date() });
  }
}

@Module({ providers: [OtpService], exports: [OtpService] })
export class OtpModule {}
