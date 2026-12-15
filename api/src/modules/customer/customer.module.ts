import { Body, Controller, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { BatchesModule } from '../batches/batches.module';
import { SendClaimOtpDto, SessionEventDto, VerifyClaimOtpDto, WinnerDetailsDto } from './customer.dto';
import { CustomerService } from './customer.service';
import { clearCustomerCookie, customerIdFrom, setCustomerCookie } from './customer-session';
import { DrawService } from './draw.service';

@ApiTags('customer (public)')
@Controller()
export class CustomerController {
  constructor(private readonly service: CustomerService) {}

  @Get('q/:token/resolve')
  resolve(@Param('token') token: string) {
    return this.service.resolve(token);
  }

  @Post('q/:token/sessions')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  startSession(@Param('token') token: string, @Req() req: Request) {
    return this.service.startSession(token, req.ip, req.headers['user-agent'], customerIdFrom(req.headers.cookie));
  }

  @Get('customer/me')
  me(@Req() req: Request) {
    return this.service.me(this.signedIn(req));
  }

  @Get('customer/rewards')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  rewards(@Req() req: Request) {
    return this.service.rewards(this.signedIn(req));
  }

  @Post('customer/logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    clearCustomerCookie(res);
    return { ok: true };
  }

  private signedIn(req: Request) {
    const id = customerIdFrom(req.headers.cookie);
    if (!id) throw new UnauthorizedException('Please verify your mobile number');
    return id;
  }

  @Get('claims/:redeemToken')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  voucher(@Param('redeemToken') redeemToken: string) {
    return this.service.voucherByToken(redeemToken);
  }

  @Post('claims/:redeemToken/details')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  winnerDetails(@Param('redeemToken') redeemToken: string, @Body() dto: WinnerDetailsDto) {
    return this.service.submitWinnerDetails(redeemToken, dto);
  }

  @Post('sessions/:id/events')
  @HttpCode(200)
  event(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SessionEventDto) {
    return this.service.recordEvent(id, dto);
  }

  @Post('sessions/:id/draw')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  draw(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.draw(id);
  }

  @Post('sessions/:id/otp/send')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  sendOtp(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SendClaimOtpDto) {
    return this.service.sendOtp(id, dto.phone);
  }

  @Post('sessions/:id/otp/verify')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async verifyOtp(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VerifyClaimOtpDto, @Res({ passthrough: true }) res: Response) {
    const { customerId, result } = await this.service.verifyOtp(id, dto.phone, dto.code);
    setCustomerCookie(res, customerId);
    return result;
  }
}

@Module({
  imports: [BatchesModule],
  controllers: [CustomerController],
  providers: [CustomerService, DrawService],
})
export class CustomerModule {}
