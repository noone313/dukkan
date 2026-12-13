import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';

@ApiTags('merchant-dashboard')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('dashboard')
  overview(@Req() req: ApiRequest, @Query('days') days?: string) {
    return this.dashboard.overview(req.storeId!, days);
  }

  @Get('search')
  search(@Req() req: ApiRequest, @Query('q') q?: string) {
    return this.dashboard.search(req.storeId!, q ?? '');
  }
}
