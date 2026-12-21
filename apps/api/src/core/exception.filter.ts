import type { Logger as PinoLogger } from 'pino';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    // FIX: a malformed UUID path param reached Postgres and surfaced as 500.
    // 22P02 = invalid_text_representation, which is always bad client input.
    // Drizzle wraps driver errors, so walk the cause chain.
    let code: string | undefined;
    let current = exception as { code?: unknown; cause?: unknown } | null;
    for (let depth = 0; current && depth < 5; depth += 1) {
      if (typeof current.code === 'string') {
        code = current.code;
        break;
      }
      current = (current.cause ?? null) as typeof current;
    }
    if (code === '22P02') {
      this.logger.warn({ err: exception, url: req.url }, 'invalid input rejected');
      return res.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'INVALID_ID',
        error: 'Bad Request',
      });
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const payload =
        typeof body === 'string'
          ? { statusCode: status, message: body }
          : { statusCode: status, ...(body as Record<string, unknown>) };
      if (status >= 500) this.logger.error({ err: exception, url: req.url }, 'request failed');
      return res.status(status).json(payload);
    }

    this.logger.error({ err: exception, url: req.url }, 'unhandled error');
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: 500,
      message: 'INTERNAL_ERROR',
      error: 'Internal Server Error',
    });
  }
}
