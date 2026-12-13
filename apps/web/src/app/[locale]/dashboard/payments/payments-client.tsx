'use client';
import { useState } from 'react';
import { Badge, Card, CardContent, Switch, useToast } from '@dukkan/ui';
import { CreditCard, Banknote } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { PaymentMethodRow } from '@/lib/types';

type Locale = 'ar' | 'en';

export function PaymentsClient({ locale, storeId, initial }: { locale: Locale; storeId: string; initial: PaymentMethodRow[] }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [rows, setRows] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggle = async (m: PaymentMethodRow, value: boolean) => {
    setBusyId(m.id);
    try {
      const res = await clientFetch<{ method: PaymentMethodRow }>(`/merchant/payment-methods/${m.id}`, {
        method: 'PATCH',
        storeId,
        body: { isActive: value },
      });
      setRows((prev) => prev.map((x) => (x.id === m.id ? res.method : x)));
      toast(t('common.updated'));
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('dash.paymentsTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('dash.paymentsSubtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {rows.map((m) => (
          <Card key={m.id}>
            <CardContent className="flex items-center gap-3 py-5">
              <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                {m.type === 'card' ? <CreditCard className="size-5" /> : <Banknote className="size-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{locale === 'ar' ? m.nameAr : m.nameEn}</p>
                <p className="text-xs text-muted-foreground">
                  {m.type === 'card' ? t('sf.cardSimulation') : t('dash.cod')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={m.isActive ? 'active' : 'draft'}>{t(m.isActive ? 'status.active' : 'status.draft')}</Badge>
                <Switch checked={m.isActive} disabled={busyId === m.id} onChange={(v) => toggle(m, v)} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
