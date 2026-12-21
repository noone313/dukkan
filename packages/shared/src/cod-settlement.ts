import { normalizeAbandonedPhone } from './abandoned-carts';

export const COD_MAX_FILE_BYTES = 5 * 1024 * 1024;
export const COD_MAX_ROWS = 5000;
export const COD_PREVIEW_ROWS = 5;
export const COD_ZIP_MAX_ENTRIES = 200;
export const COD_ZIP_MAX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;
export const COD_ZIP_MAX_COMPRESSION_RATIO = 100;
export const COD_ZIP_MIN_RATIO_BYTES = 1024 * 1024;

export interface CodZipInfo {
  entries: number;
  compressedBytes: number;
  uncompressedBytes: number;
}

function u16(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! | (bytes[offset + 1]! << 8);
}

function u32(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset]! | (bytes[offset + 1]! << 8) | (bytes[offset + 2]! << 16) | (bytes[offset + 3]! << 24)) >>>
    0
  );
}

/**
 * Validates the ZIP central directory before a workbook is handed to ExcelJS.
 * A 5 MB compressed upload can still expand to gigabytes (zip bomb), so the
 * declared entry count, the summed uncompressed sizes and the compression
 * ratio are checked without decompressing anything.
 */
export function inspectZip(input: Uint8Array): CodZipInfo {
  const bytes = input;
  if (bytes.length < 22) throw new Error('INVALID_ZIP');

  let eocd = -1;
  const stop = Math.max(0, bytes.length - 22 - 0xffff);
  for (let offset = bytes.length - 22; offset >= stop; offset -= 1) {
    if (u32(bytes, offset) === 0x06054b50) {
      eocd = offset;
      break;
    }
  }
  if (eocd === -1) throw new Error('INVALID_ZIP');

  const entries = u16(bytes, eocd + 10);
  const centralSize = u32(bytes, eocd + 12);
  const centralOffset = u32(bytes, eocd + 16);
  // ZIP64 sentinels are not expected for a workbook under the 5 MB upload cap.
  if (entries === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) {
    throw new Error('INVALID_ZIP');
  }
  if (entries === 0) throw new Error('INVALID_ZIP');
  if (entries > COD_ZIP_MAX_ENTRIES) throw new Error('ZIP_ENTRY_LIMIT');
  if (centralOffset + centralSize > bytes.length) throw new Error('INVALID_ZIP');

  let offset = centralOffset;
  let compressedBytes = 0;
  let uncompressedBytes = 0;
  for (let index = 0; index < entries; index += 1) {
    if (offset + 46 > bytes.length || u32(bytes, offset) !== 0x02014b50) {
      throw new Error('INVALID_ZIP');
    }
    const compressed = u32(bytes, offset + 20);
    const uncompressed = u32(bytes, offset + 24);
    const nameLength = u16(bytes, offset + 28);
    const extraLength = u16(bytes, offset + 30);
    const commentLength = u16(bytes, offset + 32);
    if (compressed === 0xffffffff || uncompressed === 0xffffffff) throw new Error('INVALID_ZIP');
    compressedBytes += compressed;
    uncompressedBytes += uncompressed;
    if (uncompressedBytes > COD_ZIP_MAX_UNCOMPRESSED_BYTES) {
      throw new Error('ZIP_UNCOMPRESSED_LIMIT');
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }

  if (
    compressedBytes > 0 &&
    uncompressedBytes > COD_ZIP_MIN_RATIO_BYTES &&
    uncompressedBytes / compressedBytes > COD_ZIP_MAX_COMPRESSION_RATIO
  ) {
    throw new Error('ZIP_RATIO_LIMIT');
  }

  return { entries, compressedBytes, uncompressedBytes };
}

export type CodReferenceType = 'order_number' | 'tracking_code' | 'phone';
export type CodMatchStatus =
  | 'matched'
  | 'amount_mismatch'
  | 'not_found'
  | 'duplicate'
  | 'already_settled';

export interface CodCsvTable {
  columns: string[];
  rows: string[][];
  rowCount: number;
}

export interface CodOrderCandidate {
  id: string;
  number: number;
  trackingCode: string;
  phone: string;
  paymentMethod: 'card' | 'cod';
  status: string;
  total: string | number;
  codSettledAt: string | Date | null;
}

export interface CodRawRow {
  rowNumber: number;
  reference: string;
  referenceType: CodReferenceType;
  collectedAmount: number;
  amountValid: boolean;
  deliveryFee: number | null;
  courierStatus: string | null;
}

export interface CodMatchedRow {
  rowNumber: number;
  reference: string;
  referenceType: CodReferenceType;
  collectedAmount: number;
  deliveryFee: number | null;
  fileStatus: 'uploaded' | 'reviewed';
  matchStatus: CodMatchStatus;
  orderId: string | null;
  expectedAmount: number | null;
  note: string;
}

export interface CodTotals {
  rowCount: number;
  matched: number;
  amountMismatch: number;
  notFound: number;
  duplicate: number;
  alreadySettled: number;
  collectedTotal: string;
  expectedTotal: string;
}

export interface CodMatchOptions {
  hasStatusColumn?: boolean;
}

function asciiDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (char) => String(char.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (char) => String(char.charCodeAt(0) - 0x06f0));
}

