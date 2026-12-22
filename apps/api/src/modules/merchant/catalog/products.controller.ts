import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ProductsService } from './products.service';
import { ZodPipe } from '../../../common/zod.pipe';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { isOwner } from '../../../common/utils';

const variantSchema = z.object({
  nameAr: z.string().min(1).max(60),
  nameEn: z.string().min(1).max(60),
  sku: z.string().max(80).optional(),
  price: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0).max(1_000_000),
});

const productSchema = z.object({
  nameAr: z.string().min(1).max(160),
  nameEn: z.string().min(1).max(160),
  descriptionAr: z.string().max(5000).optional(),
  descriptionEn: z.string().max(5000).optional(),
  sku: z.string().max(80).optional(),
  price: z.number().min(0).max(10_000_000),
  salePrice: z.number().min(0).max(10_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(10_000_000),
  status: z.enum(['draft', 'active', 'archived']),
  isFeatured: z.boolean().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  images: z
    .array(
      z
        .string()
        .max(500)
        .refine((v) => /^(https?:\/\/|\/api\/files\/)/.test(v), 'INVALID_MEDIA_URL'),
    )
    .max(8)
    .optional(),
  seoTitleAr: z.string().max(160).optional(),
  seoTitleEn: z.string().max(160).optional(),
  seoDescriptionAr: z.string().max(300).optional(),
  seoDescriptionEn: z.string().max(300).optional(),
  variants: z.array(variantSchema).max(20).optional(),
});

const bulkSchema = z.object({
  action: z.enum(['delete', 'active', 'archived', 'draft']),
  ids: z.array(z.string().uuid()).min(1).max(200),
});

const importSchema = z.object({ csv: z.string().min(5).max(2_000_000) });

@ApiTags('merchant-products')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Req() req: ApiRequest, @Query() query: Record<string, string>) {
    return this.products.list(req.storeId!, query);
  }

  @Get('export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="products.csv"')
  async exportCsv(@Req() req: ApiRequest) {
    return this.products.exportCsv(req.storeId!);
  }

  @Post('import')
  importCsv(@Req() req: ApiRequest, @Body(new ZodPipe(importSchema)) body: z.infer<typeof importSchema>) {
    return this.products.importCsv(req.storeId!, req.user!.email, body.csv);
  }

  @Post('bulk')
  bulk(@Req() req: ApiRequest, @Body(new ZodPipe(bulkSchema)) body: z.infer<typeof bulkSchema>) {
    // FIX(A11): destructive actions are owner-only; staff can still manage status changes.
    if (body.action === 'delete' && !isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    return this.products.bulk(req.storeId!, req.user!.email, body.action, body.ids);
  }

  @Post()
  create(@Req() req: ApiRequest, @Body(new ZodPipe(productSchema)) body: z.infer<typeof productSchema>) {
    return this.products.create(req.storeId!, req.user!.email, body);
  }

  @Get(':id')
  get(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.products.get(req.storeId!, id);
  }

  @Patch(':id')
  update(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(productSchema)) body: z.infer<typeof productSchema>,
  ) {
    return this.products.update(req.storeId!, req.user!.email, id, body);
  }

  @Delete(':id')
  remove(@Req() req: ApiRequest, @Param('id') id: string) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    return this.products.remove(req.storeId!, req.user!.email, id);
  }
}
