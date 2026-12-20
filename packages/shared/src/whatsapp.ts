export const WHATSAPP_BASE = 'https://wa.me';

const LOCAL_IRAQI = /^07\d{9}$/;
const INTERNATIONAL_IRAQI = /^964\d{10}$/;
const OTHER_INTERNATIONAL = /^\d{8,15}$/;

/**
 * Normalize an Iraqi phone number to the international form used by wa.me.
 * Accepts local 07xxxxxxxxx, 00964..., +964..., and already-international 964...
 * Returns null for empty/invalid input so callers can disable the action.
 *
 * DECISION: strict Iraqi validation here; other countries are passed through
 * only when they look like a plausible international number (no leading 0).
 */
export function normalizeIraqiPhone(input: string): string | null {
  const digits = (input ?? '').replace(/[\s\-().+]/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) {
    const rest = digits.slice(2);
    return /^964\d{10}$/.test(rest) ? rest : null;
  }
  if (LOCAL_IRAQI.test(digits)) return `964${digits.slice(1)}`;
  if (INTERNATIONAL_IRAQI.test(digits)) return digits;
  if (OTHER_INTERNATIONAL.test(digits) && !digits.startsWith('0')) return digits;
  return null;
}

/**
 * Build a wa.me link with the message URL-encoded.
 * Returns null when the phone is empty/invalid.
 */
export function buildWhatsAppLink(phone: string, message: string): string | null {
  const normalized = normalizeIraqiPhone(phone);
  if (!normalized) return null;
  return `${WHATSAPP_BASE}/${normalized}?text=${encodeURIComponent(message ?? '')}`;
}