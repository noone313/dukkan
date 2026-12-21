import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  COD_MAX_ROWS,
  COD_ZIP_MAX_ENTRIES,
  COD_ZIP_MAX_UNCOMPRESSED_BYTES,
  inspectZip,
  matchCodRows,
  parseAmount,
  parseCsv,
  type CodOrderCandidate,
  type CodRawRow,
} from './cod-settlement';

function buildZip(entries: { name: string; data: Buffer; declaredUncompressed?: number }[]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const compressed = deflateRawSync(entry.data);
    const name = Buffer.from(entry.name);
    const uncompressed = entry.declaredUncompressed ?? entry.data.length;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(uncompressed, 22);
    local.writeUInt16LE(name.length, 26);
    const localEntry = Buffer.concat([local, name, compressed]);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(uncompressed, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([central, name]));

    locals.push(localEntry);
    offset += localEntry.length;
  }
  const central = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, central, eocd]);
}

function order(overrides: Partial<CodOrderCandidate> = {}): CodOrderCandidate {
  return {
    id: 'order-1',
    number: 1,
    trackingCode: '',
    phone: '9647700000000',
    paymentMethod: 'cod',
    status: 'delivered',
    total: '100000.00',
    codSettledAt: null,
    ...overrides,
  };
}

function row(overrides: Partial<CodRawRow> = {}): CodRawRow {
  return {
    rowNumber: 1,
    reference: '1',
    referenceType: 'order_number',
    collectedAmount: 100000,
    amountValid: true,
    deliveryFee: null,
    courierStatus: null,
    ...overrides,
  };
}

describe('parseCsv', () => {
  it('strips a BOM and detects semicolon separators with quoted values', () => {
    const table = parseCsv('\uFEFForder_number;amount;note\n1;1,234;hello\n2;"2,000";x,y\n');

    expect(table.columns).toEqual(['order_number', 'amount', 'note']);
    expect(table.rowCount).toBe(2);
    expect(table.rows).toEqual([
      ['1', '1,234', 'hello'],
      ['2', '2,000', 'x,y'],
    ]);
    expect(parseAmount(table.rows[0]![1]!)).toBe(1234);
    expect(parseAmount(table.rows[1]![1]!)).toBe(2000);
  });

  it('supports comma separators with quoted thousands separators', () => {
    const table = parseCsv('order_number,amount\n100,"1,234"\n');
    expect(table.columns).toEqual(['order_number', 'amount']);
    expect(table.rows).toEqual([['100', '1,234']]);
    expect(parseAmount(table.rows[0]![1]!)).toBe(1234);
  });

  it('rejects files with more rows than the limit', () => {
    const rows = Array.from({ length: COD_MAX_ROWS + 1 }, (_, index) => `${index},1`).join('\n');
    expect(() => parseCsv(`order_number,amount\n${rows}\n`)).toThrow('TOO_MANY_ROWS');
  });
});

describe('inspectZip', () => {
  it('accepts a regular small archive', () => {
    const info = inspectZip(buildZip([{ name: 'a.txt', data: Buffer.from('hello') }]));
    expect(info.entries).toBe(1);
    expect(info.uncompressedBytes).toBe(5);
  });

  it('rejects too many entries', () => {
    const zip = buildZip(
      Array.from({ length: COD_ZIP_MAX_ENTRIES + 1 }, (_, index) => ({
        name: `f${index}.txt`,
        data: Buffer.from('x'),
      })),
    );
    expect(() => inspectZip(zip)).toThrow('ZIP_ENTRY_LIMIT');
  });

  it('rejects a declared uncompressed size above the limit without inflating it', () => {
    const zip = buildZip([
      {
        name: 'bomb.bin',
        data: Buffer.from('x'),
        declaredUncompressed: COD_ZIP_MAX_UNCOMPRESSED_BYTES + 1,
      },
    ]);
    expect(() => inspectZip(zip)).toThrow('ZIP_UNCOMPRESSED_LIMIT');
  });

  it('rejects an extreme compression ratio', () => {
    const zip = buildZip([{ name: 'zeros.bin', data: Buffer.alloc(2 * 1024 * 1024) }]);
    expect(() => inspectZip(zip)).toThrow('ZIP_RATIO_LIMIT');
  });

  it('rejects data that is not a zip archive', () => {
    expect(() => inspectZip(Buffer.from('not a zip'))).toThrow('INVALID_ZIP');
  });
});

describe('parseAmount', () => {
  it('parses Arabic-Indic digits and thousand separators', () => {
    expect(parseAmount('١٬٢٣٤')).toBe(1234);
    expect(parseAmount('١٢٣٤')).toBe(1234);
    expect(parseAmount('1 234')).toBe(1234);
    expect(parseAmount('1.234')).toBe(1234);
    expect(parseAmount('1,234.00')).toBe(1234);
  });

  it('rejects fractional and malformed amounts', () => {
    expect(parseAmount('1234.56')).toBeNull();
    expect(parseAmount('12,34')).toBeNull();
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('-100')).toBe(-100);
  });
});

