import type { Request } from 'express';

export interface UserJwtPayload {
  sub: string;
  type: 'user';
  email: string;
  name: string;
  isSuperAdmin: boolean;
  stores: { id: string; role: string }[];
}

export interface CustomerJwtPayload {
  sub: string;
  type: 'customer';
  email: string;
  storeId: string;
}

export type ApiRequest = Request & {
  user?: UserJwtPayload;
  customer?: CustomerJwtPayload;
  storeId?: string;
  memberRole?: string;
  apiStoreId?: string;
};

export function accessTokenCookieName(type: 'user' | 'customer') {
  return type === 'user' ? 'access_token' : 'customer_access';
}
export function refreshTokenCookieName(type: 'user' | 'customer') {
  return type === 'user' ? 'refresh_token' : 'customer_refresh';
}
