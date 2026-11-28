import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, IsNull, type EntityManager } from 'typeorm';
import { camelRows, type Page, qrUrl, tbl } from '../../common/http';
import { newPublicToken, parseQrInput } from '../../common/tokens';
import { Campaign, QrAssignment, QrCode, QrGenerationBatch, Retailer } from '../../database/entities';
import type { AssignQrDto, GenerateQrDto, QrQuery } from './qr.dto';

export type QrListItem = {
  id: string;
  publicToken: string;
  url: string;
  status: QrCode['status'];
  createdAt: string;
  generationBatchId: string | null;
  retailerId: string | null;
  shopName: string | null;
  city: string | null;
  assignedAt: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class QrService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async generate(dto: GenerateQrDto) {
    return this.ds.transaction(async (m) => {
      if (dto.campaignId && !(await m.existsBy(Campaign, { id: dto.campaignId }))) {
        throw new NotFoundException('Campaign not found');
      }
      const batch = await m.save(
        m.create(QrGenerationBatch, { quantity: dto.quantity, campaignId: dto.campaignId ?? null, note: dto.note ?? null }),
      );

      let created = 0;
      for (let attempt = 0; created < dto.quantity && attempt < 5; attempt += 1) {
        const values = Array.from({ length: dto.quantity - created }, () => ({
          publicToken: newPublicToken(),
          generationBatchId: batch.id,
        }));
        const result = await m.createQueryBuilder().insert().into(QrCode).values(values).orIgnore().returning(['id']).execute();
        created += result.raw.length;
      }
      if (created !== dto.quantity) throw new ConflictException('Could not generate unique tokens, please retry');
      return { batchId: batch.id, quantity: created };
    });
  }

  async list(query: QrQuery): Promise<Page<QrListItem> & { counts: Record<string, number> }> {
    const params: unknown[] = [];
    const where: string[] = [];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace('?', `$${params.length}`));
    };
    if (query.status) add('q.status = ?', query.status);
    if (query.batchId) add('q.generation_batch_id = ?', query.batchId);
    if (query.q) {
      const token = query.q.toUpperCase().replace(/[\s-]/g, '');
      params.push(`%${token}%`, `%${query.q}%`);
      where.push(`(q.public_token ILIKE $${params.length - 1} OR r.shop_name ILIKE $${params.length})`);
    }
    const from = `FROM ${tbl('qr_codes')} q
      LEFT JOIN ${tbl('qr_assignments')} a ON a.qr_code_id = q.id AND a.unassigned_at IS NULL
      LEFT JOIN ${tbl('retailers')} r ON r.id = a.retailer_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`;

    const [rows, [{ total }], counts] = await Promise.all([
      this.ds.query(
        `SELECT q.id, q.public_token, q.status, q.created_at, q.generation_batch_id,
                a.retailer_id, r.shop_name, r.city, a.assigned_at
           ${from}
          ORDER BY q.created_at DESC, q.public_token
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, query.limit, (query.page - 1) * query.limit],
      ),
      this.ds.query(`SELECT COUNT(*)::int AS total ${from}`, params),
      this.ds.query(`SELECT status, COUNT(*)::int AS n FROM ${tbl('qr_codes')} GROUP BY status`),
    ]);

    return {
      items: camelRows<Omit<QrListItem, 'url'>>(rows).map((r) => ({ ...r, url: qrUrl(r.publicToken) })),
      total,
      page: query.page,
      limit: query.limit,
      counts: Object.fromEntries((counts as { status: string; n: number }[]).map((c) => [c.status, c.n])),
    };
  }

  listBatches() {
    return this.ds
      .query(
        `SELECT b.id, b.quantity, b.note, b.created_at, b.campaign_id, c.name AS campaign_name
           FROM ${tbl('qr_generation_batches')} b
           LEFT JOIN ${tbl('campaigns')} c ON c.id = b.campaign_id
          ORDER BY b.created_at DESC
          LIMIT 100`,
      )
      .then((rows: Record<string, unknown>[]) => camelRows(rows));
  }

  async get(idOrToken: string) {
    const qr = await this.find(this.ds.manager, idOrToken);
    const history = await this.ds.getRepository(QrAssignment).find({
      where: { qrCodeId: qr.id },
      relations: { retailer: true },
      order: { assignedAt: 'DESC' },
    });
    const active = history.find((h) => !h.unassignedAt) ?? null;
    return {
      ...qr,
      url: qrUrl(qr.publicToken),
      retailer: active ? pickRetailer(active.retailer) : null,
      history: history.map((h) => ({
        id: h.id,
        assignedAt: h.assignedAt,
        unassignedAt: h.unassignedAt,
        retailer: pickRetailer(h.retailer),
      })),
    };
  }

  async assign(dto: AssignQrDto) {
    const token = parseQrInput(dto.code);
    if (!token) throw new BadRequestException('That is not a valid FunFlaze QR code or token');

    const qrId = await this.ds.transaction(async (m) => {
      const qr = await m.findOne(QrCode, { where: { publicToken: token }, lock: { mode: 'pessimistic_write' } });
      if (!qr) throw new NotFoundException(`No QR found with token ${token}`);
      if (qr.status === 'DISABLED' || qr.status === 'RETIRED') throw new ConflictException('This QR is disabled. Enable it first.');

      const retailer = await m.findOne(Retailer, { where: { id: dto.retailerId }, lock: { mode: 'pessimistic_write' } });
      if (!retailer) throw new NotFoundException('Retailer not found');
      if (retailer.status !== 'APPROVED') throw new ConflictException('Approve the retailer before assigning a QR');

      const current = await m.findOne(QrAssignment, {
        where: { qrCodeId: qr.id, unassignedAt: IsNull() },
        relations: { retailer: true },
      });
      if (current) {
        throw new ConflictException(
          current.retailerId === retailer.id
            ? 'This QR is already assigned to this retailer'
            : `This QR is already assigned to ${current.retailer.shopName}`,
        );
      }
      const existing = await m.findOne(QrAssignment, {
        where: { retailerId: retailer.id, unassignedAt: IsNull() },
        relations: { qrCode: true },
      });
      if (existing) throw new ConflictException(`This retailer already has QR ${existing.qrCode.publicToken}. Unassign it first.`);

      await m.save(m.create(QrAssignment, { qrCodeId: qr.id, retailerId: retailer.id }));
      await m.update(QrCode, { id: qr.id }, { status: 'ACTIVE' });
      return qr.id;
    });
    return this.get(qrId);
  }

  async unassign(id: string) {
    await this.ds.transaction(async (m) => {
      const qr = await this.find(m, id, true);
      const current = await m.findOneBy(QrAssignment, { qrCodeId: qr.id, unassignedAt: IsNull() });
      if (!current) throw new ConflictException('This QR is not assigned');
      await m.update(QrAssignment, { id: current.id }, { unassignedAt: new Date() });
      if (qr.status === 'ACTIVE') await m.update(QrCode, { id: qr.id }, { status: 'UNASSIGNED' });
    });
    return this.get(id);
  }

  async disable(id: string) {
    await this.ds.transaction(async (m) => {
      const qr = await this.find(m, id, true);
      if (qr.status === 'RETIRED') throw new ConflictException('A retired QR cannot be changed');
      await m.update(QrCode, { id: qr.id }, { status: 'DISABLED' });
    });
    return this.get(id);
  }

  async enable(id: string) {
    await this.ds.transaction(async (m) => {
      const qr = await this.find(m, id, true);
      if (qr.status !== 'DISABLED') throw new ConflictException('Only a disabled QR can be enabled');
      const assigned = await m.existsBy(QrAssignment, { qrCodeId: qr.id, unassignedAt: IsNull() });
      await m.update(QrCode, { id: qr.id }, { status: assigned ? 'ACTIVE' : 'UNASSIGNED' });
    });
    return this.get(id);
  }

  private async find(m: EntityManager, idOrToken: string, lock = false) {
    const token = UUID.test(idOrToken) ? null : parseQrInput(idOrToken);
    if (!UUID.test(idOrToken) && !token) throw new BadRequestException('Invalid QR id or token');
    const qr = await m.findOne(QrCode, {
      where: token ? { publicToken: token } : { id: idOrToken },
      ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}),
    });
    if (!qr) throw new NotFoundException('QR not found');
    return qr;
  }
}

const pickRetailer = (r: Retailer) => ({ id: r.id, shopName: r.shopName, city: r.city, status: r.status });
