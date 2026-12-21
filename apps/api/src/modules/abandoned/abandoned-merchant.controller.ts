import { Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AbandonedService } from './abandoned.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../common/guards';
import type { ApiRequest } from '../../common/types';

@ApiTags('merchant-abandoned-carts')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/abandoned-carts')
export class AbandonedMerchantController {
  constructor(private readonly abandoned: AbandonedService) {}

  @Get()
  list(@Req() req: ApiRequest, @Query() query: Record<string, string>) {
    return this.abandoned.list(req.storeId!, query);
  }

  @Post(':id/contact')
  contact(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.abandoned.contact(req.storeId!, id, req.user!.email);
  }

  @Post(':id/dismiss')
  dismiss(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.abandoned.dismiss(req.storeId!, id, req.user!.email);
  }

  @Delete(':id')
  remove(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.abandoned.remove(req.storeId!, id, req.user!.email);
  }
}