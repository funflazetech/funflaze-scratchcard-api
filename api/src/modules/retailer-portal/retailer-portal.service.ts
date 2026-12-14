import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, IsNull } from 'typeorm';
import { camelRows, qrUrl, tbl } from '../../common/http';
import { QrAssignment, Retailer } from '../../database/entities';
import { OtpService } from '../otp/otp.module';

const maskPhone = (phone: string) => `${phone.slice(3, 5)}XXXXXX${phone.slice(-2)}`;

/** Read-only shop portal: nothing is redeemed at the counter any more. */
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

  /** Scans, winners and boxes sold at this shop (box codes used by customers who scanned its QR). */
  async summary(retailer: Retailer) {
    const today = `(x AT TIME ZONE 'Asia/Kolkata')::date = (now() AT TIME ZONE 'Asia/Kolkata')::date`;
    const last30 = `x > now() - interval '30 days'`;
    const window = (col: string) => ({ today: today.replace('x', col), last30: last30.replace('x', col) });
    const scan = window('created_at');
    const claim = window('claimed_at');
    const box = window('used_at');

    const [[scans], [winners], boxes, recent] = await Promise.all([
      this.ds.query(
        `SELECT COUNT(*) FILTER (WHERE ${scan.today})::int AS today, COUNT(*) FILTER (WHERE ${scan.last30})::int AS last30, COUNT(*)::int AS total
           FROM ${tbl('scan_sessions')} WHERE retailer_id = $1`,
        [retailer.id],
      ),
      this.ds.query(
        `SELECT COUNT(*) FILTER (WHERE ${claim.today})::int AS today, COUNT(*) FILTER (WHERE ${claim.last30})::int AS last30, COUNT(*)::int AS total
           FROM ${tbl('claims')} WHERE retailer_id = $1 AND status <> 'VOID'`,
        [retailer.id],
      ),
      this.ds.query(
        `SELECT p.id, p.name, COUNT(*) FILTER (WHERE ${box.today})::int AS today,
                COUNT(*) FILTER (WHERE ${box.last30})::int AS last30, COUNT(*)::int AS total
           FROM ${tbl('box_codes')} b JOIN ${tbl('products')} p ON p.id = b.product_id
          WHERE b.retailer_id = $1 AND b.status = 'USED'
          GROUP BY p.id ORDER BY total DESC, p.name`,
        [retailer.id],
      ),
      this.ds.query(
        `SELECT c.claimed_at, cb.kind, cb.reward_text, cu.phone, p.name AS box_product
           FROM ${tbl('claims')} c
           JOIN ${tbl('card_batches')} cb ON cb.id = c.batch_id
           JOIN ${tbl('customers')} cu ON cu.id = c.customer_id
           LEFT JOIN ${tbl('box_codes')} b ON b.claim_id = c.id
           LEFT JOIN ${tbl('products')} p ON p.id = b.product_id
          WHERE c.retailer_id = $1 AND c.status <> 'VOID'
          ORDER BY c.claimed_at DESC LIMIT 10`,
        [retailer.id],
      ),
    ]);
    const byProduct = camelRows<{ id: string; name: string; today: number; last30: number; total: number }>(boxes);
    const sum = (k: 'today' | 'last30' | 'total') => byProduct.reduce((s, r) => s + r[k], 0);
    return {
      scans,
      winners,
      boxes: { today: sum('today'), last30: sum('last30'), total: sum('total'), byProduct },
      recentWinners: (recent as { claimed_at: Date; kind: string; reward_text: string; phone: string; box_product: string | null }[]).map((r) => ({
        claimedAt: r.claimed_at,
        kind: r.kind,
        rewardText: r.reward_text,
        phone: maskPhone(r.phone),
        boxProduct: r.box_product,
      })),
    };
  }
}
