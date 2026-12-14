import { type ArgumentsHost, Catch, type ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { QueryFailedError } from 'typeorm';

const MESSAGES: Record<string, string> = {
  campaigns_one_active: 'Another campaign is already active. End it before activating this one.',
  qr_assignments_active_qr: 'This QR is already assigned to a shop.',
  qr_assignments_active_retailer: 'This retailer already has a QR. Unassign it first.',
  retailers_phone_key: 'A retailer with this phone number already exists.',
  products_item_code_key: 'An item with this code already exists.',
  prizes_name_key: 'A prize with this name already exists.',
  card_batches_value_check: 'Enter a valid discount: 1–100% or a ₹ amount above 0.',
  card_batches_prize_check: 'Choose the prize for this card.',
  claims_one_per_day: 'This number has already been rewarded at this shop today.',
};

type PgError = { code?: string; constraint?: string; detail?: string };

@Catch(QueryFailedError)
export class DbErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('Database');

  catch(error: QueryFailedError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const pg = (error as QueryFailedError & { driverError?: PgError }).driverError ?? {};
    const known = pg.constraint ? MESSAGES[pg.constraint] : undefined;

    const reply = (status: HttpStatus, message: string) =>
      res.status(status).json({ statusCode: status, message });

    switch (pg.code) {
      case '23505':
        return reply(HttpStatus.CONFLICT, known ?? 'This record already exists.');
      case '23503':
        return reply(HttpStatus.CONFLICT, 'A linked record is missing or still in use.');
      case '23514':
      case '23502':
      case '22P02':
      case '22007':
      case '22008':
        return reply(HttpStatus.BAD_REQUEST, known ?? 'One of the values is not allowed.');
      default:
        this.logger.error(error.message, error.stack);
        return reply(HttpStatus.INTERNAL_SERVER_ERROR, 'Something went wrong. Please try again.');
    }
  }
}
