import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { StorefrontService } from './storefront.service';
import { ZodPipe } from '../../common/zod.pipe';
import { CustomerAuthGuard, cookieOptions } from '../../common/guards';
import type { ApiRequest } from '../../common/types';

const accountRegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  name: z.string().min(2).max(80),
  phone: z.string().max(30).optional(),
});
const accountLoginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
const addressSchema = z.object({
  label: z.string().max(40).optional(),
  city: z.string().min(1).max(80),
  street: z.string().min(3).max(200),
  phone: z.string().max(30).optional(),
  isDefault: z.boolean().optional(),
});
const profileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().max(30).optional(),
  password: z.string().min(8).max(100).optional(),
});
const orderLookupSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(3).max(40),
});

@ApiTags('storefront')
@Controller('storefront/:slug')
export class StorefrontController {
  constructor(
    private readonly sf: StorefrontService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  storeConfig(@Param('slug') slug: string) {
    return this.sf.getStoreConfig(slug);
  }

  @Get('products')
  products(
    @Param('slug') slug: string,
    @Query() query: Record<string, string>,
  ) {
    return this.sf.listProducts(slug, query);
  }

  @Get('products/:productSlug')
  product(@Param('slug') slug: string, @Param('productSlug') productSlug: string) {
    return this.sf.getProduct(slug, productSlug);
  }

  @Get('pages/:pageSlug')
  page(@Param('slug') slug: string, @Param('pageSlug') pageSlug: string) {
    return this.sf.getPage(slug, pageSlug);
  }

  @Get('coupons/:code')
  coupon(
    @Param('slug') slug: string,
    @Param('code') code: string,
    @Query('subtotal') subtotal?: string,
  ) {
    return this.sf.validateCoupon(slug, code, Number(subtotal ?? 0));
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('orders/track/:code')
  trackOrder(@Param('slug') slug: string, @Param('code') code: string) {
    return this.sf.lookupOrderByTrackingCode(slug, code);
  }

  // FIX(A12): public order lookup by customer name + phone; strict per-IP limit (5/min)
  // plus a per store+phone limit (10/hour) enforced in the service. Every failure returns
  // the same 404 body so the endpoint cannot be used to enumerate orders or names.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('orders/lookup')
  lookupByNamePhone(
    @Param('slug') slug: string,
    @Body(new ZodPipe(orderLookupSchema)) body: z.infer<typeof orderLookupSchema>,
  ) {
    return this.sf.lookupOrdersByNamePhone(slug, body);
  }

  @Get('orders/lookup')
  async lookup(
    @Param('slug') slug: string,
    @Query('number') number: string,
    @Query('email') email: string,
  ) {
    const parsed = parseInt(number ?? '', 10);
    if (!parsed || !email) throw new UnauthorizedException('ORDER_NOT_FOUND');
    return this.sf.lookupOrder(slug, parsed, email);
  }

  // ---------- customer account ----------

  private async storeFor(slug: string) {
    const { store } = await this.sf.requireStore(slug);
    return store;
  }

  private setCustomerCookies(res: Response, tokens: { access: string; refresh: string }) {
    res.cookie('customer_access', tokens.access, cookieOptions(this.config, Number(this.config.get('ACCESS_TOKEN_TTL') ?? 900)));
    res.cookie('customer_refresh', tokens.refresh, cookieOptions(this.config, Number(this.config.get('REFRESH_TOKEN_TTL') ?? 604800)));
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('account/register')
  async accountRegister(
    @Param('slug') slug: string,
    @Body(new ZodPipe(accountRegisterSchema)) body: z.infer<typeof accountRegisterSchema>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { customer, tokens } = await this.sf.customerRegister(slug, body);
    this.setCustomerCookies(res, tokens);
    return { customer };
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('account/login')
  async accountLogin(
    @Param('slug') slug: string,
    @Body(new ZodPipe(accountLoginSchema)) body: z.infer<typeof accountLoginSchema>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { customer, tokens } = await this.sf.customerLogin(slug, body.email, body.password);
    this.setCustomerCookies(res, tokens);
    return { customer };
  }

  @Post('account/logout')
  async logout(@Req() req: ApiRequest, @Res({ passthrough: true }) res: Response) {
    const cookies = req.cookies as Record<string, string> | undefined;
    await this.sf.revokeCustomer({ access: cookies?.customer_access, refresh: cookies?.customer_refresh });
    const opts = cookieOptions(this.config, 0);
    res.clearCookie('customer_access', { ...opts, maxAge: undefined });
    res.clearCookie('customer_refresh', { ...opts, maxAge: undefined });
    return { ok: true };
  }

  @UseGuards(CustomerAuthGuard)
  @Get('account/me')
  async me(@Param('slug') slug: string, @Req() req: ApiRequest) {
    const store = await this.storeFor(slug);
    if (req.customer!.storeId !== store.id) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    return this.sf.customerMe(store.id, req.customer!.sub);
  }

  @UseGuards(CustomerAuthGuard)
  @Get('account/orders')
  async orders(@Param('slug') slug: string, @Req() req: ApiRequest) {
    const store = await this.storeFor(slug);
    if (req.customer!.storeId !== store.id) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    return this.sf.customerOrders(store.id, req.customer!.sub);
  }

  @UseGuards(CustomerAuthGuard)
  @Get('account/addresses')
  async addresses(@Param('slug') slug: string, @Req() req: ApiRequest) {
    const store = await this.storeFor(slug);
    if (req.customer!.storeId !== store.id) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    return this.sf.customerAddresses(store.id, req.customer!.sub);
  }

  @UseGuards(CustomerAuthGuard)
  @Post('account/addresses')
  async addAddress(
    @Param('slug') slug: string,
    @Req() req: ApiRequest,
    @Body(new ZodPipe(addressSchema)) body: z.infer<typeof addressSchema>,
  ) {
    const store = await this.storeFor(slug);
    if (req.customer!.storeId !== store.id) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    return this.sf.addAddress(store.id, req.customer!.sub, body);
  }

  @UseGuards(CustomerAuthGuard)
  @Delete('account/addresses/:addressId')
  async deleteAddress(
    @Param('slug') slug: string,
    @Param('addressId') addressId: string,
    @Req() req: ApiRequest,
  ) {
    const store = await this.storeFor(slug);
    if (req.customer!.storeId !== store.id) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    return this.sf.deleteAddress(store.id, req.customer!.sub, addressId);
  }

  @UseGuards(CustomerAuthGuard)
  @Patch('account/profile')
  async updateProfile(
    @Param('slug') slug: string,
    @Req() req: ApiRequest,
    @Body(new ZodPipe(profileSchema)) body: z.infer<typeof profileSchema>,
  ) {
    const store = await this.storeFor(slug);
    if (req.customer!.storeId !== store.id) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    return this.sf.updateProfile(store.id, req.customer!.sub, body);
  }
}
