import { Module } from '@nestjs/common';
import { ProductsController } from './catalog/products.controller';
import { ProductsService } from './catalog/products.service';
import { CategoriesController } from './catalog/categories.controller';
import { OrdersController } from './orders/orders.controller';
import { OrdersService } from './orders/orders.service';
import { CodSettlementsController } from './cod-settlements/cod-settlements.controller';
import { CodSettlementsService } from './cod-settlements/cod-settlements.service';
import { CustomersController } from './orders/customers.controller';
import { CouponsController } from './misc/coupons.controller';
import { PagesController } from './misc/pages.controller';
import { PaymentMethodsController, ShippingController } from './misc/shipping.controller';
import { StaffController } from './misc/staff.controller';
import { SettingsController } from './misc/settings.controller';
import { ApiKeysController } from './misc/api-keys.controller';
import { StoreTextsController } from './misc/store-texts.controller';
import { StorageModule } from './uploads/storage.service';
import { DashboardController } from './dashboard/dashboard.controller';
import { DashboardService } from './dashboard/dashboard.service';

@Module({
  controllers: [
    ProductsController,
    CategoriesController,
    OrdersController,
    CodSettlementsController,
    CustomersController,
    CouponsController,
    PagesController,
    ShippingController,
    PaymentMethodsController,
    StaffController,
    SettingsController,
    ApiKeysController,
    DashboardController,
    StoreTextsController,
  ],
  imports: [StorageModule],
  providers: [ProductsService, OrdersService, DashboardService, CodSettlementsService],
})
export class MerchantModule {}
