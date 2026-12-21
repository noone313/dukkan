import { and, asc, count, eq, inArray, ne } from '@dukkan/db';
import { abandonedCarts, type Database } from '@dukkan/db';
import { ABANDONED_STORE_OPEN_LIMIT } from '@dukkan/shared';

export async function enforceAbandonedOpenLimit(
  db: Database,
  storeId: string,
  keepId: string | null,
  limit: number = ABANDONED_STORE_OPEN_LIMIT,
): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(abandonedCarts)
    .where(and(eq(abandonedCarts.storeId, storeId), eq(abandonedCarts.status, 'open')));
  const total = Number(row?.value ?? 0);
  if (total <= limit) return 0;

  const conditions = [eq(abandonedCarts.storeId, storeId), eq(abandonedCarts.status, 'open')];
  if (keepId) conditions.push(ne(abandonedCarts.id, keepId));

  const victims = await db
    .select({ id: abandonedCarts.id })
    .from(abandonedCarts)
    .where(and(...conditions))
    .orderBy(asc(abandonedCarts.lastActivityAt))
    .limit(total - limit);
  if (victims.length === 0) return 0;

  await db.delete(abandonedCarts).where(inArray(abandonedCarts.id, victims.map((victim) => victim.id)));
  return victims.length;
}