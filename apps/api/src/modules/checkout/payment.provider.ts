export interface ChargeInput {
  amount: number;
  currency: string;
  card?: { number: string; expiry: string; cvc: string };
  reference: string;
}

export interface ChargeResult {
  status: 'captured' | 'failed';
  reference: string;
  error?: string;
}

export interface PaymentProvider {
  readonly id: string;
  charge(input: ChargeInput): Promise<ChargeResult>;
}

/**
 * Local payment simulation. Any card number is accepted except numbers ending
 * with "0000" which simulate a declined charge. Swap this provider for a real
 * gateway by implementing PaymentProvider and wiring it in checkout.module.
 */
export class MockCardProvider implements PaymentProvider {
  readonly id = 'mock_card';

  async charge(input: ChargeInput): Promise<ChargeResult> {
    const digits = (input.card?.number ?? '').replace(/\D/g, '');
    if (digits.length < 12) {
      return { status: 'failed', reference: input.reference, error: 'CARD_INVALID' };
    }
    if (digits.endsWith('0000')) {
      return { status: 'failed', reference: input.reference, error: 'CARD_DECLINED' };
    }
    return { status: 'captured', reference: `SIM-${Date.now().toString(36).toUpperCase()}` };
  }
}

export class CodProvider implements PaymentProvider {
  readonly id = 'cod';
  async charge(input: ChargeInput): Promise<ChargeResult> {
    return { status: 'captured', reference: `COD-${input.reference}` };
  }
}

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export const paymentProviderFactory = (): PaymentProvider => new MockCardProvider();
