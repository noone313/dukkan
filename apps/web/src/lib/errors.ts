import type { Translator } from './i18n';

const MAP: Record<string, string> = {
  EMAIL_TAKEN: 'errors.emailTaken',
  SLUG_TAKEN: 'errors.slugTaken',
  INVALID_CREDENTIALS: 'errors.invalidCredentials',
  UNAUTHORIZED: 'errors.unauthorized',
  CUSTOMER_UNAUTHORIZED: 'errors.unauthorized',
  COUPON_INVALID: 'errors.couponInvalid',
  COUPON_MIN: 'errors.couponMin',
  OUT_OF_STOCK: 'errors.outOfStock',
  PLAN_LIMIT_PRODUCTS: 'errors.planLimitProducts',
  PLAN_LIMIT_STAFF: 'errors.planLimitStaff',
  STORE_NOT_FOUND: 'errors.storeNotFound',
  STORE_INACTIVE: 'errors.storeUnavailable',
  ORDER_NOT_FOUND: 'errors.notFound',
  PAGE_NOT_FOUND: 'errors.notFound',
  PRODUCT_NOT_FOUND: 'errors.notFound',
};

export function errorMessage(code: string, t: Translator): string {
  const base = code.split(':')[0]!.split(',')[0]!.trim();
  const key = MAP[base];
  return key ? t(key) : t('errors.generic');
}
