import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import { safeEqual } from '../../common/crypto';
import { tbl } from '../../common/http';
import { env } from '../../config/env';
import { AdminRole, AdminUser } from '../../database/entities';
import { ADMIN_AUDIENCE, type AdminContext, type AdminJwt } from './admin-auth.guard';
import { hashPassword, passwordProblem, tempPassword, verifyPassword } from './password';
import { ALL, PERMISSION_KEYS, PERMISSIONS } from './permissions';

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
const WRONG_LOGIN = 'Email or password is wrong';
/** Serialises changes that could leave no active Super Admin. */
const USERS_LOCK = 'admin-users';

type UserInput = { name: string; email: string; roleId: string };
type UserPatch = { name?: string; roleId?: string; active?: boolean };
type RoleInput = { name: string; description?: string; permissions: string[] };

const publicUser = (u: AdminUser) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: { id: u.role.id, name: u.role.name, isSystem: u.role.isSystem },
  permissions: u.role.permissions,
  active: u.active,
  mustChangePassword: u.mustChangePassword,
  locked: !!u.lockedUntil && u.lockedUntil > new Date(),
  lastLoginAt: u.lastLoginAt,
  createdAt: u.createdAt,
});

@Injectable()
export class AdminAuthService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly jwt: JwtService,
  ) {}

  private users = () => this.ds.getRepository(AdminUser);
  private roles = () => this.ds.getRepository(AdminRole);

  private sign(user: AdminUser) {
    const payload: AdminJwt = { sub: user.id, ver: user.tokenVersion };
    return this.jwt.signAsync(payload, { audience: ADMIN_AUDIENCE, expiresIn: `${env.ADMIN_SESSION_HOURS}h` });
  }

  private async load(id: string) {
    const user = await this.users().findOne({ where: { id }, relations: { role: true } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  /** Creates the first Super Admin. Needs ADMIN_SETUP_KEY and works only while no active Super Admin exists. */
  async bootstrap(key: string | undefined, input: { name: string; email: string }) {
    if (!env.ADMIN_SETUP_KEY) throw new NotFoundException('Setup is turned off. Set ADMIN_SETUP_KEY in the API .env to use it.');
    if (!key || !safeEqual(key, env.ADMIN_SETUP_KEY)) throw new ForbiddenException('Wrong setup key');
    return this.ds.transaction(async (m) => {
      const role = await m.getRepository(AdminRole).findOneByOrFail({ isSystem: true });
      await m.query('SELECT pg_advisory_xact_lock(hashtext($1))', [USERS_LOCK]);
      if (await this.activeSuperAdmins(m)) throw new ConflictException('A Super Admin already exists. Log in, or ask them to add you.');
      return this.insertUser(m, { ...input, roleId: role.id }, null);
    });
  }

  async login(emailInput: string, password: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.users()
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .leftJoinAndSelect('u.role', 'role')
      .where('u.email = :email', { email })
      .getOne();
    if (!user || !user.active) {
      await verifyPassword(password, 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAA');
      throw new UnauthorizedException(WRONG_LOGIN);
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException(`Too many wrong passwords. Try again after ${LOCK_MINUTES} minutes or ask a Super Admin to reset it.`);
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      const failed = user.failedLogins + 1;
      await this.users().update(user.id, {
        failedLogins: failed >= MAX_FAILED ? 0 : failed,
        lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      });
      throw new UnauthorizedException(WRONG_LOGIN);
    }
    await this.users().update(user.id, { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() });
    return { token: await this.sign(user), user: publicUser(user) };
  }

  async me(id: string) {
    return publicUser(await this.load(id));
  }

  /** Sets a new password, ends every other session and returns a fresh token. */
  async changePassword(admin: AdminContext, current: string, next: string) {
    const user = await this.users().createQueryBuilder('u').addSelect('u.passwordHash').leftJoinAndSelect('u.role', 'role').where('u.id = :id', { id: admin.id }).getOneOrFail();
    if (!(await verifyPassword(current, user.passwordHash))) throw new BadRequestException('Current password is wrong');
    const problem = passwordProblem(next);
    if (problem) throw new BadRequestException(problem);
    if (current === next) throw new BadRequestException('New password must be different from the current one');
    user.passwordHash = await hashPassword(next);
    user.mustChangePassword = false;
    user.tokenVersion += 1;
    await this.users().save(user);
    return { token: await this.sign(user), user: publicUser(user) };
  }

  // ---------- users

  async listUsers() {
    const users = await this.users().find({ relations: { role: true }, order: { createdAt: 'ASC' } });
    return users.map(publicUser);
  }

  async createUser(by: AdminContext, input: UserInput) {
    return this.ds.transaction((m) => this.insertUser(m, input, by.id));
  }

  private async insertUser(m: EntityManager, input: UserInput, createdBy: string | null) {
    const email = input.email.trim().toLowerCase();
    const role = await m.getRepository(AdminRole).findOneBy({ id: input.roleId });
    if (!role) throw new BadRequestException('Choose a role');
    if (await m.getRepository(AdminUser).existsBy({ email })) throw new ConflictException('A user with this email already exists');
    const password = tempPassword();
    const user = await m.getRepository(AdminUser).save(
      m.getRepository(AdminUser).create({ name: input.name.trim(), email, roleId: role.id, passwordHash: await hashPassword(password), mustChangePassword: true, createdBy }),
    );
    user.role = role;
    return { user: publicUser(user), tempPassword: password };
  }

  async updateUser(by: AdminContext, id: string, patch: UserPatch) {
    return this.ds.transaction(async (m) => {
      const repo = m.getRepository(AdminUser);
      await m.query('SELECT pg_advisory_xact_lock(hashtext($1))', [USERS_LOCK]);
      const user = await repo.findOne({ where: { id }, relations: { role: true } });
      if (!user) throw new NotFoundException('User not found');
      const self = user.id === by.id;
      if (self && patch.active === false) throw new BadRequestException("You can't turn off your own account");
      if (self && patch.roleId && patch.roleId !== user.roleId) throw new BadRequestException("You can't change your own role");
      let role = user.role;
      if (patch.roleId && patch.roleId !== user.roleId) {
        const next = await m.getRepository(AdminRole).findOneBy({ id: patch.roleId });
        if (!next) throw new BadRequestException('Choose a role');
        role = next;
      }
      const losesSuper = user.role.isSystem && user.active && (patch.active === false || !role.isSystem);
      if (losesSuper && (await this.activeSuperAdmins(m)) <= 1) throw new ConflictException('Keep at least one active Super Admin');
      if (patch.name !== undefined) user.name = patch.name.trim();
      if (patch.active !== undefined && patch.active !== user.active) {
        user.active = patch.active;
        user.tokenVersion += 1;
      }
      user.roleId = role.id;
      user.role = role;
      await repo.save(user);
      return publicUser(user);
    });
  }

  /** New temporary password; the user must change it at next login and is logged out everywhere. */
  async resetPassword(id: string) {
    const user = await this.load(id);
    const password = tempPassword();
    await this.users().update(id, { passwordHash: await hashPassword(password), mustChangePassword: true, tokenVersion: user.tokenVersion + 1, failedLogins: 0, lockedUntil: null });
    user.mustChangePassword = true;
    user.lockedUntil = null;
    return { user: publicUser(user), tempPassword: password };
  }

  private async activeSuperAdmins(m: EntityManager) {
    const [{ n }] = await m.query(
      `SELECT COUNT(*)::int AS n FROM ${tbl('admin_users')} u JOIN ${tbl('admin_roles')} r ON r.id = u.role_id WHERE u.active AND r.is_system`,
    );
    return n as number;
  }

  // ---------- roles

  permissions() {
    return PERMISSIONS;
  }

  async listRoles() {
    const roles = await this.roles().find({ order: { isSystem: 'DESC', name: 'ASC' } });
    const counts: { role_id: string; n: number }[] = await this.ds.query(
      `SELECT role_id, COUNT(*)::int AS n FROM ${tbl('admin_users')} GROUP BY role_id`,
    );
    return roles.map((r) => ({ ...r, users: counts.find((c) => c.role_id === r.id)?.n ?? 0 }));
  }

  private cleanPermissions(list: string[]) {
    const unknown = list.filter((p) => !PERMISSION_KEYS.includes(p));
    if (unknown.length) throw new BadRequestException(`Unknown permissions: ${unknown.join(', ')}`);
    return [...new Set(list)].filter((p) => p !== ALL);
  }

  async createRole(input: RoleInput) {
    await this.assertNameFree(input.name);
    return this.roles().save(this.roles().create({ name: input.name.trim(), description: input.description?.trim() ?? '', permissions: this.cleanPermissions(input.permissions) }));
  }

  async updateRole(id: string, input: Partial<RoleInput>) {
    const role = await this.roles().findOneBy({ id });
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSystem) throw new ConflictException("The Super Admin role can't be changed");
    if (input.name !== undefined && input.name.trim().toLowerCase() !== role.name.toLowerCase()) await this.assertNameFree(input.name);
    if (input.name !== undefined) role.name = input.name.trim();
    if (input.description !== undefined) role.description = input.description.trim();
    if (input.permissions !== undefined) role.permissions = this.cleanPermissions(input.permissions);
    return this.roles().save(role);
  }

  async deleteRole(id: string) {
    const role = await this.roles().findOneBy({ id });
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSystem) throw new ConflictException("The Super Admin role can't be deleted");
    if (await this.users().existsBy({ roleId: id })) throw new ConflictException('Move its users to another role first');
    await this.roles().delete(id);
    return { deleted: true };
  }

  private async assertNameFree(name: string) {
    const taken = await this.roles().createQueryBuilder('r').where('lower(r.name) = lower(:name)', { name: name.trim() }).getExists();
    if (taken) throw new ConflictException('A role with this name already exists');
  }
}