function isAllZeros(value: string): boolean {
  return /^\d*$/.test(value) && /^0*$/.test(value);
}

function groupingInteger(parts: string[]): string | null {
  if (parts.length === 0) return null;
  if (!/^\d{1,3}$/.test(parts[0]!)) return null;
  if (!parts.slice(1).every((part) => /^\d{3}$/.test(part))) return null;
  return parts.join('');
}

function parseIntegerWithSeparators(value: string): string | null {
  const commaCount = (value.match(/,/g) ?? []).length;
  const dotCount = (value.match(/\./g) ?? []).length;

  if (commaCount > 0 && dotCount > 0) {
    const lastComma = value.lastIndexOf(',');
    const lastDot = value.lastIndexOf('.');
    const decimalIndex = Math.max(lastComma, lastDot);
    const integerString = value.slice(0, decimalIndex).replace(/[.,]/g, '');
    const fractionString = value.slice(decimalIndex + 1).replace(/[.,]/g, '');
    if (!/^\d+$/.test(integerString) || !/^\d*$/.test(fractionString)) return null;
    if (fractionString !== '' && !isAllZeros(fractionString)) return null;
    return integerString;
  }

  if (commaCount > 0) {
    const parts = value.split(',');
    if (parts.length === 2 && parts[1]!.length === 3) return groupingInteger(parts);
    if (parts.length === 2 && parts[1]!.length <= 2 && isAllZeros(parts[1]!)) return parts[0]!;
    return groupingInteger(parts);
  }

  if (dotCount > 0) {
    const parts = value.split('.');
    if (parts.length === 2 && parts[1]!.length === 3) return groupingInteger(parts);
    if (parts.length === 2 && parts[1]!.length <= 2 && isAllZeros(parts[1]!)) return parts[0]!;
    return groupingInteger(parts);
  }

  return /^\d+$/.test(value) ? value : null;
}

export function parseAmount(input: string): number | null {
  let value = (input ?? '').trim();
  if (!value) return null;

  value = asciiDigits(value);
  value = value.replace(/[\s\u00a0\u200b\u200c\u200d]/g, '');
  value = value.replace(/\u066c/g, ',').replace(/\u060c/g, ',');
  value = value.replace(/^\+/, '');
  value = value.replace(/[^\d.,-]/g, '');

  if (!value) return null;

  const negative = value.startsWith('-');
  value = value.replace(/-/g, '');
  if (!value) return null;

  const integerPart = parseIntegerWithSeparators(value);
  if (integerPart === null) return null;
  if (!/^\d+$/.test(integerPart)) return null;
  const parsed = Number(integerPart);
  if (!Number.isSafeInteger(parsed)) return null;
  return negative ? -parsed : parsed;
}

function countDelimiterOutsideQuotes(line: string, delimiter: string): number {
  let count = 0;
  let inQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]!;
    if (char === '"') {
      if (inQuotes && line[index + 1] === '"') {
        index += 1;
        continue;
      }
      inQuotes = !inQuotes;
    } else if (!inQuotes && char === delimiter) {
      count += 1;
    }
  }
  return count;
}

