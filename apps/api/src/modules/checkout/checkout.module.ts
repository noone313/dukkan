import { Module } from '@nestjs/common';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { StorefrontModule } from '../storefront/storefront.module';
import { CartModule } from '../cart/cart.module';

@Module({
  imports: [StorefrontModule, CartModule],
  controllers: [CheckoutController],
  providers: [CheckoutService],
})
export class CheckoutModule {}
