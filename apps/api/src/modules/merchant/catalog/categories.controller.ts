import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { and, asc, count, eq, sql } from '@dukkan/db';
import { z } from 'zod';
import { categories, products } from '@dukkan/db';
import { makeSlug } from '@dukkan/config';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { AuditService } from '../../../core/audit.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { ZodPipe } from '../../../common/zod.pipe';

const categorySchema = z.object({
  nameAr: z.string().min(1).max(80),
  nameEn: z.string().min(1).max(80),
  parentId: z.string().uuid().nullable().optional(),
  imageUrl: z
    .string()
    .max(500)
    .refine((v) => /^(https?:\/\/|\/api\/files\/)/.test(v), 'INVALID_MEDIA_URL')
    .nullable()
    .optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

@ApiTags('merchant-categories')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/categories')
export class CategoriesController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  @Get()
  async list(@Req() req: ApiRequest) {
    const rows = await this.db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        slug: categories.slug,
        nameAr: categories.nameAr,
        nameEn: categories.nameEn,
        imageUrl: categories.imageUrl,
        sortOrder: categories.sortOrder,
        productCount: sql<number>`(select count(*) from products p where p.category_id = ${categories.id})`,
      })
      .from(categories)
      .where(eq(categories.storeId, req.storeId!))
      .orderBy(asc(categories.sortOrder), asc(categories.nameEn));
    return { items: rows };
  }

  @Post()
  async create(@Req() req: ApiRequest, @Body(new ZodPipe(categorySchema)) body: z.infer<typeof categorySchema>) {
    const slug = await this.uniqueSlug(req.storeId!, body.nameEn);
    if (body.parentId) await this.assertParent(req.storeId!, body.parentId);
    const [row] = await this.db
      .insert(categories)
      .values({
        storeId: req.storeId!,
        parentId: body.parentId ?? null,
        slug,
        nameAr: body.nameAr.trim(),
        nameEn: body.nameEn.trim(),
        imageUrl: body.imageUrl ?? null,
        sortOrder: body.sortOrder ?? 0,
      })
      .returning();
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'category.created', entity: 'category', entityId: row!.id });
    return { category: row };
  }

  @Patch(':id')
  async update(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(categorySchema)) body: z.infer<typeof categorySchema>,
  ) {
    await this.getOwned(req.storeId!, id);
    if (body.parentId) {
      if (body.parentId === id) throw new BadRequestException('INVALID_PARENT');
      await this.assertParent(req.storeId!, body.parentId);
      await this.assertNoCycle(req.storeId!, id, body.parentId);
    }
    const slug = await this.uniqueSlug(req.storeId!, body.nameEn, id);
    await this.db
      .update(categories)
      .set({
        parentId: body.parentId ?? null,
        slug,
        nameAr: body.nameAr.trim(),
        nameEn: body.nameEn.trim(),
        imageUrl: body.imageUrl ?? null,
        sortOrder: body.sortOrder ?? 0,
      })
      .where(and(eq(categories.id, id), eq(categories.storeId, req.storeId!)));
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'category.updated', entity: 'category', entityId: id });
    return { ok: true };
  }

  @Delete(':id')
  async remove(@Req() req: ApiRequest, @Param('id') id: string) {
    await this.getOwned(req.storeId!, id);
    await this.db.update(products).set({ categoryId: null }).where(eq(products.categoryId, id));
    await this.db.update(categories).set({ parentId: null }).where(eq(categories.parentId, id));
    await this.db.delete(categories).where(and(eq(categories.id, id), eq(categories.storeId, req.storeId!)));
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'category.deleted', entity: 'category', entityId: id });
    return { ok: true };
  }

  private async getOwned(storeId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(categories)
      .where(and(eq(categories.id, id), eq(categories.storeId, storeId)))
      .limit(1);
    if (!row) throw new BadRequestException('CATEGORY_NOT_FOUND');
    return row;
  }

  private async assertParent(storeId: string, parentId: string) {
    await this.getOwned(storeId, parentId);
  }

  private async assertNoCycle(storeId: string, id: string, newParentId: string) {
    let current: string | null = newParentId;
    let guard = 0;
    while (current && guard < 10) {
      if (current === id) throw new BadRequestException('INVALID_PARENT');
      const [row]: { parentId: string | null }[] = await this.db
        .select({ parentId: categories.parentId })
        .from(categories)
        .where(and(eq(categories.id, current), eq(categories.storeId, storeId)))
        .limit(1);
      current = row?.parentId ?? null;
      guard++;
    }
  }

  private async uniqueSlug(storeId: string, base: string, excludeId?: string) {
    let slug = makeSlug(base, 'category');
    let attempt = 1;
    for (;;) {
      const [existing] = await this.db
        .select({ id: categories.id })
        .from(categories)
        .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
        .limit(1);
      if (!existing || existing.id === excludeId) return slug;
      attempt += 1;
      slug = `${makeSlug(base, 'category')}-${attempt}`;
    }
  }
}
