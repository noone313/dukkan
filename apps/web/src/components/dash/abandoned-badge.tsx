'use client';

import { useCallback, useEffect, useState } from 'react';
import { clientFetch } from '@/lib/api-client';

export function AbandonedCartBadge({ storeId }: { storeId: string }) {
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    clientFetch<{ meta: { total: number } }>('/merchant/abandoned-carts?status=open&limit=1', { storeId })
      .then((data) => setCount(data.meta.total))
      .catch(() => undefined);
  }, [storeId]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, 60_000);
    return () => clearInterval(timer);
  }, [refresh]);

  if (count <= 0) return null;
  return (
    <span className="ms-auto rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700">
      {count > 99 ? '99+' : count}
    </span>
  );
}