import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Request } from 'express';
import { DataSource } from 'typeorm';
import { readCookie } from '../../common/crypto';
import { AdminUser } from '../../database/entities';
import { ALL, allows } from './permissions';

export const ADMIN_COOKIE = 'ff_admin';
export const ADMIN_AUDIENCE = 'ff-admin';

const PERM = 'admin:perm';
const PUBLIC = 'admin:public';
const ANY = 'admin:any';
/** For @Perm: any signed-in admin (used for shared dropdown lists). */
export const SIGNED_IN = 'signed-in';

/** Area (GET → area.view, else area.manage) or an exact permission like 'dashboard.view'. */
export const Perm = (areaOrPermission: string) => SetMetadata(PERM, areaOrPermission);
/** No login needed (login, bootstrap). */
export const AdminPublic = () => SetMetadata(PUBLIC, true);
/** Any logged-in admin, even one who still has to change a temporary password. */
export const AnyAdmin = () => SetMetadata(ANY, true);

export type AdminContext = { id: string; name: string; email: string; roleId: string; roleName: string; permissions: string[]; mustChangePassword: boolean };
type AdminRequest = Request & { admin?: AdminContext };
export type AdminJwt = { sub: string; ver: number };

export const CurrentAdmin = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AdminRequest>().admin!);

export function readAdminToken(req: Request) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  return readCookie(req.headers.cookie, ADMIN_COOKIE);
}

/**
 * Global guard. Every /v1/admin route needs a logged-in admin whose role allows it.
 * A route with no @Perm is Super Admin only, so new routes are locked by default.
 */
@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    @InjectDataSource() private readonly ds: DataSource,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<AdminRequest>();
    if (!/^\/v1\/admin(\/|$)/.test(req.path)) return true;
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, targets)) return true;

    const token = readAdminToken(req);
    if (!token) throw new UnauthorizedException('Please log in');
    let payload: AdminJwt;
    try {
      payload = await this.jwt.verifyAsync<AdminJwt>(token, { audience: ADMIN_AUDIENCE });
    } catch {
      throw new UnauthorizedException('Your session has expired. Please log in again.');
    }
    const user = await this.ds.getRepository(AdminUser).findOne({ where: { id: payload.sub }, relations: { role: true } });
    if (!user || !user.active || user.tokenVersion !== payload.ver) {
      throw new UnauthorizedException('Your session has expired. Please log in again.');
    }
    req.admin = {
      id: user.id,
      name: user.name,
      email: user.email,
      roleId: user.roleId,
      roleName: user.role.name,
      permissions: user.role.permissions,
      mustChangePassword: user.mustChangePassword,
    };

    if (this.reflector.getAllAndOverride<boolean>(ANY, targets)) return true;
    if (user.mustChangePassword) throw new ForbiddenException('Change your temporary password first');

    const perm = this.reflector.getAllAndOverride<string>(PERM, targets);
    if (perm === SIGNED_IN) return true;
    const required = !perm ? ALL : perm.includes('.') ? perm : `${perm}.${req.method === 'GET' ? 'view' : 'manage'}`;
    if (required === ALL ? !user.role.permissions.includes(ALL) : !allows(user.role.permissions, required)) {
      throw new ForbiddenException("Your role doesn't allow this");
    }
    return true;
  }
}
