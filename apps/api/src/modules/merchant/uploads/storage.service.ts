import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  Injectable,
  Module,
  NotFoundException,
  OnModuleInit,
  Param,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { CreateBucketCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { desc, eq } from '@dukkan/db';
import { media } from '@dukkan/db';
import { DB, type DbHandle } from '../../../core/db.module';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';

const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);

/**
 * FIX(A11): detect the real image type from magic bytes instead of trusting the
 * client-provided multipart Content-Type. SVG/HTML/scripts are never accepted.
 */
export function sniffImageMime(buffer: Buffer): string | null {
  if (!buffer || buffer.length < 12) return null;
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  const head6 = buffer.subarray(0, 6).toString('latin1');
  if (head6 === 'GIF87a' || head6 === 'GIF89a') return 'image/gif';
  if (
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (buffer.subarray(4, 8).toString('latin1') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('latin1');
    if (brand === 'avif' || brand === 'avis') return 'image/avif';
  }
  return null;
}
const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};
const CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
};
const SAFE_STORE = /^[a-zA-Z0-9-]{4,64}$/;
const SAFE_FILE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,180}$/;

@Injectable()
export class StorageService implements OnModuleInit {
  readonly driver: 'local' | 's3';
  private uploadsDir: string;
  private publicBase: string;
  private client: S3Client | null = null;
  private bucket: string;
  private s3PublicUrl: string;

  constructor(config: ConfigService) {
    this.driver = config.get<string>('STORAGE_DRIVER') === 's3' ? 's3' : 'local';
    this.uploadsDir = resolve(config.get<string>('UPLOADS_DIR') ?? join(process.cwd(), 'uploads'));
    this.publicBase = (config.get<string>('PUBLIC_API_URL') ?? '').replace(/\/$/, '');
    this.bucket = config.get<string>('S3_BUCKET') ?? 'dukkan-media';
    this.s3PublicUrl = (config.get<string>('S3_PUBLIC_URL') ?? '').replace(/\/$/, '');
    if (this.driver === 's3') {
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
  }

  async onModuleInit() {
    if (this.driver === 'local') {
      await mkdir(this.uploadsDir, { recursive: true });
      return;
    }
    try {
      await this.client!.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.client!.send(new CreateBucketCommand({ Bucket: this.bucket }));
      } catch (err) {
        const name = (err as { name?: string }).name;
        if (name !== 'BucketAlreadyOwnedByYou' && name !== 'BucketAlreadyExists') throw err;
      }
    }
  }

  async upload(storeId: string, file: Express.Multer.File) {
    const detected = sniffImageMime(file.buffer);
    if (!detected || !IMAGE_MIMES.has(file.mimetype) || detected !== file.mimetype) {
      throw new BadRequestException('INVALID_FILE_TYPE');
    }
    const ext = EXT[detected] ?? 'bin';
    file.mimetype = detected;
    const key = `stores/${storeId}/${Date.now()}-${createHash('sha1').update(file.originalname + Math.random()).digest('hex').slice(0, 10)}.${ext}`;
    if (this.driver === 'local') {
      const target = this.resolveKey(key);
      if (!target) throw new BadRequestException('INVALID_KEY');
      await mkdir(join(target, '..'), { recursive: true });
      await writeFile(target, file.buffer);
      return { key, url: `${this.publicBase}/api/files/${key}` };
    }
    await this.client!.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: file.buffer, ContentType: file.mimetype }),
    );
    return { key, url: `${this.s3PublicUrl}/${this.bucket}/${key}` };
  }

  /** Absolute on-disk path for a stored key, or null when unavailable/unsafe. */
  resolveKey(key: string): string | null {
    if (this.driver !== 'local') return null;
    const base = this.uploadsDir.endsWith(sep) ? this.uploadsDir : this.uploadsDir + sep;
    const abs = resolve(this.uploadsDir, key);
    return abs.startsWith(base) ? abs : null;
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
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!IMAGE_MIMES.has(file.mimetype)) return cb(new BadRequestException('UNSUPPORTED_FILE_TYPE'), false);
        cb(null, true);
      },
    }),
  )
  async upload(@Req() req: ApiRequest, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('FILE_REQUIRED');
    if (!SAFE_STORE.test(req.storeId!)) throw new BadRequestException('INVALID_STORE');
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

/** Public, cache-friendly delivery for the local-disk driver. */
@ApiTags('files')
@Controller('files')
export class PublicFilesController {
  constructor(private readonly storage: StorageService) {}

  @Get('stores/:storeId/:file')
  serve(@Param('storeId') storeId: string, @Param('file') file: string, @Res() res: Response) {
    if (!SAFE_STORE.test(storeId) || !SAFE_FILE.test(file)) throw new NotFoundException('NOT_FOUND');
    const abs = this.storage.resolveKey(`stores/${storeId}/${file}`);
    if (!abs) throw new NotFoundException('NOT_FOUND');
    const ext = extname(file).slice(1).toLowerCase();
    res.setHeader('Content-Type', CONTENT_TYPES[ext] ?? 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.sendFile(abs, (err) => {
      if (err && !res.headersSent) res.status(404).end();
    });
  }
}

@Module({
  controllers: [UploadsController, PublicFilesController],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