export function parseCsv(input: string): CodCsvTable {
  let text = input;
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

  const firstLineEnd = text.search(/\r?\n/);
  const firstLine = firstLineEnd === -1 ? text : text.slice(0, firstLineEnd);
  const commas = countDelimiterOutsideQuotes(firstLine, ',');
  const semicolons = countDelimiterOutsideQuotes(firstLine, ';');
  const delimiter = semicolons > commas ? ';' : ',';

  const rows: string[][] = [];
  const row: string[] = [];
  let field = '';
  let inQuotes = false;
  let index = 0;

  const pushField = () => {
    row.push(field);
    field = '';
  };
  const pushRow = () => {
    pushField();
    rows.push(row.slice());
    row.length = 0;
  };

  while (index < text.length) {
    const char = text[index]!;
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      index += 1;
      continue;
    }
    if (char === delimiter) {
      pushField();
      index += 1;
      continue;
    }
    if (char === '\r') {
      if (text[index + 1] === '\n') index += 1;
      pushRow();
      index += 1;
      continue;
    }
    if (char === '\n') {
      pushRow();
      index += 1;
      continue;
    }
    field += char;
    index += 1;
  }

  if (field.length > 0 || row.length > 0) pushRow();

  const nonEmpty = rows.filter((entry) => entry.some((value) => value.trim() !== ''));
  if (nonEmpty.length === 0) throw new Error('CSV_EMPTY');

  const header = nonEmpty[0]!.map((value, index) => {
    const name = value.trim();
    return name || `column_${index + 1}`;
  });
  const seen = new Map<string, number>();
  const columns = header.map((name, index) => {
    const count = (seen.get(name) ?? 0) + 1;
    seen.set(name, count);
    return count === 1 ? name : `${name}_${count}`;
  });

  const dataRows = nonEmpty.slice(1);
  if (dataRows.length > COD_MAX_ROWS) throw new Error('TOO_MANY_ROWS');

  return {
    columns,
    rows: dataRows.map((entry) => {
      const padded = entry.slice(0, columns.length);
      while (padded.length < columns.length) padded.push('');
      return padded;
    }),
    rowCount: dataRows.length,
  };
}

function normalizeReference(reference: string, type: CodReferenceType): string | null {
  const value = (reference ?? '').trim();
  if (!value) return null;
  if (type === 'phone') return normalizeAbandonedPhone(asciiDigits(value));
  return value;
}

function isDeliveredStatus(status: string): boolean {
  const normalized = status.trim().toLowerCase();
  return [
    'delivered',
    'completed',
    'success',
    'successfully delivered',
    'تم التسليم',
    'تم تسليم',
    'مسلّم',
    'تم التسليم بنجاح',
  ].includes(normalized);
}

function isNotDeliveredStatus(status: string): boolean {
  const normalized = status.trim().toLowerCase();
  return [
    'returned',
    'returned to sender',
    'failed',
    'cancelled',
    'canceled',
    'lost',
    'refunded',
    'رفض',
    'غير مُسلَّم',
    'غير مسلم',
    'مرتجعة',
  ].includes(normalized);
}

function pushCandidate(map: Map<string, CodOrderCandidate[]>, key: string, order: CodOrderCandidate): void {
  const values = map.get(key) ?? [];
  values.push(order);
  map.set(key, values);
}

