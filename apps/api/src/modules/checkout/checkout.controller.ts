import { Body, Controller, Param, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { CheckoutService } from './checkout.service';
import { ZodPipe } from '../../common/zod.pipe';
import type { ApiRequest } from '../../common/types';

const checkoutSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(80),
  phone: z.string().min(6).max(30),
  city: z.string().min(1).max(80),
  street: z.string().min(3).max(200),
  notes: z.string().max(500).optional(),
  shippingMethodId: z.string().uuid(),
  paymentMethod: z.enum(['card', 'cod']),
  couponCode: z.string().max(40).optional(),
  card: z
    .object({
      number: z.string().min(12).max(23),
      expiry: z.string().regex(/^\d{2}\/\d{2}$/),
      cvc: z.string().min(3).max(4),
    })
    .optional(),
});

function cartCookieName(slug: string) {
  return `cart_${slug.slice(0, 30)}`;
}

@ApiTags('checkout')
@Controller('storefront/:slug/checkout')
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post()
  async create(
    @Param('slug') slug: string,
    @Req() req: ApiRequest,
    @Body(new ZodPipe(checkoutSchema)) body: z.infer<typeof checkoutSchema>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = (req.cookies as Record<string, string> | undefined)?.[cartCookieName(slug)];
    const result = await this.checkout.checkout(slug, token, body);
    res.clearCookie(cartCookieName(slug), { path: '/' });
    return result;
  }
}
