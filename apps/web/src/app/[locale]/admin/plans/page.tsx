import { notFound } from 'next/navigation';
import { Card } from '@dukkan/ui';
import type { Locale } from '@dukkan/i18n';
import { serverFetch } from '@/lib/api';
import { requireAdmin } from '@/lib/dash';
import { isLocale } from '@/lib/format';
import { createTranslator } from '@/lib/i18n';

interface PlansData {
  plans: { id: string; label: string; maxProducts: number | null; maxStaff: number | null; stores: number }[];
}

export default async function AdminPlansPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const t = createTranslator(locale as Locale);
  const data = await serverFetch<PlansData>('/admin/plans');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('admin.plansTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('admin.plansSubtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {data.plans.map((plan) => (
          <Card key={plan.id} className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {plan.id === 'free' ? t('admin.planFree') : plan.id === 'pro' ? t('admin.planPro') : plan.label}
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                {t('admin.storesOnPlan', { count: plan.stores })}
              </span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>
                {plan.maxProducts === null
                  ? t('admin.limitsUnlimited')
                  : t('admin.limitsProducts', { count: plan.maxProducts })}
              </li>
              <li>
                {plan.maxStaff === null
                  ? t('admin.limitsUnlimited')
                  : t('admin.limitStaff', { count: plan.maxStaff })}
              </li>
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
