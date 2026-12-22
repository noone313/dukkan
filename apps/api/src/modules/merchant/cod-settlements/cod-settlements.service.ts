import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import ExcelJS from 'exceljs';
import { z } from 'zod';
import { and, asc, count, desc, eq, inArray, isNull, ne, sum } from '@dukkan/db';
import {
  auditLog,
  codSettlementLines,
  codSettlements,
  orders,
  type CodSettlementTotals,
} from '@dukkan/db';
import {
  COD_MAX_FILE_BYTES,
  COD_MAX_ROWS,
  COD_PREVIEW_ROWS,
  inspectZip,
  matchCodRows,
  parseAmount,
  parseCsv,
  type CodCsvTable,
  type CodOrderCandidate,
  type CodRawRow,
} from '@dukkan/shared';
import { DB, type DbHandle } from '../../../core/db.module';

const COD_EXTENSIONS = new Set(['.csv', '.xlsx']);
const ZIP_SIGNATURE = 'PK\x03\x04';

export const assignmentSchema = z.object({
  courierName: z.string().trim().min(1).max(120),
  orderNumberColumn: z.string().trim().min(1).optional(),
  trackingCodeColumn: z.string().trim().min(1).optional(),
  phoneColumn: z.string().trim().min(1).optional(),
  amountColumn: z.string().trim().min(1),
  deliveryFeeColumn: z.string().trim().optional(),
  statusColumn: z.string().trim().optional(),
});

export type Assignment = z.infer<typeof assignmentSchema>;

export const confirmSchema = z.object({
  includeMismatches: z.boolean().default(false),
});

export type ConfirmBody = z.infer<typeof confirmSchema>;

export const voidSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});

export type VoidBody = z.infer<typeof voidSchema>;

function toCellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    const cell = value as {
      result?: unknown;
      richText?: { text?: string }[];
      text?: unknown;
      error?: unknown;
    };
    if (cell.result !== undefined && cell.result !== null) return toCellText(cell.result);
    if (Array.isArray(cell.richText)) return cell.richText.map((part) => part.text ?? '').join('');
    if (cell.error !== undefined) return '';
    if (cell.text !== undefined) return toCellText(cell.text);
    return '';
  }
  return String(value);
}

function dedupeColumns(header: string[]): string[] {
  const seen = new Map<string, number>();
  return header.map((value, index) => {
    const name = value.trim() || `column_${index + 1}`;
    const count = (seen.get(name) ?? 0) + 1;
    seen.set(name, count);
    return count === 1 ? name : `${name}_${count}`;
  });
}

function normalizeOrderNumber(value: string): string {
  return /^\d+$/.test(value) && value.length <= 15 ? String(Number(value)) : value;
}

@Injectable()
export class CodSettlementsService {
  constructor(@Inject(DB) private readonly handle: DbHandle) {}

  private get db() {
    return this.handle.db;
  }

  private hash(buffer: Buffer): string {
    return createHash('sha256').update(buffer).digest('hex');
  }

  private async parseUpload(file: Express.Multer.File): Promise<CodCsvTable> {
    if (!file) throw new BadRequestException('FILE_REQUIRED');
    if (file.size > COD_MAX_FILE_BYTES) throw new PayloadTooLargeException('FILE_TOO_LARGE');
    const buffer = file.buffer as Buffer;
    const extension = extname(file.originalname).toLowerCase();
    if (!COD_EXTENSIONS.has(extension)) throw new BadRequestException('INVALID_FILE_TYPE');
    const isZip = buffer.subarray(0, 4).toString('latin1') === ZIP_SIGNATURE;
    if (extension === '.csv' && isZip) throw new BadRequestException('INVALID_FILE_TYPE');
    if (extension === '.xlsx' && !isZip) throw new BadRequestException('INVALID_FILE_TYPE');
    if (extension === '.xlsx') {
      try {
        inspectZip(buffer);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'INVALID_FILE';
        throw new BadRequestException(message === 'INVALID_ZIP' ? 'INVALID_FILE' : message);
      }
    }
    if (extension === '.csv') {
      try {
        return parseCsv(buffer.toString('utf8'));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'INVALID_FILE';
        throw new BadRequestException(
          message === 'CSV_EMPTY' || message === 'TOO_MANY_ROWS' ? message : 'INVALID_FILE',
        );
      }
    }
    try {
      return await this.parseXlsx(buffer);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException('INVALID_FILE');
    }
  }

