import { createHash } from 'node:crypto';
import { BadRequestException, Controller, Get, Inject, Injectable, Module, OnModuleInit, Post, Query, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { CreateBucketCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { desc, eq } from 'drizzle-orm';
import { media } from '@dukkan/db';
import { DB, type DbHandle } from '../../../core/db.module';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';

const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);
const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

@Injectable()
export class StorageService implements OnModuleInit {
  private client: S3Client;
  private bucket: string;
  private publicUrl: string;

  constructor(config: ConfigService) {
    this.bucket = config.get<string>('S3_BUCKET') ?? 'dukkan-media';
    this.publicUrl = (config.get<string>('S3_PUBLIC_URL') ?? 'http://localhost:9000').replace(/\/$/, '');
    this.client = new S3Client({
      region: config.get<string>('S3_REGION') ?? 'us-east-1',
      endpoint: config.get<string>('S3_ENDPOINT') ?? 'http://localhost:9000',
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.get<string>('S3_ACCESS_KEY') ?? 'dukkan',
        secretAccessKey: config.get<string>('S3_SECRET_KEY') ?? '',
      },
    });
  }

  async onModuleInit() {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
      } catch (err) {
        const name = (err as { name?: string }).name;
        if (name !== 'BucketAlreadyOwnedByYou' && name !== 'BucketAlreadyExists') throw err;
      }
    }
  }

  async upload(storeId: string, file: Express.Multer.File) {
    const ext = EXT[file.mimetype] ?? 'bin';
    const key = `stores/${storeId}/${Date.now()}-${createHash('sha1').update(file.originalname + Math.random()).digest('hex').slice(0, 10)}.${ext}`;
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );
    return { key, url: `${this.publicUrl}/${this.bucket}/${key}` };
  }
}

@ApiTags('merchant-uploads')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/uploads')
export class UploadsController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly storage: StorageService,
  ) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!IMAGE_MIMES.has(file.mimetype)) return cb(new BadRequestException('UNSUPPORTED_FILE_TYPE'), false);
        cb(null, true);
      },
    }),
  )
  async upload(@Req() req: ApiRequest, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('FILE_REQUIRED');
    const { key, url } = await this.storage.upload(req.storeId!, file);
    const [row] = await this.handle.db
      .insert(media)
      .values({
        storeId: req.storeId!,
        url,
        key,
        filename: file.originalname,
        mime: file.mimetype,
        size: file.size,
      })
      .returning();
    return { media: row };
  }

  @Get()
  async list(@Req() req: ApiRequest, @Query('limit') limit?: string) {
    const l = Math.min(100, Math.max(1, parseInt(limit ?? '60', 10) || 60));
    const rows = await this.handle.db
      .select()
      .from(media)
      .where(eq(media.storeId, req.storeId!))
      .orderBy(desc(media.createdAt))
      .limit(l);
    return { items: rows };
  }
}
