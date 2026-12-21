import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { DbModule } from './core/db.module';
import { CoreModule } from './core/core.module';
import { CommonModule } from './common/common.module';
import { AuthModule } from './modules/auth/auth.module';
import { StorefrontModule } from './modules/storefront/storefront.module';
import { CartModule } from './modules/cart/cart.module';
import { CheckoutModule } from './modules/checkout/checkout.module';
import { MerchantModule } from './modules/merchant/merchant.module';
import { AbandonedModule } from './modules/abandoned/abandoned.module';
import { AdminModule } from './modules/admin/admin.module';
import { PublicApiModule } from './modules/public-api/public-api.module';
import { HealthController } from './modules/health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    DbModule,
    CoreModule,
    CommonModule,
    AuthModule,
    StorefrontModule,
    CartModule,
    CheckoutModule,
    MerchantModule,
    AbandonedModule,
    AdminModule,
    PublicApiModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
