import { describe, expect, it, vi } from 'vitest';
import type { Logger as PinoLogger } from 'pino';
import { AllExceptionsFilter } from './exception.filter';

function run(exception: unknown) {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url: '/api/merchant/orders/not-a-uuid' }),
    }),
  };
  const filter = new AllExceptionsFilter({ warn: vi.fn(), error: vi.fn() } as unknown as PinoLogger);
  filter.catch(exception, host as never);
  return { status, json };
}

describe('AllExceptionsFilter', () => {
  it('maps a Postgres invalid-uuid error to 400 instead of 500', () => {
    // Drizzle wraps the driver error: the code lives on the cause.
    const error = new Error('query failed', {
      cause: Object.assign(new Error('invalid input syntax for type uuid'), { code: '22P02' }),
    });
    const { status, json } = run(error);
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400, message: 'INVALID_ID' }),
    );
  });

  it('keeps unknown errors as 500 without leaking the message', () => {
    const { status, json } = run(new Error('boom secret detail'));
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ message: 'INTERNAL_ERROR' }));
  });
});
