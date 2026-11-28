import { type CanActivate, createParamDecorator, type ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Request } from 'express';
import { DataSource } from 'typeorm';
import { readCookie, verifySession } from '../../common/crypto';
import { Retailer } from '../../database/entities';

export const RETAILER_COOKIE = 'ff_retailer';
export const RETAILER_AUDIENCE = 'retailer';

type RetailerRequest = Request & { retailer?: Retailer };

@Injectable()
export class RetailerAuthGuard implements CanActivate {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<RetailerRequest>();
    const retailerId = verifySession(readCookie(req.headers.cookie, RETAILER_COOKIE), RETAILER_AUDIENCE);
    if (!retailerId) throw new UnauthorizedException('Please log in');

    const retailer = await this.ds.getRepository(Retailer).findOneBy({ id: retailerId });
    if (!retailer || retailer.status !== 'APPROVED') throw new UnauthorizedException('Your shop is not active. Contact FunFlaze support.');
    req.retailer = retailer;
    return true;
  }
}

export const CurrentRetailer = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<RetailerRequest>().retailer!,
);
