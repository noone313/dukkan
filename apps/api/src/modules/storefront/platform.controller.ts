import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { eq } from '@dukkan/db';
import { stores } from '@dukkan/db';
import { DB, type DbHandle } from '../../core/db.module';

/** Store-agnostic public data (landing page, sitemap). No auth required. */
@ApiTags('public')
@Controller('public')
export class PlatformController {
  constructor(@Inject(DB) private readonly handle: DbHandle) {}

  @Get('stores')
  async listStores() {
    const rows = await this.handle.db
      .select({ slug: stores.slug, name: stores.name, updatedAt: stores.updatedAt })
      .from(stores)
      .where(eq(stores.status, 'active'))
      .orderBy(stores.slug);
    return { items: rows };
  }
}
