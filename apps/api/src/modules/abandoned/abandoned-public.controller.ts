import { Body, Controller, Param, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { AbandonedService } from './abandoned.service';
import { ZodPipe } from '../../common/zod.pipe';
import { abandonedCaptureSchema } from '@dukkan/shared';
import type { ApiRequest } from '../../common/types';

const recoverSchema = z.object({ token: z.string().min(16).max(200) });

function cartCookieName(slug: string) {
  return `cart_${slug.slice(0, 30)}`;
}

@ApiTags('abandoned-carts-public')
@Controller('storefront/:slug/cart')
export class AbandonedPublicController {
  constructor(
    private readonly abandoned: AbandonedService,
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

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('capture')
  capture(
    @Param('slug') slug: string,
    @Body(new ZodPipe(abandonedCaptureSchema)) body: z.infer<typeof abandonedCaptureSchema>,
  ) {
    return this.abandoned.capture(slug, body);
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('recover')
  async recover(
    @Param('slug') slug: string,
    @Req() req: ApiRequest,
    @Body(new ZodPipe(recoverSchema)) body: z.infer<typeof recoverSchema>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cartToken = (req.cookies as Record<string, string> | undefined)?.[cartCookieName(slug)];
    const result = await this.abandoned.recover(slug, body.token, cartToken);
    if (result.ok) this.setCartCookie(res, slug, result.cartToken);
    return result;
  }
}