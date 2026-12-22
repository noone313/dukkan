import 'reflect-metadata';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import pino from 'pino';
import pinoHttp from 'pino-http';
import { runMigrations } from '@dukkan/db';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './core/exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: false });
  const config = app.get(ConfigService);
  const port = Number(config.get('API_PORT') ?? 4000);
  const webUrl = config.get('WEB_URL') ?? 'http://localhost:3000';
  const databaseUrl = config.get<string>('DATABASE_URL');

  if (databaseUrl && config.get('AUTO_MIGRATE') !== 'false') {
    await runMigrations(databaseUrl);
  }

  const logger = pino({ level: process.env.NODE_ENV === 'production' ? 'info' : 'debug' });

  app.setGlobalPrefix('api');
  const isProd = process.env.NODE_ENV === 'production';
  app.use(
    helmet({
      // FIX(A11): practical CSP for API JSON responses and the Swagger UI docs.
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          frameAncestors: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
        },
      },
      // HSTS is only meaningful (and only safe) over HTTPS in production.
      strictTransportSecurity: isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(cookieParser());
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url?.includes('/health') ?? false },
      redact: ['req.headers.cookie', 'req.headers.authorization'],
    }),
  );

  const allowedOrigins = [webUrl];
  app.enableCors({
    origin: (origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) return cb(null, true);
      const isLocal = /^https?:\/\/[a-z0-9-]+\.localhost:3000$/.test(origin) || origin === 'http://localhost:3000';
      cb(null, allowedOrigins.includes(origin) || isLocal);
    },
    credentials: true,
  });

  app.useGlobalFilters(new AllExceptionsFilter(logger));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Dukkan API')
    .setDescription('Multi-tenant store platform — merchant, storefront, admin and public APIs')
    .setVersion('1.0')
    .addCookieAuth('access_token')
    .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'api-key')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, { swaggerOptions: { persistAuthorization: true } });

  await app.listen(port, '0.0.0.0');
  logger.info(`API listening on http://localhost:${port}/api — docs at /api/docs`);
}
bootstrap();
