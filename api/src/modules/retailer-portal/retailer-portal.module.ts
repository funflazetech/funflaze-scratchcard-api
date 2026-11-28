import { Body, Controller, Get, HttpCode, Module, Post, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { signSession } from '../../common/crypto';
import { isProd } from '../../config/env';
import type { Retailer } from '../../database/entities';
import { OtpModule } from '../otp/otp.module';
import { CurrentRetailer, RETAILER_AUDIENCE, RETAILER_COOKIE, RetailerAuthGuard } from './retailer-auth.guard';
import { LookupClaimDto, RedeemClaimDto, SendLoginOtpDto, VerifyLoginOtpDto } from './retailer-portal.dto';
import { RetailerPortalService } from './retailer-portal.service';

const SESSION_SECONDS = 7 * 24 * 60 * 60;
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, secure: isProd, path: '/' };

@ApiTags('retailer portal')
@Controller('retailer')
export class RetailerPortalController {
  constructor(private readonly service: RetailerPortalService) {}

  @Post('auth/otp/send')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async sendOtp(@Body() dto: SendLoginOtpDto) {
    await this.service.sendLoginOtp(dto.phone);
    return { sent: true, message: 'If this number belongs to an approved shop, an OTP has been sent.' };
  }

  @Post('auth/otp/verify')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async verifyOtp(@Body() dto: VerifyLoginOtpDto, @Res({ passthrough: true }) res: Response) {
    const retailer = await this.service.verifyLogin(dto.phone, dto.code);
    res.cookie(RETAILER_COOKIE, signSession(retailer.id, RETAILER_AUDIENCE, SESSION_SECONDS), {
      ...cookieOptions,
      maxAge: SESSION_SECONDS * 1000,
    });
    return this.service.me(retailer);
  }

  @Post('auth/logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(RETAILER_COOKIE, cookieOptions);
    return { ok: true };
  }

  @Get('me')
  @UseGuards(RetailerAuthGuard)
  me(@CurrentRetailer() retailer: Retailer) {
    return this.service.me(retailer);
  }

  @Get('products')
  @UseGuards(RetailerAuthGuard)
  products() {
    return this.service.products();
  }

  @Post('claims/lookup')
  @HttpCode(200)
  @UseGuards(RetailerAuthGuard)
  lookup(@CurrentRetailer() retailer: Retailer, @Body() dto: LookupClaimDto) {
    return this.service.lookup(retailer, dto.code);
  }

  @Post('claims/redeem')
  @HttpCode(200)
  @UseGuards(RetailerAuthGuard)
  redeem(@CurrentRetailer() retailer: Retailer, @Body() dto: RedeemClaimDto) {
    return this.service.redeem(retailer, dto.code, dto.productId);
  }
}

@Module({
  imports: [OtpModule],
  controllers: [RetailerPortalController],
  providers: [RetailerPortalService, RetailerAuthGuard],
})
export class RetailerPortalModule {}
