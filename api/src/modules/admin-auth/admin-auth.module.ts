import { Body, Controller, Delete, Get, Headers, HttpCode, Module, Param, ParseUUIDPipe, Patch, Post, Res } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';
import type { Response } from 'express';
import { env, isProd } from '../../config/env';
import { ADMIN_COOKIE, AdminAuthGuard, AdminPublic, AnyAdmin, CurrentAdmin, Perm, type AdminContext } from './admin-auth.guard';
import { AdminAuthService } from './admin-auth.service';

export class BootstrapDto {
  @IsString()
  @Length(2, 80)
  name: string;

  @IsEmail()
  @MaxLength(160)
  email: string;
}

export class LoginDto {
  @IsEmail()
  @MaxLength(160)
  email: string;

  @IsString()
  @Length(1, 128)
  password: string;
}

export class ChangePasswordDto {
  @IsString()
  @Length(1, 128)
  currentPassword: string;

  @IsString()
  @Length(1, 128)
  newPassword: string;
}

export class CreateUserDto extends BootstrapDto {
  @IsUUID()
  roleId: string;
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;

  @IsOptional()
  @IsUUID()
  roleId?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class RoleDto {
  @IsString()
  @Length(2, 60)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  permissions: string[];
}

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  @Length(2, 60)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  permissions?: string[];
}

const cookie = { httpOnly: true, sameSite: 'lax' as const, secure: isProd, path: '/' };
const setSession = (res: Response, token: string) => res.cookie(ADMIN_COOKIE, token, { ...cookie, maxAge: env.ADMIN_SESSION_HOURS * 3_600_000 });

@ApiTags('admin · auth')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly service: AdminAuthService) {}

  /** One-time: create the first Super Admin. Returns a temporary password to change at first login. */
  @Post('bootstrap')
  @AdminPublic()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiHeader({ name: 'x-setup-key', required: true, description: 'Value of ADMIN_SETUP_KEY in the API .env' })
  bootstrap(@Headers('x-setup-key') key: string | undefined, @Body() dto: BootstrapDto) {
    return this.service.bootstrap(key, dto);
  }

  /** Sets the session cookie, and returns the token for Swagger / API clients (Authorization: Bearer …). */
  @Post('login')
  @AdminPublic()
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { token, user } = await this.service.login(dto.email, dto.password);
    setSession(res, token);
    return { accessToken: token, user };
  }

  @Post('logout')
  @AdminPublic()
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(ADMIN_COOKIE, cookie);
    return { ok: true };
  }

  @Get('me')
  @AnyAdmin()
  me(@CurrentAdmin() admin: AdminContext) {
    return this.service.me(admin.id);
  }

  /** Also logs out every other session of this user. */
  @Post('change-password')
  @AnyAdmin()
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async changePassword(@CurrentAdmin() admin: AdminContext, @Body() dto: ChangePasswordDto, @Res({ passthrough: true }) res: Response) {
    const { token, user } = await this.service.changePassword(admin, dto.currentPassword, dto.newPassword);
    setSession(res, token);
    return { accessToken: token, user };
  }
}

@ApiTags('admin · users & roles')
@Perm('users.manage')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly service: AdminAuthService) {}

  @Get()
  list() {
    return this.service.listUsers();
  }

  /** Returns a temporary password once. Share it with the person; they must change it at first login. */
  @Post()
  create(@CurrentAdmin() admin: AdminContext, @Body() dto: CreateUserDto) {
    return this.service.createUser(admin, dto);
  }

  @Patch(':id')
  update(@CurrentAdmin() admin: AdminContext, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.service.updateUser(admin, id, dto);
  }

  @Post(':id/reset-password')
  @HttpCode(200)
  resetPassword(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.resetPassword(id);
  }
}

@ApiTags('admin · users & roles')
@Perm('users.manage')
@Controller('admin/roles')
export class AdminRolesController {
  constructor(private readonly service: AdminAuthService) {}

  @Get()
  list() {
    return this.service.listRoles();
  }

  /** Every permission a role can hold, grouped for the role editor. */
  @Get('permissions')
  permissions() {
    return this.service.permissions();
  }

  @Post()
  create(@Body() dto: RoleDto) {
    return this.service.createRole(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoleDto) {
    return this.service.updateRole(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteRole(id);
  }
}

@Module({
  imports: [JwtModule.register({ secret: env.JWT_SECRET, signOptions: { algorithm: 'HS256' }, verifyOptions: { algorithms: ['HS256'] } })],
  controllers: [AdminAuthController, AdminUsersController, AdminRolesController],
  providers: [AdminAuthService, { provide: APP_GUARD, useClass: AdminAuthGuard }],
})
export class AdminAuthModule {}
