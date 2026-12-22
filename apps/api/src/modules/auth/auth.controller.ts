import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { ZodPipe } from '../../common/zod.pipe';
import { JwtAuthGuard, cookieOptions } from '../../common/guards';
import type { ApiRequest } from '../../common/types';
import { ApiTags } from '@nestjs/swagger';

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(160),
  password: z.string().min(8).max(100),
  storeName: z.string().min(2).max(80),
  storeSlug: z
    .string()
    .regex(/^[a-z0-9](?:[a-z0-9-]{0,36}[a-z0-9])?$/, 'INVALID_SLUG')
    .min(3)
    .max(40),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotSchema = z.object({ email: z.string().email() });
const resetSchema = z.object({ token: z.string().min(10), password: z.string().min(8).max(100) });

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  private setCookies(res: Response, tokens: { access: string; refresh: string }) {
    res.cookie('access_token', tokens.access, cookieOptions(this.config, Number(this.config.get('ACCESS_TOKEN_TTL') ?? 900)));
    res.cookie('refresh_token', tokens.refresh, cookieOptions(this.config, Number(this.config.get('REFRESH_TOKEN_TTL') ?? 604800)));
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  async register(@Body(new ZodPipe(registerSchema)) body: z.infer<typeof registerSchema>, @Res({ passthrough: true }) res: Response) {
    const { user, tokens } = await this.auth.register(body);
    this.setCookies(res, tokens);
    return { user };
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  async login(@Body(new ZodPipe(loginSchema)) body: z.infer<typeof loginSchema>, @Res({ passthrough: true }) res: Response) {
    const { user, tokens } = await this.auth.login(body.email, body.password);
    this.setCookies(res, tokens);
    return { user };
  }

  @Post('refresh')
  async refresh(@Req() req: ApiRequest, @Res({ passthrough: true }) res: Response) {
    const token = (req.cookies as Record<string, string> | undefined)?.['refresh_token'];
    if (!token) return { user: null };
    const { user, tokens } = await this.auth.refresh(token);
    this.setCookies(res, tokens);
    return { user };
  }

  @Post('logout')
  async logout(@Req() req: ApiRequest, @Res({ passthrough: true }) res: Response) {
    const cookies = req.cookies as Record<string, string> | undefined;
    await this.auth.logout(cookies?.access_token, cookies?.refresh_token);
    const opts = cookieOptions(this.config, 0);
    res.clearCookie('access_token', { ...opts, maxAge: undefined });
    res.clearCookie('refresh_token', { ...opts, maxAge: undefined });
    return { ok: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: ApiRequest) {
    const user = await this.auth.loadSessionUser(req.user!.sub);
    return { user };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('forgot-password')
  async forgot(@Body(new ZodPipe(forgotSchema)) body: z.infer<typeof forgotSchema>) {
    await this.auth.forgotPassword(body.email);
    return { ok: true };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('reset-password')
  async reset(@Body(new ZodPipe(resetSchema)) body: z.infer<typeof resetSchema>) {
    await this.auth.resetPassword(body.token, body.password);
    return { ok: true };
  }
}
