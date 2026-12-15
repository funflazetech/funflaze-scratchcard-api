import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { randomInt } from 'node:crypto';
import { DataSource, IsNull, MoreThan, type EntityManager } from 'typeorm';
import { hmac, safeEqual } from '../../common/crypto';
import { normalizeIndianPhone } from '../../common/phone';
import { tbl } from '../../common/http';
import { newClaimCode, newRedeemToken, normalizeBoxCode, parseQrInput } from '../../common/tokens';
import { env } from '../../config/env';
import {
  BoxCode,
  Campaign,
  CardBatch,
  CardBatchProduct,
  CardDraw,
  Claim,
  Customer,
  OtpRequest,
  Product,
  QrAssignment,
  QrCode,
  Retailer,
  ScanEvent,
  ScanSession,
  WinnerDetails,
} from '../../database/entities';
import type { CardKind, ScanEventType } from '../../common/enums';
import type { SessionEventDto, WinnerDetailsDto } from './customer.dto';
import { DrawService } from './draw.service';

const OTP_TTL_MS = 5 * 60_000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_SENDS_PER_PHONE = 3;
const OTP_SEND_WINDOW_MS = 10 * 60_000;
const BETTER_LUCK_TEXT = 'Better luck next time';
const MAX_BOX_CODE_ATTEMPTS = 10;
const BLOCKED = 'This number cannot get rewards. Please contact FunFlaze support.';
const ALREADY_REWARDED = 'You already got a reward at this shop. Please come back later.';
const MAX_REWARDS_LISTED = 50;
const dailyLimitText = (n: number) => `You've used today's ${n} scratch ${n === 1 ? 'card' : 'cards'}. Come back tomorrow for more!`;
/** Wins claimed online with the box code + delivery form (nothing is redeemed at the shop). */
const CLAIM_FORM_KINDS: CardKind[] = ['FREE_GAME', 'PRIZE', 'E_VOUCHER'];

const istDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const otpHash = (sessionId: string, phone: string, code: string) => hmac(`otp:CUSTOMER_CLAIM:${sessionId}:${phone}`, code);

