import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  ApiKeyGuard,
  CustomerAuthGuard,
  JwtAuthGuard,
  StoreAccessGuard,
  SuperAdminGuard,
} from './guards';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_ACCESS_SECRET') ?? 'dev',
        signOptions: { expiresIn: Number(config.get('ACCESS_TOKEN_TTL') ?? 900) },
      }),
    }),
  ],
  providers: [JwtAuthGuard, StoreAccessGuard, SuperAdminGuard, CustomerAuthGuard, ApiKeyGuard],
  exports: [JwtModule, JwtAuthGuard, StoreAccessGuard, SuperAdminGuard, CustomerAuthGuard, ApiKeyGuard],
})
export class CommonModule {}
