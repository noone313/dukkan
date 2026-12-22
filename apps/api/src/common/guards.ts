import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { and, apiKeys, customers, eq, storeMembers, stores, users } from '@dukkan/db';
import { DB, type DbHandle } from '../core/db.module';
import { sha256 } from './utils';
import type { ApiRequest } from './types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    @Inject(DB) private readonly handle: DbHandle,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    const token =
      (req.cookies as Record<string, string> | undefined)?.['access_token'] ??
      (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined);
    if (!token) throw new UnauthorizedException('UNAUTHORIZED');
    try {
      const payload = this.jwt.verify(token);
      if (payload?.type !== 'user') throw new Error('wrong token type');
      // FIX(A11): reject tokens issued before the last logout / password reset.
      const [row] = await this.handle.db
        .select({ tokenVersion: users.tokenVersion })
        .from(users)
        .where(eq(users.id, payload.sub))
        .limit(1);
      if (!row || payload.tv !== row.tokenVersion) throw new Error('revoked token');
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('UNAUTHORIZED');
    }
  }
}

@Injectable()
export class StoreAccessGuard implements CanActivate {
  constructor(@Inject(DB) private readonly handle: DbHandle) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    const storeId = (req.headers['x-store-id'] as string | undefined) ?? (req.query.storeId as string | undefined);
    if (!req.user) throw new UnauthorizedException('UNAUTHORIZED');
    if (!storeId) throw new ForbiddenException('STORE_REQUIRED');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(storeId)) {
      throw new ForbiddenException('STORE_FORBIDDEN');
    }
    if (req.user.isSuperAdmin) {
      const [store] = await this.handle.db
        .select({ id: stores.id })
        .from(stores)
        .where(eq(stores.id, storeId))
        .limit(1);
      if (!store) throw new ForbiddenException('STORE_FORBIDDEN');
      req.storeId = storeId;
      req.memberRole = 'super_admin';
      return true;
    }
    // FIX(A11): read the live membership and store status instead of trusting the JWT snapshot.
    // Removed staff lose access immediately, role changes apply immediately, and suspended
    // stores are blocked even while an old access token is still valid.
    const [row] = await this.handle.db
      .select({ role: storeMembers.role, status: stores.status })
      .from(storeMembers)
      .innerJoin(stores, eq(stores.id, storeMembers.storeId))
      .where(and(eq(storeMembers.storeId, storeId), eq(storeMembers.userId, req.user.sub)))
      .limit(1);
    if (!row) throw new ForbiddenException('STORE_FORBIDDEN');
    if (row.status === 'suspended') throw new ForbiddenException('STORE_SUSPENDED');
    req.storeId = storeId;
    req.memberRole = row.role;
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
  constructor(
    private readonly jwt: JwtService,
    @Inject(DB) private readonly handle: DbHandle,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    const token = (req.cookies as Record<string, string> | undefined)?.['customer_access'];
    if (!token) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    try {
      const payload = this.jwt.verify(token);
      if (payload?.type !== 'customer') throw new Error('wrong token type');
      const [row] = await this.handle.db
        .select({ tokenVersion: customers.tokenVersion })
        .from(customers)
        .where(and(eq(customers.id, payload.sub), eq(customers.storeId, payload.storeId)))
        .limit(1);
      if (!row || payload.tv !== row.tokenVersion) throw new Error('revoked token');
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
