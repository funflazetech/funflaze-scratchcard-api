import { Body, Controller, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { BatchesModule } from '../batches/batches.module';
import { SendClaimOtpDto, SessionEventDto, VerifyClaimOtpDto, WinnerDetailsDto } from './customer.dto';
import { CustomerService } from './customer.service';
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
    return this.service.startSession(token, req.ip, req.headers['user-agent']);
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
  verifyOtp(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VerifyClaimOtpDto) {
    return this.service.verifyOtp(id, dto.phone, dto.code);
  }
}

@Module({
  imports: [BatchesModule],
  controllers: [CustomerController],
  providers: [CustomerService, DrawService],
})
export class CustomerModule {}
