import { Module } from '@nestjs/common';
import { StorefrontController } from './storefront.controller';
import { StorefrontService } from './storefront.service';
import { PlatformController } from './platform.controller';

@Module({
  controllers: [StorefrontController, PlatformController],
  providers: [StorefrontService],
  exports: [StorefrontService],
})
export class StorefrontModule {}
