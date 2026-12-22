import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Inject,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { eq } from '@dukkan/db';
import { z } from 'zod';
import { storeMembers, storeSettings, stores } from '@dukkan/db';
import { PLANS } from '@dukkan/config';
// FIX: use the shared theme option schema registry instead of a local copy
import { THEME_OPTION_SCHEMAS, themeIdSchema } from '@dukkan/shared';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { AuditService } from '../../../core/audit.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { ZodPipe } from '../../../common/zod.pipe';
import { isOwner } from '../../../common/utils';
import { assertPublicHttpUrl, UnsafeUrlError } from '../../../common/ssrf';

const FONT_IDS = [
  'notoNaskh',
  'amiri',
  'alexandria',
  'readex',
  'cairo',
  'tajawal',
  'plex',
  'cormorant',
  'manrope',
  'fraunces',
  'playfair',
  'space',
  'inter',
  'dmSans',
] as const;

const mediaRef = z
  .string()
  .max(500)
  // FIX: allow /demo/ paths used by seeded stores in addition to uploaded/external URLs
  .refine((v) => /^(https?:\/\/|\/api\/files\/|\/uploads\/|\/demo\/)/.test(v), 'INVALID_MEDIA_URL')
  .nullable();

const settingsSchema = z.object({
  store: z
    .object({
      name: z.string().min(2).max(80).optional(),
      contactEmail: z.string().email().max(160).nullable().optional(),
      contactPhone: z.string().max(40).nullable().optional(),
      domain: z.string().max(160).nullable().optional(),
      currency: z.enum(['IQD', 'USD']).optional(),
      defaultLocale: z.enum(['ar', 'en']).optional(),
    })
    .optional(),
  appearance: z
    .object({
      theme: themeIdSchema.optional(),
      primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
      radiusStyle: z.enum(['sharp', 'soft', 'round']).optional(),
      motionLevel: z.enum(['full', 'reduced', 'off']).optional(),
      fontAr: z.enum(FONT_IDS).optional(),
      fontEn: z.enum(FONT_IDS).optional(),
      logoUrl: mediaRef.optional(),
      heroTitleAr: z.string().max(200).nullable().optional(),
      heroTitleEn: z.string().max(200).nullable().optional(),
      heroSubtitleAr: z.string().max(400).nullable().optional(),
      heroSubtitleEn: z.string().max(400).nullable().optional(),
      heroImageUrl: mediaRef.optional(),
      announcementAr: z.string().max(200).nullable().optional(),
      announcementEn: z.string().max(200).nullable().optional(),
      sectionsOrder: z
        .array(z.enum(['hero', 'categories', 'featured', 'newArrivals']))
        .max(4)
        .optional()
        .refine((v) => !v || new Set(v).size === v.length, 'DUPLICATE_SECTIONS'),
      hiddenSections: z
        .array(z.enum(['hero', 'categories', 'featured', 'newArrivals']))
        .max(4)
        .optional()
        .refine((v) => !v || new Set(v).size === v.length, 'DUPLICATE_SECTIONS'),
      whatsappTemplates: z
        .object({
          pending: z.object({ ar: z.string().max(2000), en: z.string().max(2000) }).optional(),
          processing: z.object({ ar: z.string().max(2000), en: z.string().max(2000) }).optional(),
          shipped: z.object({ ar: z.string().max(2000), en: z.string().max(2000) }).optional(),
          delivered: z.object({ ar: z.string().max(2000), en: z.string().max(2000) }).optional(),
          abandoned: z.object({ ar: z.string().max(2000), en: z.string().max(2000) }).optional(),
        })
        .partial()
        .optional(),
      webhookUrl: z.union([z.string().url().max(500), z.literal('')]).nullable().optional(),
      metaTitleAr: z.string().max(200).nullable().optional(),
      metaTitleEn: z.string().max(200).nullable().optional(),
      themeOptions: z
        .record(z.string(), z.record(z.string(), z.unknown()))
        .optional()
        .superRefine((val, ctx) => {
          if (!val) return;
          for (const [themeId, opts] of Object.entries(val)) {
            const schema = (THEME_OPTION_SCHEMAS as Record<string, z.ZodTypeAny>)[themeId];
            if (!schema) continue;
            const parsed = schema.safeParse(opts);
            if (!parsed.success) {
              for (const issue of parsed.error.issues) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: [themeId, ...issue.path],
                  message: issue.message,
                });
              }
            }
          }
        }),
    })
    .optional(),
});

@ApiTags('merchant-settings')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/settings')
export class SettingsController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async get(@Req() req: ApiRequest) {
    const [row] = await this.handle.db
      .select({ store: stores, settings: storeSettings })
      .from(stores)
      .innerJoin(storeSettings, eq(storeSettings.storeId, stores.id))
      .where(eq(stores.id, req.storeId!))
      .limit(1);
    if (!row) throw new BadRequestException('STORE_NOT_FOUND');
    const members = await this.handle.db
      .select()
      .from(storeMembers)
      .where(eq(storeMembers.storeId, req.storeId!));
    return {
      store: row.store,
      settings: row.settings,
      plan: { id: row.store.plan, ...PLANS[row.store.plan] },
      memberRole: req.memberRole,
      membersCount: members.length,
    };
  }

  @Patch()
  async update(@Req() req: ApiRequest, @Body(new ZodPipe(settingsSchema)) body: z.infer<typeof settingsSchema>) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    if (body.store) {
      const patch = Object.fromEntries(Object.entries(body.store).filter(([, v]) => v !== undefined));
      if (Object.keys(patch).length) {
        await this.handle.db.update(stores).set({ ...patch, updatedAt: new Date() }).where(eq(stores.id, req.storeId!));
      }
    }
    if (body.appearance) {
      const patch = Object.fromEntries(Object.entries(body.appearance).filter(([, v]) => v !== undefined));
      // FIX(A11): block SSRF — a webhook URL must be a public http(s) destination.
      if (typeof patch.webhookUrl === 'string' && patch.webhookUrl.trim()) {
        try {
          await assertPublicHttpUrl(patch.webhookUrl);
        } catch (error) {
          if (error instanceof UnsafeUrlError) {
            throw new BadRequestException({ message: 'INVALID_WEBHOOK_URL', reason: error.message });
          }
          throw error;
        }
      }
      if (patch.themeOptions) {
        const [existing] = await this.handle.db
          .select({ themeOptions: storeSettings.themeOptions })
          .from(storeSettings)
          .where(eq(storeSettings.storeId, req.storeId!))
          .limit(1);
        patch.themeOptions = {
          ...(existing?.themeOptions ?? {}),
          ...(patch.themeOptions as Record<string, Record<string, unknown>>),
        };
      }
      if (Object.keys(patch).length) {
        await this.handle.db
          .update(storeSettings)
          .set({ ...patch, updatedAt: new Date() })
          .where(eq(storeSettings.storeId, req.storeId!));
      }
    }
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({
      storeId: req.storeId!,
      actorEmail: req.user!.email,
      action: 'store.settings_updated',
      entity: 'store',
      entityId: req.storeId!,
    });
    return this.get(req);
  }
}
