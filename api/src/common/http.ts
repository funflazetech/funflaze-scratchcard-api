import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { env } from '../config/env';

export class PageQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit = 50;
}

export type Page<T> = { items: T[]; total: number; page: number; limit: number };

export const tbl = (name: string) => `${env.DB_SCHEMA}.${name}`;

export const qrUrl = (token: string) => `${env.PUBLIC_QR_BASE_URL.replace(/\/$/, '')}/${token}`;

export const blankToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? null : typeof value === 'string' ? value.trim() : value;

const camel = (key: string) => key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

export function camelRow<T>(row: Record<string, unknown>): T {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [camel(k), v])) as T;
}

export const camelRows = <T>(rows: Record<string, unknown>[]) => rows.map((r) => camelRow<T>(r));
