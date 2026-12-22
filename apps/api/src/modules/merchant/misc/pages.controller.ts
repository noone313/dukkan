import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { and, desc, eq } from '@dukkan/db';
import sanitizeHtml from 'sanitize-html';
import { z } from 'zod';
import { pages } from '@dukkan/db';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { AuditService } from '../../../core/audit.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { ZodPipe } from '../../../common/zod.pipe';
import { isOwner } from '../../../common/utils';

const pageSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,60}$/),
  titleAr: z.string().min(1).max(120),
  titleEn: z.string().min(1).max(120),
  bodyAr: z.string().max(50_000),
  bodyEn: z.string().max(50_000),
  isPublished: z.boolean().default(true),
});

function clean(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'strong', 'em', 'u', 'h2', 'h3', 'ul', 'ol', 'li', 'a', 'blockquote', 'img'],
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    // FIX(A11): links opened in a new tab never get a handle on window.opener.
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: attribs.target === '_blank' ? { ...attribs, rel: 'noopener noreferrer' } : attribs,
      }),
    },
  });
}

@ApiTags('merchant-pages')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/pages')
export class PagesController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@Req() req: ApiRequest) {
    const items = await this.handle.db
      .select()
      .from(pages)
      .where(eq(pages.storeId, req.storeId!))
      .orderBy(desc(pages.createdAt));
    return { items };
  }

  @Post()
  async create(@Req() req: ApiRequest, @Body(new ZodPipe(pageSchema)) body: z.infer<typeof pageSchema>) {
    const [existing] = await this.handle.db
      .select({ id: pages.id })
      .from(pages)
      .where(and(eq(pages.storeId, req.storeId!), eq(pages.slug, body.slug)))
      .limit(1);
    if (existing) throw new BadRequestException('SLUG_TAKEN');
    const [row] = await this.handle.db
      .insert(pages)
      .values({
        storeId: req.storeId!,
        slug: body.slug,
        titleAr: body.titleAr,
        titleEn: body.titleEn,
        bodyAr: clean(body.bodyAr),
        bodyEn: clean(body.bodyEn),
        isPublished: body.isPublished,
      })
      .returning();
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'page.created', entity: 'page', entityId: row!.id });
    return { page: row };
  }

  @Patch(':id')
  async update(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(pageSchema)) body: z.infer<typeof pageSchema>,
  ) {
    const [row] = await this.handle.db
      .update(pages)
      .set({
        slug: body.slug,
        titleAr: body.titleAr,
        titleEn: body.titleEn,
        bodyAr: clean(body.bodyAr),
        bodyEn: clean(body.bodyEn),
        isPublished: body.isPublished,
        updatedAt: new Date(),
      })
      .where(and(eq(pages.id, id), eq(pages.storeId, req.storeId!)))
      .returning();
    if (!row) throw new BadRequestException('PAGE_NOT_FOUND');
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'page.updated', entity: 'page', entityId: id });
    return { page: row };
  }

  @Delete(':id')
  async remove(@Req() req: ApiRequest, @Param('id') id: string) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    await this.handle.db.delete(pages).where(and(eq(pages.id, id), eq(pages.storeId, req.storeId!)));
    await this.cache.invalidate(req.storeId!);
    return { ok: true };
  }
}
