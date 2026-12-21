import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Param, Post, Req, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { extname } from 'node:path';
import type { Response } from 'express';
import { COD_MAX_FILE_BYTES } from '@dukkan/shared';
import { ZodPipe } from '../../../common/zod.pipe';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { isOwner } from '../../../common/utils';
import {
  assignmentSchema,
  confirmSchema,
  voidSchema,
  type Assignment,
  type ConfirmBody,
  type VoidBody,
  CodSettlementsService,
} from './cod-settlements.service';

const COD_FILE_FILTER = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: (error: Error | null, accept: boolean) => void,
) => {
  const extension = extname(file.originalname).toLowerCase();
  if (!['.csv', '.xlsx'].includes(extension)) {
    cb(new BadRequestException('INVALID_FILE_TYPE'), false);
    return;
  }
  cb(null, true);
};

@ApiTags('merchant-cod-settlements')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/cod-settlements')
export class CodSettlementsController {
  constructor(private readonly cod: CodSettlementsService) {}

  // Financial operations (confirm / delete draft / void) are owner-only. There is no
  // manager role in the current RBAC model: merchant_owner or super_admin.
  private assertCanManage(req: ApiRequest) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
  }

  @Post('preview')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: COD_MAX_FILE_BYTES, files: 1 },
      fileFilter: COD_FILE_FILTER,
    }),
  )
  async preview(@UploadedFile() file: Express.Multer.File) {
    return this.cod.preview(file);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: COD_MAX_FILE_BYTES, files: 1 },
      fileFilter: COD_FILE_FILTER,
    }),
  )
  async create(
    @Req() req: ApiRequest,
    @UploadedFile() file: Express.Multer.File,
    @Body(new ZodPipe(assignmentSchema)) body: Assignment,
  ) {
    return this.cod.create(req.storeId!, req.user!.email, file, body);
  }

  @Get()
  list(@Req() req: ApiRequest) {
    return this.cod.list(req.storeId!);
  }

  @Get('summary')
  summary(@Req() req: ApiRequest) {
    return this.cod.summary(req.storeId!);
  }

  @Get(':id/export')
  async exportCsv(@Req() req: ApiRequest, @Param('id') id: string, @Res({ passthrough: true }) res: Response) {
    const csv = await this.cod.exportCsv(req.storeId!, id);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cod-settlement-${id}.csv"`);
    res.send(Buffer.from(csv, 'utf8'));
  }

  @Get(':id')
  detail(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.cod.detail(req.storeId!, id);
  }

  @Post(':id/confirm')
  confirm(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(confirmSchema)) body: ConfirmBody,
  ) {
    this.assertCanManage(req);
    return this.cod.confirm(req.storeId!, req.user!.sub, req.user!.email, id, body);
  }

  @Post(':id/void')
  voidSettlement(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(voidSchema)) body: VoidBody,
  ) {
    this.assertCanManage(req);
    return this.cod.void(req.storeId!, req.user!.sub, req.user!.email, id, body);
  }

  @Delete(':id')
  remove(@Req() req: ApiRequest, @Param('id') id: string) {
    this.assertCanManage(req);
    return this.cod.remove(req.storeId!, id);
  }
}