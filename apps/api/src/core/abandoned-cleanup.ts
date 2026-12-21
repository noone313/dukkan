import { and, eq, lt } from '@dukkan/db';
import { abandonedCarts, type Database } from '@dukkan/db';
import {
  ABANDONED_CLEANUP_OPEN_DAYS,
  ABANDONED_CLEANUP_ORDERED_DAYS,
} from '@dukkan/shared';

export interface AbandonedCleanupResult {
  open: number;
  dismissed: number;
  ordered: number;
  recovered: number;
}

export async function cleanupAbandonedCarts(
  db: Database,
  now: Date = new Date(),
): Promise<AbandonedCleanupResult> {
  const openCutoff = new Date(now.getTime() - ABANDONED_CLEANUP_OPEN_DAYS * 86_400_000);
  const orderedCutoff = new Date(now.getTime() - ABANDONED_CLEANUP_ORDERED_DAYS * 86_400_000);

  const [open, dismissed, ordered, recovered] = await Promise.all([
    db
      .delete(abandonedCarts)
      .where(and(eq(abandonedCarts.status, 'open'), lt(abandonedCarts.lastActivityAt, openCutoff)))
      .returning({ id: abandonedCarts.id }),
    db
      .delete(abandonedCarts)
      .where(and(eq(abandonedCarts.status, 'dismissed'), lt(abandonedCarts.lastActivityAt, openCutoff)))
      .returning({ id: abandonedCarts.id }),
    db
      .delete(abandonedCarts)
      .where(and(eq(abandonedCarts.status, 'ordered'), lt(abandonedCarts.lastActivityAt, orderedCutoff)))
      .returning({ id: abandonedCarts.id }),
    // FIX: recovered carts kept customer phones forever; keep them as long as ordered carts.
    db
      .delete(abandonedCarts)
      .where(and(eq(abandonedCarts.status, 'recovered'), lt(abandonedCarts.lastActivityAt, orderedCutoff)))
      .returning({ id: abandonedCarts.id }),
  ]);

  return {
    open: open.length,
    dismissed: dismissed.length,
    ordered: ordered.length,
    recovered: recovered.length,
  };
}