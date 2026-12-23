import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  NotFoundException,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { and, eq, storeTextOverrides } from '@dukkan/db';
import { z } from 'zod';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { AuditService } from '../../../core/audit.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { ZodPipe } from '../../../common/zod.pipe';
import { isOwner } from '../../../common/utils';
import {
  STOREFRONT_TEXTS,
  STOREFRONT_TEXT_MAP,
  StorefrontTextLocale,
  validateStorefrontTextValue,
  storefrontTextKeySchema,
  STOREFRONT_TEXT_GROUPS,
} from '@dukkan/shared';

const MAX_KEYS_PER_REQUEST = 200;
const MAX_REQUEST_SIZE = 50_000;

const storeTextLocaleParam = z.enum(['ar', 'en']);

const storeTextOverrideItem = z.object({
  key: storefrontTextKeySchema,
  value: z.string().max(2000),
  locale: storeTextLocaleParam,
});

const storeTextOverrideListSchema = z
  .array(storeTextOverrideItem)
  .min(1)
  .max(MAX_KEYS_PER_REQUEST)
  .refine((items) => {
    const totalSize = JSON.stringify(items).length;
    return totalSize <= MAX_REQUEST_SIZE;
  }, 'REQUEST_TOO_LARGE');

const storeTextDeleteSchema = z.object({
  key: storefrontTextKeySchema,
  locale: storeTextLocaleParam,
});

const storeTextResetSchema = z.object({
  confirm: z.literal(true),
});

const storeTextQuerySchema = z.object({
  locale: storeTextLocaleParam.optional(),
  group: z.enum(STOREFRONT_TEXT_GROUPS).optional(),
  q: z.string().max(100).optional(),
});

function summarizeValue(value: string): string {
  if (value.length <= 40) return value;
  return value.slice(0, 37) + '…';
}

