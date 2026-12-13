import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { apiKeys } from '@dukkan/db';
import { eq } from 'drizzle-orm';
import { DB, type DbHandle } from '../core/db.module';
import { Inject } from '@nestjs/common';
import { sha256 } from './utils';
import type { ApiRequest } from './types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    const token =
      (req.cookies as Record<string, string> | undefined)?.['access_token'] ??
      (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined);
    if (!token) throw new UnauthorizedException('UNAUTHORIZED');
    try {
      const payload = this.jwt.verify(token);
      if (payload?.type !== 'user') throw new Error('wrong token type');
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('UNAUTHORIZED');
    }
  }
}

@Injectable()
export class StoreAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    const storeId = (req.headers['x-store-id'] as string | undefined) ?? (req.query.storeId as string | undefined);
    if (!req.user) throw new UnauthorizedException('UNAUTHORIZED');
    if (!storeId) throw new ForbiddenException('STORE_REQUIRED');
    if (!req.user.isSuperAdmin && !req.user.stores.some((s) => s.id === storeId)) {
      throw new ForbiddenException('STORE_FORBIDDEN');
    }
    req.storeId = storeId;
    req.memberRole = req.user.isSuperAdmin
      ? 'super_admin'
      : req.user.stores.find((s) => s.id === storeId)?.role;
    return true;
  }
}

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    if (!req.user?.isSuperAdmin) throw new ForbiddenException('SUPER_ADMIN_ONLY');
    return true;
  }
}

@Injectable()
export class CustomerAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    const token = (req.cookies as Record<string, string> | undefined)?.['customer_access'];
    if (!token) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    try {
      const payload = this.jwt.verify(token);
      if (payload?.type !== 'customer') throw new Error('wrong token type');
      req.customer = payload;
      return true;
    } catch {
      throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    }
  }
}

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    const key = req.headers['x-api-key'];
    if (!key || typeof key !== 'string') throw new UnauthorizedException('API_KEY_REQUIRED');
    const [row] = await this.handle.db
      .select({ id: apiKeys.id, storeId: apiKeys.storeId })
      .from(apiKeys)
      .where(eq(apiKeys.keyHash, sha256(key)))
      .limit(1);
    if (!row) throw new UnauthorizedException('API_KEY_INVALID');
    req.apiStoreId = row.storeId;
    void this.handle.db
      .update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, row.id))
      .catch(() => undefined);
    return true;
  }
}

export function cookieOptions(config: ConfigService, maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: config.get('COOKIE_SECURE') === 'true',
    domain: config.get('COOKIE_DOMAIN') || undefined,
    path: '/',
    maxAge: maxAgeSeconds * 1000,
  };
}