@Injectable()
export class CustomerService {
  private readonly logger = new Logger('CustomerFlow');

  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly draws: DrawService,
  ) {}

  async resolve(token: string) {
    const found = await this.findActiveQr(token);
    if (!found.active) return { active: false as const };
    const campaign = await this.liveCampaign(this.ds.manager);
    return {
      active: true as const,
      retailer: { shopName: found.retailer.shopName, city: found.retailer.city, type: found.retailer.type },
      campaign: campaign ? { name: campaign.name } : null,
    };
  }

  /** Starts a scan session. A signed-in customer (cookie from an earlier OTP) is verified straight away. */
  async startSession(token: string, ip: string | undefined, userAgent: string | undefined, customerId: string | null = null) {
    const found = await this.findActiveQr(token);
    if (!found.active) throw new ConflictException('This QR code is not active');
    const campaign = await this.liveCampaign(this.ds.manager);

    return this.ds.transaction(async (m) => {
      const customer = customerId ? await m.findOneBy(Customer, { id: customerId }) : null;
      const remembered = customer && !customer.blocked ? customer : null;
      const now = new Date();
      const session = await m.save(
        m.create(ScanSession, {
          qrCodeId: found.qr.id,
          retailerId: found.retailer.id,
          campaignId: campaign?.id ?? null,
          ipHash: ip ? hmac('ip', ip) : null,
          userAgent: userAgent?.slice(0, 400) ?? null,
          customerId: remembered?.id ?? null,
          verifiedAt: remembered ? now : null,
        }),
      );
      session.retailer = found.retailer;
      await this.event(m, session, 'QR_SCANNED');
      if (!remembered) return { sessionId: session.id, customer: null, gate: null };
      await this.event(m, session, 'OTP_VERIFIED', { remembered: true });
      return { sessionId: session.id, customer: { phone: remembered.phone }, gate: await this.gate(m, remembered, session) };
    });
  }

  /** The signed-in customer: who they are and every reward they have won, newest first. */
  async me(customerId: string) {
    const customer = await this.ds.getRepository(Customer).findOneBy({ id: customerId });
    if (!customer || customer.blocked) throw new UnauthorizedException('Please verify your mobile number');
    return { phone: customer.phone };
  }

  async rewards(customerId: string) {
    const { phone } = await this.me(customerId);
    const claims = await this.ds.getRepository(Claim).find({
      where: { customerId },
      order: { claimedAt: 'DESC' },
      take: MAX_REWARDS_LISTED,
      select: { id: true, status: true },
    });
    const items = [];
    for (const c of claims) if (c.status !== 'VOID') items.push(await this.loadVoucher(this.ds.manager, c.id));
    return { phone, items };
  }

  async recordEvent(sessionId: string, dto: SessionEventDto) {
    const session = await this.session(this.ds.manager, sessionId);
    await this.event(this.ds.manager, session, dto.type, dto.itemCode ? { itemCode: dto.itemCode } : null);
    return { ok: true };
  }

  /** Draw and allot the card. The mobile number must be verified first (OTP before scratching). */
  async draw(sessionId: string) {
    return this.ds.transaction(async (m) => {
      const session = await this.session(m, sessionId, true);
      if (!session.customerId) throw new ConflictException('Verify your mobile number first');
      const existing = await this.drawOf(m, { sessionId });
      if (existing) return this.presentDraw(m, existing);

      // Row lock: two cards drawn at once by one number can't both slip under the daily limit.
      const customer = await m.findOneOrFail(Customer, { where: { id: session.customerId }, lock: { mode: 'pessimistic_write' } });
      if (customer.blocked) throw new ForbiddenException(BLOCKED);
      const gate = await this.gate(m, customer, session);
      if (gate.status === 'PENDING_CLAIM') {
        throw new ConflictException(`Claim your ${gate.voucher.rewardText} first: enter the code from your FunFlaze box.`);
      }
      if (gate.status === 'DAILY_LIMIT') throw new ConflictException(dailyLimitText(gate.cardsPerDay));
      if (gate.status === 'ALREADY_CLAIMED') throw new ConflictException(ALREADY_REWARDED);
      return this.drawFor(m, session, customer.id);
    });
  }

  /** Draw the card and, on a win, allot it to the customer. Caller has locked the session and run the gate. */
  private async drawFor(m: EntityManager, session: ScanSession, customerId: string) {
    const campaign = session.campaignId ? await this.liveCampaign(m, session.campaignId) : null;
    await this.event(m, session, 'GET_REWARD');
    const created = await this.draws.draw(m, session.id, session.retailer, campaign?.id ?? null);
    const draw = await this.drawOf(m, { id: created.id });
    if (!draw) throw new ConflictException('Please try again');
    if (isWin(draw)) await this.claim(m, session, customerId, draw, campaign);
    return this.presentDraw(m, draw);
  }

  /** One query (findOne with relations would run two). */
  private async drawOf(m: EntityManager, where: { id: string } | { sessionId: string }) {
    const [draw] = await m.find(CardDraw, { where, relations: { batch: { prize: true } } });
    return draw ?? null;
  }

  async sendOtp(sessionId: string, phone: string) {
    const session = await this.session(this.ds.manager, sessionId);
    if (session.verifiedAt) throw new ConflictException('Your number is already verified. Scan the QR again to play again.');

    const repo = this.ds.getRepository(OtpRequest);
    const recent = await repo.countBy({ phone, createdAt: MoreThan(new Date(Date.now() - OTP_SEND_WINDOW_MS)) });
    if (recent >= OTP_SENDS_PER_PHONE) {
      throw new HttpException('Too many OTP requests for this number. Try again in a few minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = env.OTP_MODE === 'dev' ? env.DEV_OTP : String(randomInt(0, 1_000_000)).padStart(6, '0');
    await repo.insert({ sessionId, phone, codeHash: otpHash(sessionId, phone, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) });
    await this.event(this.ds.manager, session, 'OTP_SENT');
    if (env.OTP_MODE === 'dev') this.logger.log(`[dev] Customer OTP for ${phone}: ${code}`);
    return { sent: true };
  }

  /**
   * Check the OTP, sign the customer in and, when the gate allows it, draw the card in the same request
   * (one round trip for the customer instead of verify + draw).
   */
  async verifyOtp(sessionId: string, phone: string, code: string) {
    const repo = this.ds.getRepository(OtpRequest);
    const otp = await repo.findOne({
      where: { sessionId, phone, consumedAt: IsNull(), expiresAt: MoreThan(new Date()) },
      order: { createdAt: 'DESC' },
    });
    if (!otp || otp.attempts >= OTP_MAX_ATTEMPTS) throw new UnauthorizedException('OTP expired or too many attempts. Request a new OTP.');
    if (!safeEqual(otp.codeHash, otpHash(sessionId, phone, code))) {
      await repo.increment({ id: otp.id }, 'attempts', 1);
      throw new UnauthorizedException('Wrong OTP. Please try again.');
    }
    await repo.update({ id: otp.id }, { consumedAt: new Date() });

    return this.ds.transaction(async (m) => {
      const session = await this.session(m, sessionId, true);
      // Insert-or-get in one statement; the no-op update makes RETURNING work for an existing number.
      const [customer] = (
        await m
          .createQueryBuilder()
          .insert()
          .into(Customer)
          .values({ phone, city: session.retailer.city })
          .orUpdate(['phone'], ['phone'])
          .returning(['id', 'blocked'])
          .execute()
      ).raw as { id: string; blocked: boolean }[];
      if (customer.blocked) throw new ForbiddenException(BLOCKED);
      await m.update(ScanSession, { id: session.id }, { customerId: customer.id, verifiedAt: new Date() });
      session.customerId = customer.id;
      await this.event(m, session, 'OTP_VERIFIED');
      const gate = await this.gate(m, customer, session);
      const draw = gate.status === 'VERIFIED' ? await this.drawFor(m, session, customer.id) : undefined;
      return { customerId: customer.id, result: { ...gate, customer: { phone }, ...(draw ? { draw } : {}) } };
    });
  }

  /**
   * May this verified customer get a card now?
   * 1. Not while a won prize / voucher / free game still waits for its box code (any shop).
   * 2. Not past the campaign's cards per day for this number (all shops, wins and Better luck).
   * 3. Not past the claim rule at this shop; a win already claimed with a box code doesn't count,
   *    so a customer who bought another box can play again.
   */
  private async gate(m: EntityManager, customer: { id: string }, session: ScanSession) {
    const [pending] = await m.query(
      `SELECT c.id FROM ${tbl('claims')} c
         JOIN ${tbl('card_batches')} b ON b.id = c.batch_id
        WHERE c.customer_id = $1 AND c.status = 'CLAIMED' AND c.expires_at > now()
          AND b.kind = ANY($2) AND NOT EXISTS (SELECT 1 FROM ${tbl('box_codes')} bx WHERE bx.claim_id = c.id)
        ORDER BY c.claimed_at DESC LIMIT 1`,
      [customer.id, CLAIM_FORM_KINDS],
    );
    if (pending) return { status: 'PENDING_CLAIM' as const, voucher: await this.loadVoucher(m, pending.id) };
    const campaign = session.campaignId ? await m.findOneBy(Campaign, { id: session.campaignId }) : null;
    if (campaign && (await this.cardsToday(m, customer.id)) >= campaign.cardsPerDay) {
      return { status: 'DAILY_LIMIT' as const, cardsPerDay: campaign.cardsPerDay };
    }
    if (campaign && (await this.reachedLimit(m, customer.id, session, campaign))) {
      await this.event(m, session, 'ALREADY_CLAIMED');
      return { status: 'ALREADY_CLAIMED' as const };
    }
    return { status: 'VERIFIED' as const };
  }

  @Cron('*/5 * * * *')
  async expireStale() {
    await this.ds.query(`UPDATE ${tbl('card_draws')} SET status = 'EXPIRED', updated_at = now() WHERE status = 'HELD' AND held_until <= now()`);
    // Wins whose claim form (box code + details) never arrived expire and free their card stock.
    await this.ds.query(
      `UPDATE ${tbl('claims')} SET status = 'EXPIRED', updated_at = now()
        WHERE status = 'CLAIMED' AND expires_at <= now() AND fulfilment_status = 'NONE'`,
    );
  }

  async voucherByToken(redeemToken: string) {
    const claim = await this.claimByToken(this.ds.manager, redeemToken);
    return this.loadVoucher(this.ds.manager, claim.id);
  }

  /**
   * Claim a win: the unique code from inside the product box (proof of purchase, one use) plus
   * contact and delivery details. FunFlaze then ships the prize / game or emails the voucher.
   */
  async submitWinnerDetails(redeemToken: string, dto: WinnerDetailsDto) {
    const result = await this.ds.transaction(async (m) => {
      const claim = await this.claimByToken(m, redeemToken, true);
      const batch = await m.findOneByOrFail(CardBatch, { id: claim.batchId });
      if (!CLAIM_FORM_KINDS.includes(batch.kind)) throw new BadRequestException('This voucher does not need a claim form');
      if (claim.fulfilmentStatus === 'ARRANGED' || claim.fulfilmentStatus === 'HANDED_OVER') {
        throw new ConflictException('Your prize is already on its way. Contact FunFlaze support to change details.');
      }
      const customer = await m.findOneByOrFail(Customer, { id: claim.customerId });
      const altPhone = normalizeIndianPhone(dto.altPhone);
      if (!altPhone) throw new BadRequestException('Enter a valid 10-digit alternate mobile number');
      if (altPhone === customer.phone) throw new BadRequestException('The alternate number must be different from your verified number');

      let gameProductId: string | null = null;
      if (batch.kind === 'FREE_GAME') {
        if (!dto.gameProductId) throw new BadRequestException('Choose your free game');
        if (!(await m.existsBy(CardBatchProduct, { batchId: batch.id, productId: dto.gameProductId }))) {
          throw new BadRequestException('Choose one of the games listed on your card');
        }
        gameProductId = dto.gameProductId;
      }

      const now = new Date();
      const linked = await m.findOneBy(BoxCode, { claimId: claim.id });
      if (linked) {
        if (dto.boxCode && normalizeBoxCode(dto.boxCode) !== linked.code) throw new ConflictException('The box code for this prize cannot be changed');
      } else {
        if (claim.status !== 'CLAIMED' || claim.expiresAt <= now) throw new ConflictException('This voucher has expired');
        if (claim.codeAttempts >= MAX_BOX_CODE_ATTEMPTS) {
          throw new ForbiddenException('Too many wrong box codes. Please contact FunFlaze support.');
        }
        if (!dto.boxCode?.trim()) throw new BadRequestException('Enter the code from inside your box');
        const code = normalizeBoxCode(dto.boxCode);
        const box = code ? await m.findOne(BoxCode, { where: { code }, lock: { mode: 'pessimistic_write' } }) : null;
        if (!box || box.status !== 'AVAILABLE') {
          // Counted outside the error so it survives: the transaction commits, the caller throws.
          await m.increment(Claim, { id: claim.id }, 'codeAttempts', 1);
          const left = MAX_BOX_CODE_ATTEMPTS - claim.codeAttempts - 1;
          const why = !box
            ? 'Box code not found. Check the code on the card inside your box.'
            : box.status === 'USED'
              ? 'This box code has already been used.'
              : 'This box code is not valid.';
          return { error: left > 0 ? `${why} ${left} ${left === 1 ? 'try' : 'tries'} left.` : `${why} Please contact FunFlaze support.` };
        }
        await m.update(BoxCode, { id: box.id }, { status: 'USED', claimId: claim.id, retailerId: claim.retailerId, usedAt: now });
      }

      const existing = await m.existsBy(WinnerDetails, { claimId: claim.id });
      await m.upsert(
        WinnerDetails,
        {
          claimId: claim.id,
          fullName: dto.fullName.trim(),
          email: dto.email.trim().toLowerCase(),
          altPhone,
          addressLine: dto.addressLine.trim(),
          city: dto.city.trim(),
          state: dto.state.trim(),
          pincode: dto.pincode,
          gameProductId,
          submittedAt: existing ? undefined : now,
          updatedAt: now,
        },
        ['claimId'],
      );
      if (claim.fulfilmentStatus === 'NONE') await m.update(Claim, { id: claim.id }, { fulfilmentStatus: 'REQUESTED' });
      return { id: claim.id };
    });
    if ('error' in result) throw new BadRequestException(result.error);
    return this.loadVoucher(this.ds.manager, result.id);
  }

  private async claimByToken(m: EntityManager, redeemToken: string, lock = false) {
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(redeemToken)) throw new NotFoundException('Voucher not found');
    const claim = await m.findOne(Claim, { where: { redeemToken }, ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}) });
    if (!claim) throw new NotFoundException('Voucher not found');
    return claim;
  }

  /** Allot a winning draw to the verified customer (same transaction as the draw). */
  private async claim(m: EntityManager, session: ScanSession, customerId: string, draw: CardDraw, live: Campaign | null) {
    const reward = draw.batch;
    if (!reward || reward.kind === 'BETTER_LUCK' || draw.status === 'CLAIMED') return;

    const campaign = live ?? (session.campaignId ? await m.findOneBy(Campaign, { id: session.campaignId }) : null);
    if (!campaign) throw new ConflictException('This offer has ended');

    const holdValid = draw.status === 'HELD' && draw.heldUntil > new Date();
    if (!holdValid && !(await this.draws.stillAvailable(m, reward, session.retailerId))) {
      await m.update(CardDraw, { id: draw.id }, { status: 'EXPIRED' });
      throw new ConflictException('This card is no longer available. Please try again.');
    }

    const now = new Date();
    const claim = await m.save(
      m.create(Claim, {
        drawId: draw.id,
        sessionId: session.id,
        customerId,
        retailerId: session.retailerId,
        campaignId: campaign.id,
        batchId: reward.id,
        stockRetailerId: draw.stockRetailerId,
        code: await this.uniqueCode(m),
        redeemToken: newRedeemToken(),
        status: 'CLAIMED',
        claimedAt: now,
        expiresAt: new Date(now.getTime() + reward.validityHours * 3_600_000),
        claimDay: istDate(now),
      }),
    );
    await m.update(CardDraw, { id: draw.id }, { status: 'CLAIMED' });
    draw.status = 'CLAIMED';
    await this.event(m, session, 'REWARD_ALLOTTED', { claimId: claim.id });
  }

  /** Cards this number got today (IST), at every shop. */
  private async cardsToday(m: EntityManager, customerId: string) {
    const [row] = await m.query(
      `SELECT count(*)::int AS n FROM ${tbl('card_draws')} d
         JOIN ${tbl('scan_sessions')} s ON s.id = d.session_id
        WHERE s.customer_id = $1
          AND d.created_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata')`,
      [customerId],
    );
    return row.n as number;
  }

  private async reachedLimit(m: EntityManager, customerId: string, session: ScanSession, campaign: Campaign) {
    const base = m
      .getRepository(Claim)
      .createQueryBuilder('c')
      .where(`c.customer_id = :customerId AND c.retailer_id = :retailerId AND c.campaign_id = :campaignId AND c.status <> 'VOID'`, {
        customerId,
        retailerId: session.retailerId,
        campaignId: campaign.id,
      });
    // A win claimed with a box code is done: buying another box lets the customer play again.
    base.andWhere(`NOT EXISTS (SELECT 1 FROM ${tbl('box_codes')} bx WHERE bx.claim_id = c.id)`);
    if (campaign.claimRule === 'PER_DAY') base.andWhere('c.claim_day = :day', { day: istDate() });
    if (campaign.claimRule === 'PER_WEEK') base.andWhere(`c.claimed_at > now() - interval '7 days'`);
    return (await base.getCount()) > 0;
  }

  private async uniqueCode(m: EntityManager) {
    for (let i = 0; i < 5; i += 1) {
      const code = newClaimCode();
      if (!(await m.existsBy(Claim, { code }))) return code;
    }
    throw new ConflictException('Please try again');
  }

  private async findActiveQr(token: string) {
    const publicToken = parseQrInput(token);
    if (!publicToken) throw new NotFoundException('QR not found');
    const qr = await this.ds.getRepository(QrCode).findOneBy({ publicToken });
    if (!qr) throw new NotFoundException('QR not found');
    const assignment = await this.ds.getRepository(QrAssignment).findOne({
      where: { qrCodeId: qr.id, unassignedAt: IsNull() },
      relations: { retailer: true },
    });
    if (qr.status !== 'ACTIVE' || !assignment || assignment.retailer.status !== 'APPROVED') return { active: false as const };
    return { active: true as const, qr, retailer: assignment.retailer };
  }

  private liveCampaign(m: EntityManager, id?: string) {
    return m
      .getRepository(Campaign)
      .createQueryBuilder('c')
      .where(`c.status = 'ACTIVE' AND c.starts_at <= now() AND c.ends_at > now()`)
      .andWhere(id ? 'c.id = :id' : '1 = 1', { id })
      .getOne();
  }

  private async session(m: EntityManager, id: string, lock = false) {
    const session = lock
      ? await m.findOne(ScanSession, { where: { id }, lock: { mode: 'pessimistic_write' } })
      : ((await m.find(ScanSession, { where: { id }, relations: { retailer: true } }))[0] ?? null);
    if (!session) throw new NotFoundException('Session not found. Please scan the QR again.');
    if (lock) session.retailer = await m.findOneByOrFail(Retailer, { id: session.retailerId });
    if (session.retailer.status !== 'APPROVED') throw new ConflictException('This shop is not active right now');
    return session;
  }

  private event(m: EntityManager, session: ScanSession, type: ScanEventType, payload: Record<string, unknown> | null = null) {
    // jsonb payload: TypeORM's insert typing rejects Record<string, unknown>.
    return m.insert(ScanEvent, { sessionId: session.id, retailerId: session.retailerId, type, payload: payload as never });
  }

  private async presentDraw(m: EntityManager, draw: CardDraw) {
    const claimed = draw.status === 'CLAIMED';
    if (!isWin(draw)) {
      return {
        outcome: 'BETTER_LUCK' as const,
        reward: { ...rewardDetails(null, []), rewardText: draw.batch?.rewardText ?? BETTER_LUCK_TEXT },
        claimed,
      };
    }
    const claim = claimed ? await m.findOne(Claim, { where: { drawId: draw.id }, select: { id: true } }) : null;
    const games = await this.gamesFor(m, draw.batch!.id);
    return {
      outcome: 'WIN' as const,
      reward: rewardDetails(draw.batch!, games),
      claimed,
      voucher: claim ? await this.loadVoucher(m, claim.id, games) : null,
    };
  }

  private async gamesFor(m: EntityManager, batchId: string) {
    const rows = await m.find(CardBatchProduct, { where: { batchId }, relations: { product: true } });
    return rows.map((r) => ({ id: r.product.id, itemCode: r.product.itemCode, name: r.product.name }));
  }

  /** Everything the customer needs to see or reopen their voucher. Never includes the phone number. */
  private async loadVoucher(m: EntityManager, claimId: string, knownGames?: Awaited<ReturnType<CustomerService['gamesFor']>>) {
    const [claim] = await m.find(Claim, { where: { id: claimId }, relations: { batch: { prize: true }, retailer: true } });
    if (!claim) throw new NotFoundException('Voucher not found');
    const details = await m.findOneBy(WinnerDetails, { claimId });
    const [box] = await m.find(BoxCode, { where: { claimId }, relations: { product: true } });
    const game = details?.gameProductId ? await m.findOneBy(Product, { id: details.gameProductId }) : null;
    const expired = claim.status === 'CLAIMED' && claim.expiresAt <= new Date() && claim.fulfilmentStatus === 'NONE';
    return {
      code: claim.code,
      status: expired ? ('EXPIRED' as const) : claim.status,
      ...rewardDetails(claim.batch, knownGames ?? (await this.gamesFor(m, claim.batchId))),
      claimedAt: claim.claimedAt,
      expiresAt: claim.expiresAt,
      redeemedAt: claim.redeemedAt,
      fulfilmentStatus: claim.fulfilmentStatus,
      needsDetails: CLAIM_FORM_KINDS.includes(claim.batch.kind) && !box && claim.status === 'CLAIMED' && !expired,
      boxCode: box ? { code: box.code, product: box.product.name } : null,
      codeAttemptsLeft: Math.max(0, MAX_BOX_CODE_ATTEMPTS - claim.codeAttempts),
      winner: details
        ? {
            fullName: details.fullName,
            email: details.email,
            altPhone: details.altPhone,
            game: game ? { id: game.id, name: game.name } : null,
            addressLine: details.addressLine,
            city: details.city,
            state: details.state,
            pincode: details.pincode,
            submittedAt: details.submittedAt,
          }
        : null,
      redeemUrl: `${env.APP_URL.replace(/\/$/, '')}/redeem/${claim.redeemToken}`,
      shopName: claim.retailer.shopName,
      teamMessage: claim.customerMessage ? { text: claim.customerMessage, at: claim.customerMessageAt } : null,
    };
  }
}

function rewardDetails(batch: CardBatch | null, games: { id: string; itemCode: string; name: string }[]) {
  return {
    kind: batch?.kind ?? ('BETTER_LUCK' as const),
    rewardText: batch?.rewardText ?? BETTER_LUCK_TEXT,
    terms: batch?.terms ?? '',
    validityHours: batch?.kind === 'BETTER_LUCK' || !batch ? 0 : batch.validityHours,
    discountValue: batch?.discountValue ?? null,
    minOrderAmount: batch?.minOrderAmount ?? null,
    maxDiscountAmount: batch?.maxDiscountAmount ?? null,
    prize: batch?.prize ? { name: batch.prize.name, type: batch.prize.type, brand: batch.prize.brand, faceValue: batch.prize.faceValue } : null,
    games,
  };
}

const isWin = (draw: CardDraw) => !!draw.batch && draw.batch.kind !== 'BETTER_LUCK';
