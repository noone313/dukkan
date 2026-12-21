import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import type { DbHandle } from '../../../core/db.module';
import { CodSettlementsService } from './cod-settlements.service';

const service = new CodSettlementsService({ db: {} } as unknown as DbHandle);

function upload(buffer: Buffer, originalname = 'statement.xlsx'): Express.Multer.File {
  return { originalname, size: buffer.length, buffer } as unknown as Express.Multer.File;
}

async function workbookBuffer(build: (sheet: ExcelJS.Worksheet) => void): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('statement');
  build(sheet);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

describe('CodSettlementsService XLSX parsing', () => {
  it('reads the first sheet, drops the 1-based empty row and uses cached formula results', async () => {
    const buffer = await workbookBuffer((sheet) => {
      sheet.addRow(['order_number', 'amount', 'note']);
      sheet.addRow([1001, 25000, 'ok']);
      sheet.addRow([1002, { formula: 'B2*2', result: 50000 }, 'formula']);
    });

    const preview = await service.preview(upload(buffer));

    expect(preview.columns).toEqual(['order_number', 'amount', 'note']);
    expect(preview.rowCount).toBe(2);
    expect(preview.rows).toEqual([
      ['1001', '25000', 'ok'],
      ['1002', '50000', 'formula'],
    ]);
  });

  it('rejects an xlsx extension whose content is not a workbook', async () => {
    await expect(service.preview(upload(Buffer.from('not a zip'), 'fake.xlsx'))).rejects.toMatchObject({
      message: 'INVALID_FILE_TYPE',
    });
  });
});
