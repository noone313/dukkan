import { Body, Controller, Get, Param, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { OrdersService } from './orders.service';
import { ZodPipe } from '../../../common/zod.pipe';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import type { OrderStatus } from '@dukkan/config';

const statusSchema = z.object({
  status: z.enum(['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']),
});
const shipmentSchema = z.object({
  carrier: z.string().min(1).max(80),
  trackingNumber: z.string().max(80).optional(),
});

@ApiTags('merchant-orders')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@Req() req: ApiRequest, @Query() query: Record<string, string>) {
    return this.orders.list(req.storeId!, query);
  }

  @Get(':id')
  detail(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.orders.detail(req.storeId!, id);
  }

  @Patch(':id/status')
  updateStatus(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(statusSchema)) body: z.infer<typeof statusSchema>,
  ) {
    return this.orders.updateStatus(req.storeId!, req.user!.email, id, body.status as OrderStatus);
  }

  @Post(':id/shipment')
  shipment(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(shipmentSchema)) body: z.infer<typeof shipmentSchema>,
  ) {
    return this.orders.addShipment(req.storeId!, req.user!.email, id, body);
  }

  @Get(':id/invoice')
  async invoice(@Req() req: ApiRequest, @Param('id') id: string, @Res() res: Response) {
    const buffer = await this.orders.invoiceBuffer(req.storeId!, id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${id.slice(0, 8)}.pdf"`);
    res.send(buffer);
  }
}
