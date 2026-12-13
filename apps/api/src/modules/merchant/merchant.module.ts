import { Module } from '@nestjs/common';
import { ProductsController } from './catalog/products.controller';
import { ProductsService } from './catalog/products.service';
import { CategoriesController } from './catalog/categories.controller';
import { OrdersController } from './orders/orders.controller';
import { OrdersService } from './orders/orders.service';
import { CustomersController } from './orders/customers.controller';
import { CouponsController } from './misc/coupons.controller';
import { PagesController } from './misc/pages.controller';
import { PaymentMethodsController, ShippingController } from './misc/shipping.controller';
import { StaffController } from './misc/staff.controller';
import { SettingsController } from './misc/settings.controller';
import { ApiKeysController } from './misc/api-keys.controller';
import { UploadsController, StorageService } from './uploads/storage.service';
import { DashboardController } from './dashboard/dashboard.controller';
import { DashboardService } from './dashboard/dashboard.service';

@Module({
  controllers: [
    ProductsController,
    CategoriesController,
    OrdersController,
    CustomersController,
    CouponsController,
    PagesController,
    ShippingController,
    PaymentMethodsController,
    StaffController,
    SettingsController,
    ApiKeysController,
    UploadsController,
    DashboardController,
  ],
  providers: [ProductsService, OrdersService, StorageService, DashboardService],
})
export class MerchantModule {}