describe('matchCodRows', () => {
  it('classifies every match status and keeps integer-safe totals', () => {
    const orders = [
      order({ id: 'o1', number: 1, phone: '9647700000000' }),
      order({ id: 'o2', number: 2, total: '200000.00', phone: '9647700000002' }),
      order({ id: 'o3', number: 3, paymentMethod: 'card', total: '300000.00', phone: '9647700000003' }),
      order({ id: 'o4', number: 4, status: 'cancelled', total: '400000.00', phone: '9647700000004' }),
      order({ id: 'o5', number: 5, status: 'pending', total: '500000.00', phone: '9647700000005' }),
      order({ id: 'o6', number: 6, total: '600000.00', phone: '9647700000006', codSettledAt: '2026-01-01T00:00:00.000Z' }),
      order({ id: 'o7', number: 7, phone: '9647700000001', total: '700000.00' }),
      order({ id: 'o8', number: 8, phone: '9647700000001', total: '800000.00' }),
      order({ id: 'o9', number: 9, trackingCode: 'T9', phone: '9647700000009', total: '90000.00' }),
      order({ id: 'o10', number: 10, phone: '9647700000010', total: '100000.00' }),
    ];

    const result = matchCodRows(
      [
        row({ rowNumber: 1, reference: '1', collectedAmount: 100000 }),
        row({ rowNumber: 2, reference: '2', collectedAmount: 250000 }),
        row({ rowNumber: 3, reference: '999', collectedAmount: 1 }),
        row({ rowNumber: 4, reference: '3', collectedAmount: 300000 }),
        row({ rowNumber: 5, reference: '4', collectedAmount: 400000 }),
        row({ rowNumber: 6, reference: '5', collectedAmount: 500000 }),
        row({ rowNumber: 7, reference: '6', collectedAmount: 600000 }),
        row({ rowNumber: 8, reference: '9647700000001', referenceType: 'phone', collectedAmount: 700000 }),
        row({ rowNumber: 9, reference: '10', collectedAmount: 100000 }),
        row({ rowNumber: 10, reference: '10', collectedAmount: 100000 }),
        row({ rowNumber: 11, reference: 'T9', referenceType: 'tracking_code', collectedAmount: 90000 }),
        row({
          rowNumber: 12,
          reference: '٩٦٤٧٧٠٠٠٠٠٠٠٠',
          referenceType: 'phone',
          collectedAmount: 100000,
        }),
      ],
      orders,
    );

    expect(result.totals.rowCount).toBe(12);
    expect(result.totals.matched).toBe(3);
    expect(result.totals.amountMismatch).toBe(1);
    expect(result.totals.notFound).toBe(4);
    expect(result.totals.duplicate).toBe(3);
    expect(result.totals.alreadySettled).toBe(1);
    expect(result.totals.collectedTotal).toBe('3240001');
    expect(result.totals.expectedTotal).toBe('1090000');

    expect(result.lines[0]).toMatchObject({ matchStatus: 'matched', orderId: 'o1', note: 'OK' });
    expect(result.lines[1]).toMatchObject({
      matchStatus: 'amount_mismatch',
      orderId: 'o2',
      expectedAmount: 200000,
      note: 'AMOUNT_MISMATCH:DELTA=50000',
    });
    expect(result.lines[2]).toMatchObject({
      matchStatus: 'not_found',
      orderId: null,
      note: 'ORDER_NOT_FOUND',
    });
    expect(result.lines[3]).toMatchObject({ matchStatus: 'not_found', note: 'NOT_COD' });
    expect(result.lines[4]).toMatchObject({ matchStatus: 'not_found', note: 'ORDER_CANCELLED' });
    expect(result.lines[5]).toMatchObject({ matchStatus: 'not_found', note: 'NOT_DELIVERED' });
    expect(result.lines[6]).toMatchObject({
      matchStatus: 'already_settled',
      orderId: 'o6',
      expectedAmount: 600000,
    });
    expect(result.lines[7]).toMatchObject({
      matchStatus: 'duplicate',
      note: 'MULTIPLE_ORDERS',
    });
    expect(result.lines[8]!.matchStatus).toBe('duplicate');
    expect(result.lines[9]!.matchStatus).toBe('duplicate');
    expect(result.lines[10]).toMatchObject({
      matchStatus: 'matched',
      orderId: 'o9',
      note: 'OK',
    });
    expect(result.lines[11]).toMatchObject({
      matchStatus: 'matched',
      orderId: 'o1',
      note: 'OK',
    });
  });

  it('prefers the open order when a phone matches settled and open orders', () => {
    const orders = [
      order({ id: 's1', number: 1, phone: '9647711111111', codSettledAt: '2026-01-01T00:00:00.000Z' }),
      order({ id: 's2', number: 2, phone: '9647711111111' }),
      order({ id: 's3', number: 3, phone: '9647722222222', codSettledAt: '2026-01-01T00:00:00.000Z' }),
      order({ id: 's4', number: 4, phone: '9647733333333' }),
      order({ id: 's5', number: 5, phone: '9647733333333' }),
    ];
    const result = matchCodRows(
      [
        row({ reference: '9647711111111', referenceType: 'phone' }),
        row({ reference: '9647722222222', referenceType: 'phone' }),
        row({ reference: '9647733333333', referenceType: 'phone' }),
      ],
      orders,
    );

    expect(result.lines[0]).toMatchObject({ matchStatus: 'matched', orderId: 's2' });
    expect(result.lines[1]).toMatchObject({ matchStatus: 'already_settled', orderId: 's3' });
    expect(result.lines[2]).toMatchObject({ matchStatus: 'duplicate', note: 'MULTIPLE_ORDERS' });
  });

  it('honours courier status and marks reviewed files', () => {
    const orders = [order({ id: 'o1', number: 1 }), order({ id: 'o2', number: 2 })];
    const result = matchCodRows(
      [
        row({ rowNumber: 1, reference: '1', collectedAmount: 100000, courierStatus: 'delivered' }),
        row({ rowNumber: 2, reference: '2', collectedAmount: 200000, courierStatus: 'returned' }),
      ],
      orders,
      { hasStatusColumn: true },
    );

    expect(result.lines[0]!.matchStatus).toBe('matched');
    expect(result.lines[0]!.fileStatus).toBe('reviewed');
    expect(result.lines[1]).toMatchObject({
      matchStatus: 'not_found',
      note: 'COURIER_STATUS:returned',
    });
  });
});