import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from '@node-rs/argon2';
import { and, eq, gt, sql } from '@dukkan/db';
import {
  passwordResetTokens,
  paymentMethods,
  shippingMethods,
  storeMembers,
  storeSettings,
  stores,
  users,
} from '@dukkan/db';
import { DB, type DbHandle } from '../../core/db.module';
import { AuditService } from '../../core/audit.service';
import { MailerService } from '../../core/mailer.service';
import { newToken } from '../../common/utils';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  tokenVersion: number;
  stores: { id: string; name: string; slug: string; role: string; status: string; plan: string }[];
}

export interface Tokens {
  access: string;
  refresh: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly mailer: MailerService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  async loadSessionUser(userId: string): Promise<SessionUser> {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw new UnauthorizedException('UNAUTHORIZED');
    const memberships = await this.db
      .select({
        id: stores.id,
        name: stores.name,
        slug: stores.slug,
        role: storeMembers.role,
        status: stores.status,
        plan: stores.plan,
      })
      .from(storeMembers)
      .innerJoin(stores, eq(stores.id, storeMembers.storeId))
      .where(eq(storeMembers.userId, user.id));
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      isSuperAdmin: user.isSuperAdmin,
      tokenVersion: user.tokenVersion,
      stores: memberships,
    };
  }

  private signTokens(user: SessionUser): Tokens {
    const payload = {
      sub: user.id,
      type: 'user' as const,
      email: user.email,
      name: user.name,
      isSuperAdmin: user.isSuperAdmin,
      tv: user.tokenVersion,
      stores: user.stores.map((s) => ({ id: s.id, role: s.role })),
    };
    const access = this.jwt.sign(payload);
    const refresh = this.jwt.sign(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh',
      expiresIn: Number(this.config.get('REFRESH_TOKEN_TTL') ?? 604800),
    });
    return { access, refresh };
  }

  async register(input: {
    name: string;
    email: string;
    password: string;
    storeName: string;
    storeSlug: string;
  }): Promise<{ user: SessionUser; tokens: Tokens }> {
    const email = input.email.toLowerCase().trim();
    const slug = input.storeSlug.toLowerCase().trim();

    const [existingEmail] = await this.db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existingEmail) throw new ConflictException('EMAIL_TAKEN');
    const [existingSlug] = await this.db.select({ id: stores.id }).from(stores).where(eq(stores.slug, slug)).limit(1);
    if (existingSlug) throw new ConflictException('SLUG_TAKEN');

    const passwordHash = await hash(input.password);

    const userId = await this.db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ email, name: input.name.trim(), passwordHash })
        .returning({ id: users.id });
      const [store] = await tx
        .insert(stores)
        .values({
          slug,
          name: input.storeName.trim(),
          status: 'pending',
          plan: 'free',
          currency: 'IQD',
          defaultLocale: 'ar',
          contactEmail: email,
        })
        .returning({ id: stores.id });
      if (!user || !store) throw new Error('REGISTRATION_FAILED');
      await tx.insert(storeMembers).values({ storeId: store.id, userId: user.id, role: 'merchant_owner' });
      await tx.insert(storeSettings).values({
        storeId: store.id,
        theme: 'minimal',
        primaryColor: '#0d9488',
        heroTitleAr: input.storeName,
        heroTitleEn: input.storeName,
        announcementAr: 'أهلًا بكم في متجرنا الجديد',
        announcementEn: 'Welcome to our new store',
      });
      await tx.insert(paymentMethods).values([
        { storeId: store.id, type: 'card', nameAr: 'بطاقة ائتمان / ماستر', nameEn: 'Credit / Debit Card' },
        { storeId: store.id, type: 'cod', nameAr: 'الدفع عند الاستلام', nameEn: 'Cash on Delivery' },
      ]);
      await tx.insert(shippingMethods).values({
        storeId: store.id,
        nameAr: 'توصيل عادي',
        nameEn: 'Standard Shipping',
        fee: '5000',
        sortOrder: 1,
      });
      return user.id;
    });

    await this.audit.log({
      storeId: null,
      actorId: userId,
      actorEmail: email,
      action: 'merchant.registered',
      entity: 'store',
      meta: { slug },
    });

    const user = await this.loadSessionUser(userId);
    return { user, tokens: this.signTokens(user) };
  }

  async login(email: string, password: string): Promise<{ user: SessionUser; tokens: Tokens }> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
      .limit(1);
    if (!user) throw new UnauthorizedException('INVALID_CREDENTIALS');
    const ok = await verify(user.passwordHash, password).catch(() => false);
    if (!ok) throw new UnauthorizedException('INVALID_CREDENTIALS');
    const sessionUser = await this.loadSessionUser(user.id);
    if (
      !sessionUser.isSuperAdmin &&
      sessionUser.stores.length > 0 &&
      sessionUser.stores.every((s) => s.status === 'suspended')
    ) {
      throw new ForbiddenException('STORE_SUSPENDED');
    }
    return { user: sessionUser, tokens: this.signTokens(sessionUser) };
  }

  async refresh(refreshToken: string): Promise<{ user: SessionUser; tokens: Tokens }> {
    let payload: { sub?: string; type?: string; tv?: number };
    try {
      payload = this.jwt.verify(refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh',
      });
    } catch {
      throw new UnauthorizedException('UNAUTHORIZED');
    }
    if (payload.type !== 'user' || !payload.sub) throw new UnauthorizedException('UNAUTHORIZED');
    const user = await this.loadSessionUser(payload.sub);
    if (payload.tv !== user.tokenVersion) throw new UnauthorizedException('UNAUTHORIZED');
    return { user, tokens: this.signTokens(user) };
  }

  /** FIX(A11): logout revokes the session server-side by bumping the user's token version. */
  async logout(accessToken?: string, refreshToken?: string): Promise<void> {
    let userId: string | null = null;
    if (accessToken) {
      try {
        const payload = this.jwt.verify(accessToken);
        if (payload?.type === 'user' && typeof payload.sub === 'string') userId = payload.sub;
      } catch {
        /* expired access token — fall back to the refresh cookie */
      }
    }
    if (!userId && refreshToken) {
      try {
        const payload = this.jwt.verify(refreshToken, {
          secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh',
        });
        if (payload?.type === 'user' && typeof payload.sub === 'string') userId = payload.sub;
      } catch {
        /* unauthenticated logout: nothing to revoke */
      }
    }
    if (!userId) return;
    await this.db
      .update(users)
      .set({ tokenVersion: sql`${users.tokenVersion} + 1`, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async forgotPassword(email: string): Promise<void> {
    const [user] = await this.db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
      .limit(1);
    if (!user) return;
    const token = newToken(24);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await this.db.insert(passwordResetTokens).values({ userId: user.id, token, expiresAt });
    const webUrl = this.config.get<string>('WEB_URL') ?? 'http://localhost:3000';
    await this.mailer.sendPasswordReset(user.email, `${webUrl}/ar/reset-password?token=${token}`);
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const [row] = await this.db
      .select()
      .from(passwordResetTokens)
      .where(and(eq(passwordResetTokens.token, token), gt(passwordResetTokens.expiresAt, new Date())))
      .limit(1);
    if (!row) throw new BadRequestException('TOKEN_INVALID');
    const passwordHash = await hash(password);
    await this.db
      .update(users)
      .set({ passwordHash, tokenVersion: sql`${users.tokenVersion} + 1`, updatedAt: new Date() })
      .where(eq(users.id, row.userId));
    await this.db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, row.userId));
    await this.audit.log({ actorId: row.userId, actorEmail: '', action: 'auth.password_reset', entity: 'user' });
  }
}