  private async parseXlsx(buffer: Buffer<ArrayBufferLike>): Promise<CodCsvTable> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as any);
    } catch {
      throw new BadRequestException('INVALID_FILE');
    }
    const sheet = workbook.worksheets[0];
    if (!sheet) throw new BadRequestException('INVALID_FILE');
    // ExcelJS indexes rows and columns from 1, so index 0 of every entry is empty.
    const raw = (sheet.getSheetValues() as unknown[][])
      .slice(1)
      .map((entry) => (entry ?? []).slice(1).map(toCellText));
    const header = raw.find((entry) => entry.some((value) => value.trim() !== ''));
    if (!header) throw new BadRequestException('CSV_EMPTY');
    const columns = dedupeColumns(header);
    const data = raw
      .slice(raw.indexOf(header) + 1)
      .filter((entry) => entry.some((value) => value.trim() !== ''))
      .map((entry) => {
        const padded = entry.slice(0, columns.length);
        while (padded.length < columns.length) padded.push('');
        return padded;
      });
    if (data.length === 0) throw new BadRequestException('CSV_EMPTY');
    if (data.length > COD_MAX_ROWS) throw new BadRequestException('TOO_MANY_ROWS');
    return { columns, rows: data, rowCount: data.length };
  }

  private validateAssignment(table: CodCsvTable, body: Assignment): void {
    const columns = new Set(table.columns);
    const mapped = [
      body.orderNumberColumn,
      body.trackingCodeColumn,
      body.phoneColumn,
      body.amountColumn,
      body.deliveryFeeColumn,
      body.statusColumn,
    ];
    for (const column of mapped) {
      if (column && !columns.has(column)) throw new BadRequestException(`COLUMN_NOT_FOUND:${column}`);
    }
    if (!body.orderNumberColumn && !body.trackingCodeColumn && !body.phoneColumn) {
      throw new BadRequestException('REFERENCE_COLUMN_REQUIRED');
    }
  }

  private buildRows(table: CodCsvTable, body: Assignment): CodRawRow[] {
    const index = (name: string) => table.columns.indexOf(name);
    const value = (row: string[], name?: string): string => {
      if (!name) return '';
      const position = index(name);
      return position === -1 ? '' : (row[position] ?? '').trim();
    };

    return table.rows.map((entry, index) => {
      const orderNumber = normalizeOrderNumber(value(entry, body.orderNumberColumn));
      const tracking = value(entry, body.trackingCodeColumn);
      const phone = value(entry, body.phoneColumn);
      const reference = orderNumber || tracking || phone;
      const referenceType: CodRawRow['referenceType'] = orderNumber
        ? 'order_number'
        : tracking
          ? 'tracking_code'
          : 'phone';
      const amount = parseAmount(value(entry, body.amountColumn));
      const deliveryFee = body.deliveryFeeColumn ? parseAmount(value(entry, body.deliveryFeeColumn)) : null;
      const courierStatus = body.statusColumn ? value(entry, body.statusColumn) || null : null;

      return {
        rowNumber: index + 2,
        reference,
        referenceType,
        collectedAmount: amount ?? 0,
        amountValid: amount !== null,
        deliveryFee: deliveryFee ?? null,
        courierStatus,
      };
    });
  }

  private async loadOrders(storeId: string): Promise<CodOrderCandidate[]> {
    const rows = await this.db
      .select({
        id: orders.id,
        number: orders.number,
        trackingCode: orders.trackingCode,
        phone: orders.phone,
        paymentMethod: orders.paymentMethod,
        status: orders.status,
        total: orders.total,
        codSettledAt: orders.codSettledAt,
      })
      .from(orders)
      .where(eq(orders.storeId, storeId));
    return rows.map((order) => ({
      id: order.id,
      number: order.number,
      trackingCode: order.trackingCode,
      phone: order.phone,
      paymentMethod: order.paymentMethod === 'cod' ? 'cod' : 'card',
      status: order.status,
      total: String(order.total),
      codSettledAt: order.codSettledAt ? new Date(order.codSettledAt).toISOString() : null,
    }));
  }

  async preview(file: Express.Multer.File) {
    const table = await this.parseUpload(file);
    return {
      fileName: file.originalname,
      fileHash: this.hash(file.buffer),
      fileSize: file.size,
      rowCount: table.rowCount,
      columns: table.columns,
      rows: table.rows.slice(0, COD_PREVIEW_ROWS),
    };
  }

  async create(storeId: string, actorEmail: string, file: Express.Multer.File, body: Assignment) {
    const table = await this.parseUpload(file);
    this.validateAssignment(table, body);
    const rows = this.buildRows(table, body);
    const ordersForMatching = await this.loadOrders(storeId);
    const result = matchCodRows(rows, ordersForMatching, { hasStatusColumn: Boolean(body.statusColumn) });
    const fileHash = this.hash(file.buffer);

    const [existing] = await this.db
      .select({ id: codSettlements.id })
      .from(codSettlements)
      .where(
        and(
          eq(codSettlements.storeId, storeId),
          eq(codSettlements.fileHash, fileHash),
          eq(codSettlements.status, 'confirmed'),
        ),
      )
      .limit(1);
    if (existing) throw new ConflictException('FILE_ALREADY_SETTLED');

    return this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(codSettlements)
        .values({
          storeId,
          courierName: body.courierName,
          fileName: file.originalname,
          fileHash,
          status: 'draft',
          totals: result.totals as CodSettlementTotals,
          createdBy: actorEmail,
        })
        .returning();
      const settlement = inserted[0];
      if (!settlement) throw new BadRequestException('SETTLEMENT_CREATE_FAILED');
      await tx.insert(codSettlementLines).values(
        result.lines.map((line) => ({
          settlementId: settlement.id,
          storeId,
          rowNumber: line.rowNumber,
          reference: line.reference,
          referenceType: line.referenceType,
          collectedAmount: line.collectedAmount.toFixed(2),
          fileStatus: line.fileStatus,
          deliveryFee: line.deliveryFee === null ? null : line.deliveryFee.toFixed(2),
          matchStatus: line.matchStatus,
          orderId: line.orderId,
          expectedAmount: line.expectedAmount === null ? null : line.expectedAmount.toFixed(2),
          note: line.note,
        })),
      );
      return { settlement, lines: result.lines, totals: result.totals };
    });
  }

  async list(storeId: string) {
    const items = await this.db
      .select()
      .from(codSettlements)
      .where(eq(codSettlements.storeId, storeId))
      .orderBy(desc(codSettlements.createdAt))
      .limit(100);
    return { items };
  }

  async detail(storeId: string, id: string) {
    const [settlement] = await this.db
      .select()
      .from(codSettlements)
      .where(and(eq(codSettlements.id, id), eq(codSettlements.storeId, storeId)))
      .limit(1);
    if (!settlement) throw new NotFoundException('SETTLEMENT_NOT_FOUND');
    const lines = await this.db
      .select()
      .from(codSettlementLines)
      .where(eq(codSettlementLines.settlementId, id))
      .orderBy(asc(codSettlementLines.rowNumber));
    return { settlement, lines };
  }

  async summary(storeId: string) {
    const unsettled = await this.db
      .select({ value: count(), total: sum(orders.total) })
      .from(orders)
      .where(
        and(
          eq(orders.storeId, storeId),
          eq(orders.paymentMethod, 'cod'),
          eq(orders.status, 'delivered'),
          isNull(orders.codSettledAt),
        ),
      );
    const delivered = await this.db
      .select({ value: count() })
      .from(orders)
      .where(
        and(
          eq(orders.storeId, storeId),
          eq(orders.paymentMethod, 'cod'),
          eq(orders.status, 'delivered'),
        ),
      );
    return {
      unsettledCodCount: Number(unsettled[0]?.value ?? 0),
      unsettledCodTotal: unsettled[0]?.total ?? '0',
      deliveredCodCount: Number(delivered[0]?.value ?? 0),
    };
  }

  async confirm(storeId: string, actorId: string, actorEmail: string, id: string, body: ConfirmBody) {
    try {
      return await this.db.transaction(async (tx) => {
      const [settlement] = await tx
        .select()
        .from(codSettlements)
        .where(
          and(
            eq(codSettlements.id, id),
            eq(codSettlements.storeId, storeId),
            eq(codSettlements.status, 'draft'),
          ),
        )
        .for('update')
        .limit(1);
      if (!settlement) throw new ConflictException('SETTLEMENT_NOT_DRAFT');

      const lines = await tx
        .select()
        .from(codSettlementLines)
        .where(eq(codSettlementLines.settlementId, id))
        .orderBy(asc(codSettlementLines.rowNumber));

      const toSettle = lines.filter(
        (line) =>
          line.matchStatus === 'matched' ||
          (body.includeMismatches && line.matchStatus === 'amount_mismatch'),
      );
      if (toSettle.length === 0) throw new BadRequestException('NOTHING_TO_SETTLE');

      const orderIds = [
        ...new Set(
          toSettle
            .map((line) => line.orderId)
            .filter((orderId): orderId is string => Boolean(orderId)),
        ),
      ];
      const orderRows = await tx
        .select({
          id: orders.id,
          status: orders.status,
          paymentMethod: orders.paymentMethod,
          total: orders.total,
          codSettledAt: orders.codSettledAt,
        })
        .from(orders)
        .where(and(eq(orders.storeId, storeId), inArray(orders.id, orderIds)))
        .for('update');
      const byId = new Map(orderRows.map((order) => [order.id, order]));

      for (const line of toSettle) {
        if (!line.orderId) throw new ConflictException('LINE_NOT_SETTLABLE');
        const order = byId.get(line.orderId);
        if (!order) throw new ConflictException('ORDER_NOT_FOUND');
        if (order.status !== 'delivered' || order.paymentMethod !== 'cod' || order.codSettledAt != null) {
          throw new ConflictException('ORDER_ALREADY_SETTLED');
        }
        const expected = parseAmount(String(order.total));
        const selectedExpected = parseAmount(String(line.expectedAmount ?? ''));
        if (expected === null || selectedExpected === null || expected !== selectedExpected) {
          throw new ConflictException('SETTLEMENT_STALE');
        }
      }

      const [other] = await tx
        .select({ id: codSettlements.id })
        .from(codSettlements)
        .where(
          and(
            eq(codSettlements.storeId, storeId),
            eq(codSettlements.fileHash, settlement.fileHash),
            eq(codSettlements.status, 'confirmed'),
            ne(codSettlements.id, settlement.id),
          ),
        )
        .limit(1);
      if (other) throw new ConflictException('FILE_ALREADY_SETTLED');

      const now = new Date();
      const matched = toSettle.filter((line) => line.matchStatus === 'matched').length;
      const amountMismatch = toSettle.length - matched;

      await tx
        .update(orders)
        .set({ codSettledAt: now, codSettlementId: settlement.id })
        .where(inArray(orders.id, orderIds));
      await tx
        .update(codSettlements)
        .set({ status: 'confirmed', confirmedAt: now })
        .where(eq(codSettlements.id, id));
      await tx.insert(auditLog).values({
        storeId,
        actorId,
        actorEmail,
        action: 'cod_settlement.confirmed',
        entity: 'cod_settlement',
        entityId: id,
        meta: {
          settlementId: id,
          courierName: settlement.courierName,
          fileName: settlement.fileName,
          matched,
          amountMismatch,
          lineCount: toSettle.length,
          includeMismatches: body.includeMismatches,
          collectedTotal: settlement.totals.collectedTotal,
          expectedTotal: settlement.totals.expectedTotal,
        },
      });

        return {
          settlement: { ...settlement, status: 'confirmed', confirmedAt: now },
          lines,
          confirmed: { matched, amountMismatch, orderCount: orderIds.length },
        };
      });
    } catch (error) {
      // The partial unique index on (store_id, file_hash) is the last line of defence
      // against two drafts of the same file being confirmed concurrently.
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictException('FILE_ALREADY_SETTLED');
      }
      throw error;
    }
  }

  async void(storeId: string, actorId: string, actorEmail: string, id: string, body: VoidBody) {
    return this.db.transaction(async (tx) => {
      const [settlement] = await tx
        .select()
        .from(codSettlements)
        .where(
          and(
            eq(codSettlements.id, id),
            eq(codSettlements.storeId, storeId),
            eq(codSettlements.status, 'confirmed'),
          ),
        )
        .for('update')
        .limit(1);
      if (!settlement) throw new ConflictException('SETTLEMENT_NOT_CONFIRMED');

      const linkedOrders = await tx
        .select({ id: orders.id })
        .from(orders)
        .where(and(eq(orders.storeId, storeId), eq(orders.codSettlementId, id)))
        .for('update');

      if (linkedOrders.length > 0) {
        await tx
          .update(orders)
          .set({ codSettledAt: null, codSettlementId: null })
          .where(inArray(orders.id, linkedOrders.map((order) => order.id)));
      }

      const now = new Date();
      const [updated] = await tx
        .update(codSettlements)
        .set({
          status: 'voided',
          voidedAt: now,
          voidedBy: actorEmail,
          voidReason: body.reason,
        })
        .where(eq(codSettlements.id, id))
        .returning();

      await tx.insert(auditLog).values({
        storeId,
        actorId,
        actorEmail,
        action: 'cod_settlement.voided',
        entity: 'cod_settlement',
        entityId: id,
        meta: {
          settlementId: id,
          reason: body.reason,
          orderCount: linkedOrders.length,
          courierName: settlement.courierName,
          fileName: settlement.fileName,
          collectedTotal: settlement.totals.collectedTotal,
          expectedTotal: settlement.totals.expectedTotal,
        },
      });

      return { settlement: updated, ordersReturned: linkedOrders.length };
    });
  }

  async remove(storeId: string, id: string) {
    return this.db.transaction(async (tx) => {
      const [settlement] = await tx
        .select({ id: codSettlements.id })
        .from(codSettlements)
        .where(
          and(
            eq(codSettlements.id, id),
            eq(codSettlements.storeId, storeId),
            eq(codSettlements.status, 'draft'),
          ),
        )
        .for('update')
        .limit(1);
      if (!settlement) throw new ConflictException('SETTLEMENT_NOT_DRAFT');
      await tx.delete(codSettlementLines).where(eq(codSettlementLines.settlementId, id));
      await tx.delete(codSettlements).where(eq(codSettlements.id, id));
      return { deleted: true };
    });
  }

  async exportCsv(storeId: string, id: string): Promise<string> {
    const { settlement, lines } = await this.detail(storeId, id);
    const escape = (value: unknown) => {
      let text = value === null || value === undefined ? '' : String(value);
      // FIX(A11): neutralize spreadsheet formula injection in exported cells.
      if (typeof value === 'string' && /^[\t\r ]*[=+\-@]/.test(text)) text = `'${text}`;
      return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const header = [
      'row_number',
      'reference',
      'reference_type',
      'collected_amount',
      'expected_amount',
      'match_status',
      'note',
      'order_id',
      'courier_name',
      'file_name',
      'settlement_status',
      'confirmed_at',
    ];
    const rows = lines.map((line) => [
      line.rowNumber,
      line.reference,
      line.referenceType,
      line.collectedAmount,
      line.expectedAmount ?? '',
      line.matchStatus,
      line.note ?? '',
      line.orderId ?? '',
      settlement.courierName,
      settlement.fileName,
      settlement.status,
      settlement.confirmedAt ? new Date(settlement.confirmedAt).toISOString() : '',
    ]);
    return `\uFEFF${[header, ...rows].map((row) => row.map(escape).join(',')).join('\r\n')}`;
  }
}