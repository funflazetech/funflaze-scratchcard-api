import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, IsNull, type EntityManager } from 'typeorm';
import { qrUrl } from '../../common/http';
import { Claim, Product, QrAssignment, Retailer, ScanEvent } from '../../database/entities';
import { OtpService } from '../otp/otp.module';

const maskPhone = (phone: string) => `${phone.slice(3, 5)}XXXXXX${phone.slice(-2)}`;

export function parseClaimInput(input: string): { redeemToken: string } | { code: string } | null {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/\/redeem\/([A-Za-z0-9_-]{16,64})/);
  if (fromUrl) return { redeemToken: fromUrl[1] };

  const compact = trimmed.toUpperCase().replace(/[\s-]/g, '');
  if (/^FZ[0-9A-Z]{8}$/.test(compact)) {
    const body = compact.slice(2).replace(/[IL]/g, '1').replace(/O/g, '0');
    return { code: `FZ-${body.slice(0, 4)}-${body.slice(4)}` };
  }
  if (/^[A-Za-z0-9_-]{32}$/.test(trimmed)) return { redeemToken: trimmed };
  return null;
}

@Injectable()
export class RetailerPortalService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly otp: OtpService,
  ) {}

  async sendLoginOtp(phone: string) {
    const retailer = await this.ds.getRepository(Retailer).findOneBy({ phone });
    if (retailer?.status === 'APPROVED') await this.otp.send('RETAILER_LOGIN', phone);
  }

  async verifyLogin(phone: string, code: string) {
    const retailer = await this.ds.getRepository(Retailer).findOneBy({ phone });
    if (!retailer || retailer.status !== 'APPROVED') throw new UnauthorizedException('Wrong OTP. Please try again.');
    await this.otp.verify('RETAILER_LOGIN', phone, code);
    return retailer;
  }

  async me(retailer: Retailer) {
    const assignment = await this.ds.getRepository(QrAssignment).findOne({
      where: { retailerId: retailer.id, unassignedAt: IsNull() },
      relations: { qrCode: true },
    });
    return {
      id: retailer.id,
      shopName: retailer.shopName,
      ownerName: retailer.ownerName,
      city: retailer.city,
      type: retailer.type,
      qr: assignment
        ? { publicToken: assignment.qrCode.publicToken, url: qrUrl(assignment.qrCode.publicToken), status: assignment.qrCode.status }
        : null,
    };
  }

  products() {
    return this.ds.getRepository(Product).find({
      where: { active: true },
      select: { id: true, itemCode: true, name: true },
      order: { sortOrder: 'ASC', name: 'ASC' },
    });
  }

  async lookup(retailer: Retailer, input: string) {
    const claim = await this.findClaim(this.ds.manager, retailer, input);
    return this.present(claim);
  }

  async redeem(retailer: Retailer, input: string, productId: string) {
    const id = await this.ds.transaction(async (m) => {
      const claim = await this.findClaim(m, retailer, input, true);
      if (claim.status === 'REDEEMED') throw new ConflictException(`Already redeemed on ${claim.redeemedAt!.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`);
      if (claim.status !== 'CLAIMED') throw new ConflictException('This voucher is no longer valid');
      if (claim.expiresAt <= new Date()) throw new ConflictException('This voucher has expired');

      const product = await m.findOneBy(Product, { id: productId, active: true });
      if (!product) throw new BadRequestException('Choose an item from the list');

      await m.update(Claim, { id: claim.id }, { status: 'REDEEMED', redeemedAt: new Date(), redeemedProductId: product.id, redeemedBy: retailer.id });
      await m.insert(ScanEvent, {
        sessionId: claim.sessionId,
        retailerId: retailer.id,
        type: 'REDEEMED',
        payload: { claimId: claim.id, productId: product.id },
      });
      return claim.id;
    });

    const claim = await this.ds.getRepository(Claim).findOneOrFail({ where: { id }, relations: { batch: true, customer: true, redeemedProduct: true } });
    return this.present(claim);
  }

  private async findClaim(m: EntityManager, retailer: Retailer, input: string, lock = false) {
    const parsed = parseClaimInput(input);
    if (!parsed) throw new BadRequestException('That is not a FunFlaze voucher. Scan the QR or type the code like FZ-8K2Q-91XA.');

    const where = 'code' in parsed ? { code: parsed.code } : { redeemToken: parsed.redeemToken };
    const found = await m.findOne(Claim, { where, ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}) });
    if (!found) throw new NotFoundException('Voucher not found. Check the code and try again.');
    if (found.retailerId !== retailer.id) throw new ConflictException('This voucher was issued at another shop and cannot be redeemed here.');

    return m.findOneOrFail(Claim, { where: { id: found.id }, relations: { batch: true, customer: true, redeemedProduct: true } });
  }

  private present(claim: Claim) {
    const expired = claim.status === 'CLAIMED' && claim.expiresAt <= new Date();
    return {
      code: claim.code,
      status: expired ? 'EXPIRED' : claim.status,
      rewardText: claim.batch.rewardText,
      kind: claim.batch.kind,
      terms: claim.batch.terms,
      defaultProductId: claim.batch.productId,
      customer: maskPhone(claim.customer.phone),
      claimedAt: claim.claimedAt,
      expiresAt: claim.expiresAt,
      redeemedAt: claim.redeemedAt,
      redeemedItem: claim.redeemedProduct ? claim.redeemedProduct.name : null,
    };
  }
}