@ApiTags('merchant-store-texts')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/store-texts')
export class StoreTextsController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async list(
    @Req() req: ApiRequest,
    @Query(new ZodPipe(storeTextQuerySchema)) query: z.infer<typeof storeTextQuerySchema>,
  ) {
    const storeId = req.storeId!;
    const locale = query.locale ?? 'ar';
    const group = query.group;
    const q = query.q?.toLowerCase().trim();

    const overrides = await this.handle.db
      .select({ key: storeTextOverrides.key, value: storeTextOverrides.value })
      .from(storeTextOverrides)
      .where(and(eq(storeTextOverrides.storeId, storeId), eq(storeTextOverrides.locale, locale)));

    const overrideMap = new Map(overrides.map((o) => [o.key, o.value]));

    let entries = STOREFRONT_TEXTS.filter((e) => !e.theme);

    if (group) {
      entries = entries.filter((e) => e.group === group);
    }

    if (q) {
      entries = entries.filter(
        (e) =>
          e.key.toLowerCase().includes(q) ||
          e.descriptionAr.toLowerCase().includes(q) ||
          e.defaultAr.toLowerCase().includes(q) ||
          e.defaultEn.toLowerCase().includes(q),
      );
    }

    const catalog = entries.map((entry) => {
      const current = overrideMap.get(entry.key);
      return {
        key: entry.key,
        group: entry.group,
        descriptionAr: entry.descriptionAr,
        defaultAr: entry.defaultAr,
        defaultEn: entry.defaultEn,
        maxLength: entry.maxLength,
        placeholders: entry.placeholders,
        multiline: entry.multiline,
        current: current ?? null,
        isOverridden: current !== undefined && current !== '',
        defaultValue: locale === 'ar' ? entry.defaultAr : entry.defaultEn,
      };
    });

    return {
      locale,
      storeId,
      count: catalog.length,
      items: catalog,
    };
  }

  @Put()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async upsert(
    @Req() req: ApiRequest,
    @Body(new ZodPipe(storeTextOverrideListSchema)) items: z.infer<typeof storeTextOverrideListSchema>,
  ) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');

    const storeId = req.storeId!;
    const actorId = req.user!.sub;
    const actorEmail = req.user!.email;
    const now = new Date();

    for (const item of items) {
      const entry = STOREFRONT_TEXT_MAP[item.key];
      if (!entry) {
        throw new BadRequestException({
          message: 'VALIDATION_ERROR',
          errors: { key: [`UNKNOWN_KEY:${item.key}`] },
        });
      }

      const validation = validateStorefrontTextValue(item.key, item.value, item.locale);
      if (!validation.ok) {
        throw new BadRequestException({
          message: 'VALIDATION_ERROR',
          errors: { [item.key]: [validation.error] },
        });
      }
    }

    const existing = await this.handle.db
      .select({ key: storeTextOverrides.key, locale: storeTextOverrides.locale, value: storeTextOverrides.value })
      .from(storeTextOverrides)
      .where(eq(storeTextOverrides.storeId, storeId));

    const existingMap = new Map(
      existing.map((e) => [`${e.locale}:${e.key}`, e.value]),
    );

    for (const item of items) {
      const cacheKey = `${item.locale}:${item.key}`;
      const oldValue = existingMap.get(cacheKey);

      await this.handle.db
        .insert(storeTextOverrides)
        .values({
          storeId,
          locale: item.locale,
          key: item.key,
          value: item.value,
          updatedBy: actorId,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [storeTextOverrides.storeId, storeTextOverrides.locale, storeTextOverrides.key],
          set: {
            value: item.value,
            updatedBy: actorId,
            updatedAt: now,
          },
        });

      void this.audit.log({
        storeId,
        actorId,
        actorEmail,
        action: 'store.text_updated',
        entity: 'store_text',
        entityId: item.key,
        meta: {
          locale: item.locale,
          key: item.key,
          oldValue: oldValue ?? null,
          newValue: summarizeValue(item.value),
        },
      });
    }

    await this.cache.invalidate(storeId);

    return { ok: true, updated: items.length, storeId };
  }

  @Delete()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async remove(
    @Req() req: ApiRequest,
    @Query(new ZodPipe(storeTextDeleteSchema)) query: z.infer<typeof storeTextDeleteSchema>,
  ) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');

    const storeId = req.storeId!;
    const actorId = req.user!.sub;
    const actorEmail = req.user!.email;

    const [existing] = await this.handle.db
      .select({ value: storeTextOverrides.value })
      .from(storeTextOverrides)
      .where(
        and(
          eq(storeTextOverrides.storeId, storeId),
          eq(storeTextOverrides.locale, query.locale),
          eq(storeTextOverrides.key, query.key),
        ),
      )
      .limit(1);

    if (!existing) throw new NotFoundException('OVERRIDE_NOT_FOUND');

    await this.handle.db
      .delete(storeTextOverrides)
      .where(
        and(
          eq(storeTextOverrides.storeId, storeId),
          eq(storeTextOverrides.locale, query.locale),
          eq(storeTextOverrides.key, query.key),
        ),
      );

    void this.audit.log({
      storeId,
      actorId,
      actorEmail,
      action: 'store.text_reset',
      entity: 'store_text',
      entityId: query.key,
      meta: {
        locale: query.locale,
        key: query.key,
        oldValue: summarizeValue(existing.value),
        newValue: null,
      },
    });

    await this.cache.invalidate(storeId);

    return { ok: true, reset: query.key, storeId };
  }

  @Post('reset')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async resetAll(
    @Req() req: ApiRequest,
    @Body(new ZodPipe(storeTextResetSchema)) body: z.infer<typeof storeTextResetSchema>,
  ) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');

    const storeId = req.storeId!;
    const actorId = req.user!.sub;
    const actorEmail = req.user!.email;

    const deleted = await this.handle.db
      .delete(storeTextOverrides)
      .where(eq(storeTextOverrides.storeId, storeId));

    void this.audit.log({
      storeId,
      actorId,
      actorEmail,
      action: 'store.text_reset_all',
      entity: 'store_text',
      entityId: storeId,
      meta: { resetCount: deleted?.length ?? 0 },
    });

    await this.cache.invalidate(storeId);

    return { ok: true, resetCount: deleted?.length ?? 0, storeId };
  }
}
