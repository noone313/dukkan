import { cookies } from 'next/headers';
import { ApiError, type SessionUser } from './api-client';

export { ApiError, type SessionUser } from './api-client';

export const API_URL = process.env.API_URL ?? 'http://localhost:4000';

interface FetchOpts {
  storeId?: string;
  method?: string;
  body?: unknown;
  init?: RequestInit;
}

export async function serverFetch<T>(path: string, opts: FetchOpts = {}): Promise<T> {
  const cookieStore = await cookies();
  const res = await fetch(`${API_URL}/api${path}`, {
    method: opts.method ?? 'GET',
    headers: {
      ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      cookie: cookieStore.toString(),
      ...(opts.storeId ? { 'x-store-id': opts.storeId } : {}),
      ...(opts.init?.headers as Record<string, string> | undefined),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
    ...opts.init,
  });
  if (!res.ok) {
    let code = `HTTP_${res.status}`;
    try {
      const data = (await res.json()) as { message?: string | string[] };
      if (typeof data.message === 'string') code = data.message;
      else if (Array.isArray(data.message)) code = data.message.join(', ');
    } catch {
      /* non-json error body */
    }
    throw new ApiError(res.status, code);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export async function serverFetchArrayBuffer(path: string, storeId: string): Promise<ArrayBuffer> {
  const cookieStore = await cookies();
  const res = await fetch(`${API_URL}/api${path}`, {
    headers: { cookie: cookieStore.toString(), 'x-store-id': storeId },
    cache: 'no-store',
  });
  if (!res.ok) throw new ApiError(res.status, `HTTP_${res.status}`);
  return res.arrayBuffer();
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const { user } = await serverFetch<{ user: SessionUser }>('/auth/me');
    return user;
  } catch {
    return null;
  }
}

export function pickStore(user: SessionUser, slugOrId?: string) {
  if (slugOrId) {
    const match = user.stores.find((s) => s.slug === slugOrId || s.id === slugOrId);
    if (match) return match;
  }
  return user.stores[0] ?? null;
}