export function matchCodRows(
  rows: CodRawRow[],
  orders: CodOrderCandidate[],
  options: CodMatchOptions = {},
): { lines: CodMatchedRow[]; totals: CodTotals } {
  const hasStatusColumn = options.hasStatusColumn ?? false;
  const fileStatus: 'uploaded' | 'reviewed' = hasStatusColumn ? 'reviewed' : 'uploaded';

  const normalized = rows.map((row) => ({
    ...row,
    key: normalizeReference(row.reference, row.referenceType),
  }));

  const duplicateCounts = new Map<string, number>();
  for (const row of normalized) {
    if (!row.key) continue;
    const key = `${row.referenceType}:${row.key}`;
    duplicateCounts.set(key, (duplicateCounts.get(key) ?? 0) + 1);
  }

  const byNumber = new Map<string, CodOrderCandidate[]>();
  const byTracking = new Map<string, CodOrderCandidate[]>();
  const byPhone = new Map<string, CodOrderCandidate[]>();
  for (const order of orders) {
    pushCandidate(byNumber, String(order.number), order);
    pushCandidate(byTracking, order.trackingCode, order);
    const phone = normalizeAbandonedPhone(asciiDigits(order.phone));
    if (phone) pushCandidate(byPhone, phone, order);
  }

  const lines: CodMatchedRow[] = normalized.map((row) => {
    const base = {
      rowNumber: row.rowNumber,
      reference: row.reference,
      referenceType: row.referenceType,
      collectedAmount: row.collectedAmount,
      deliveryFee: row.deliveryFee,
      fileStatus,
    };

    if (!row.key) {
      return { ...base, matchStatus: 'not_found', orderId: null, expectedAmount: null, note: 'MISSING_REFERENCE' };
    }
    if ((duplicateCounts.get(`${row.referenceType}:${row.key}`) ?? 0) > 1) {
      return { ...base, matchStatus: 'duplicate', orderId: null, expectedAmount: null, note: 'DUPLICATE_REFERENCE' };
    }

    let candidates =
      row.referenceType === 'phone'
        ? (byPhone.get(row.key) ?? [])
        : row.referenceType === 'order_number'
          ? (byNumber.get(row.key) ?? [])
          : (byTracking.get(row.key) ?? []);
    // A phone can legitimately match a settled order and a newer open one; only
    // several *open* orders make the reference ambiguous.
    if (row.referenceType === 'phone' && candidates.length > 1) {
      const open = candidates.filter((order) => order.codSettledAt == null);
      if (open.length > 0) candidates = open;
    }

    if (candidates.length === 0) {
      return { ...base, matchStatus: 'not_found', orderId: null, expectedAmount: null, note: 'ORDER_NOT_FOUND' };
    }
    if (candidates.length > 1) {
      return { ...base, matchStatus: 'duplicate', orderId: null, expectedAmount: null, note: 'MULTIPLE_ORDERS' };
    }

    const order = candidates[0]!;
    if (order.codSettledAt != null) {
      return {
        ...base,
        matchStatus: 'already_settled',
        orderId: order.id,
        expectedAmount: parseAmount(String(order.total)),
        note: 'ALREADY_SETTLED',
      };
    }
    if (order.paymentMethod !== 'cod') {
      return { ...base, matchStatus: 'not_found', orderId: null, expectedAmount: null, note: 'NOT_COD' };
    }
    if (order.status === 'cancelled') {
      return { ...base, matchStatus: 'not_found', orderId: null, expectedAmount: null, note: 'ORDER_CANCELLED' };
    }
    if (order.status === 'refunded') {
      return { ...base, matchStatus: 'not_found', orderId: null, expectedAmount: null, note: 'ORDER_REFUNDED' };
    }
    if (order.status !== 'delivered') {
      return { ...base, matchStatus: 'not_found', orderId: null, expectedAmount: null, note: 'NOT_DELIVERED' };
    }
    if (hasStatusColumn && row.courierStatus) {
      const status = row.courierStatus.trim();
      if (status && !isDeliveredStatus(status) && isNotDeliveredStatus(status)) {
        return {
          ...base,
          matchStatus: 'not_found',
          orderId: null,
          expectedAmount: null,
          note: `COURIER_STATUS:${status}`,
        };
      }
    }

    const expected = parseAmount(String(order.total));
    if (expected === null) {
      return {
        ...base,
        matchStatus: 'amount_mismatch',
        orderId: order.id,
        expectedAmount: null,
        note: 'INVALID_ORDER_TOTAL',
      };
    }
    if (!row.amountValid) {
      return {
        ...base,
        matchStatus: 'amount_mismatch',
        orderId: order.id,
        expectedAmount: expected,
        note: 'INVALID_AMOUNT',
      };
    }
    if (row.collectedAmount === expected) {
      return { ...base, matchStatus: 'matched', orderId: order.id, expectedAmount: expected, note: 'OK' };
    }

    return {
      ...base,
      matchStatus: 'amount_mismatch',
      orderId: order.id,
      expectedAmount: expected,
      note: `AMOUNT_MISMATCH:DELTA=${row.collectedAmount - expected}`,
    };
  });

  const sum = (values: (number | null)[]): string => {
    let total = 0n;
    for (const value of values) {
      if (typeof value === 'number' && Number.isSafeInteger(value)) total += BigInt(value);
    }
    return total.toString();
  };

  const totals: CodTotals = {
    rowCount: lines.length,
    matched: lines.filter((line) => line.matchStatus === 'matched').length,
    amountMismatch: lines.filter((line) => line.matchStatus === 'amount_mismatch').length,
    notFound: lines.filter((line) => line.matchStatus === 'not_found').length,
    duplicate: lines.filter((line) => line.matchStatus === 'duplicate').length,
    alreadySettled: lines.filter((line) => line.matchStatus === 'already_settled').length,
    collectedTotal: sum(lines.map((line) => line.collectedAmount)),
    expectedTotal: sum(lines.map((line) => line.expectedAmount)),
  };

  return { lines, totals };
}