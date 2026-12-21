import { Module } from '@nestjs/common';
import { AbandonedPublicController } from './abandoned-public.controller';
import { AbandonedMerchantController } from './abandoned-merchant.controller';
import { AbandonedService } from './abandoned.service';
import { CartModule } from '../cart/cart.module';
import { StorefrontModule } from '../storefront/storefront.module';

@Module({
  imports: [StorefrontModule, CartModule],
  controllers: [AbandonedPublicController, AbandonedMerchantController],
  providers: [AbandonedService],
  exports: [AbandonedService],
})
export class AbandonedModule {}