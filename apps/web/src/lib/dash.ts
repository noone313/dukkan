import { redirect } from 'next/navigation';
import { getSession, pickStore, type SessionUser } from './api';
import type { Locale } from '@dukkan/i18n';

export interface DashContext {
  user: SessionUser;
  store: NonNullable<ReturnType<typeof pickStore>>;
}

export async function requireDash(locale: Locale, storeParam?: string): Promise<DashContext> {
  const user = await getSession();
  if (!user) redirect(`/${locale}/login`);
  if (!user.stores.length) {
    if (user.isSuperAdmin) redirect(`/${locale}/admin`);
    redirect(`/${locale}/register`);
  }
  const store = pickStore(user, storeParam);
  if (!store) redirect(`/${locale}/login`);
  return { user, store };
}

export async function requireAdmin(locale: Locale): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect(`/${locale}/login`);
  if (!user.isSuperAdmin) redirect(`/${locale}/dashboard`);
  return user;
}
