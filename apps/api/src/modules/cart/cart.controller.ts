import { Body, Controller, Delete, Get, Param, Patch, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { CartService } from './cart.service';
import { StorefrontService } from '../storefront/storefront.service';
import { ZodPipe } from '../../common/zod.pipe';
import type { ApiRequest } from '../../common/types';

const addSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  qty: z.number().int().min(1).max(99).default(1),
});
const qtySchema = z.object({ qty: z.number().int().min(1).max(99) });

function cartCookieName(slug: string) {
  return `cart_${slug.slice(0, 30)}`;
}

@ApiTags('cart')
@Controller('storefront/:slug/cart')
export class CartController {
  constructor(
    private readonly cart: CartService,
    private readonly storefront: StorefrontService,
    private readonly config: ConfigService,
  ) {}

  private setCartCookie(res: Response, slug: string, token: string) {
    res.cookie(cartCookieName(slug), token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.get('COOKIE_SECURE') === 'true',
      domain: this.config.get('COOKIE_DOMAIN') || undefined,
      path: '/',
      maxAge: 1000 * 60 * 60 * 24 * 30,
    });
  }

  private tokenOf(req: ApiRequest, slug: string) {
    return (req.cookies as Record<string, string> | undefined)?.[cartCookieName(slug)];
  }

  @Get()
  async view(@Param('slug') slug: string, @Req() req: ApiRequest) {
    const { store } = await this.storefront.requireStore(slug);
    return this.cart.viewByToken(store.id, this.tokenOf(req, slug));
  }

  @Post('items')
  async add(
    @Param('slug') slug: string,
    @Req() req: ApiRequest,
    @Body(new ZodPipe(addSchema)) body: z.infer<typeof addSchema>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.cart.addItem(slug, this.tokenOf(req, slug), body);
    this.setCartCookie(res, slug, result.cartToken);
    return result.cart;
  }

  @Patch('items/:itemId')
  async update(
    @Param('slug') slug: string,
    @Param('itemId') itemId: string,
    @Req() req: ApiRequest,
    @Body(new ZodPipe(qtySchema)) body: z.infer<typeof qtySchema>,
  ) {
    return this.cart.updateItem(slug, this.tokenOf(req, slug), itemId, body.qty);
  }

  @Delete('items/:itemId')
  async remove(@Param('slug') slug: string, @Param('itemId') itemId: string, @Req() req: ApiRequest) {
    return this.cart.removeItem(slug, this.tokenOf(req, slug), itemId);
  }

  @Delete()
  async clear(@Param('slug') slug: string, @Req() req: ApiRequest) {
    return this.cart.clear(slug, this.tokenOf(req, slug));
  }
}
