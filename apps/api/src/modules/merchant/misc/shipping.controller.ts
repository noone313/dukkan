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
import { and, asc, eq } from '@dukkan/db';
import { z } from 'zod';
import { paymentMethods, shippingMethods } from '@dukkan/db';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { ZodPipe } from '../../../common/zod.pipe';
import { isOwner, money } from '../../../common/utils';

const shippingSchema = z.object({
  nameAr: z.string().min(1).max(80),
  nameEn: z.string().min(1).max(80),
  fee: z.number().min(0).max(1_000_000),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

@ApiTags('merchant-shipping')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/shipping')
export class ShippingController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
  ) {}

  @Get()
  async list(@Req() req: ApiRequest) {
    const items = await this.handle.db
      .select()
      .from(shippingMethods)
      .where(eq(shippingMethods.storeId, req.storeId!))
      .orderBy(asc(shippingMethods.sortOrder));
    return { items };
  }

  @Post()
  async create(@Req() req: ApiRequest, @Body(new ZodPipe(shippingSchema)) body: z.infer<typeof shippingSchema>) {
    const [row] = await this.handle.db
      .insert(shippingMethods)
      .values({ storeId: req.storeId!, ...body, fee: money(body.fee) })
      .returning();
    await this.cache.invalidate(req.storeId!);
    return { method: row };
  }

  @Patch(':id')
  async update(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(shippingSchema)) body: z.infer<typeof shippingSchema>,
  ) {
    const [row] = await this.handle.db
      .update(shippingMethods)
      .set({ ...body, fee: money(body.fee) })
      .where(and(eq(shippingMethods.id, id), eq(shippingMethods.storeId, req.storeId!)))
      .returning();
    if (!row) throw new BadRequestException('METHOD_NOT_FOUND');
    await this.cache.invalidate(req.storeId!);
    return { method: row };
  }

  @Delete(':id')
  async remove(@Req() req: ApiRequest, @Param('id') id: string) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    await this.handle.db
      .delete(shippingMethods)
      .where(and(eq(shippingMethods.id, id), eq(shippingMethods.storeId, req.storeId!)));
    await this.cache.invalidate(req.storeId!);
    return { ok: true };
  }
}

const toggleSchema = z.object({ isActive: z.boolean() });

@ApiTags('merchant-payment-methods')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/payment-methods')
export class PaymentMethodsController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
  ) {}

  @Get()
  async list(@Req() req: ApiRequest) {
    const items = await this.handle.db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.storeId, req.storeId!));
    return { items };
  }

  @Patch(':id')
  async toggle(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(toggleSchema)) body: z.infer<typeof toggleSchema>,
  ) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    const [row] = await this.handle.db
      .update(paymentMethods)
      .set({ isActive: body.isActive })
      .where(and(eq(paymentMethods.id, id), eq(paymentMethods.storeId, req.storeId!)))
      .returning();
    if (!row) throw new BadRequestException('METHOD_NOT_FOUND');
    await this.cache.invalidate(req.storeId!);
    return { method: row };
  }
}
