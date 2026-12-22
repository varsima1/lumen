import { once } from 'node:events';
import writeExcelFile from 'write-excel-file/node';
import { AppError } from '@lumen/server-core/common/errors';

const MAX_XLSX_ROWS = 50_000;

/**
 * Prevents spreadsheet applications from evaluating exported text as a formula. Text that already
 * starts with an apostrophe before such a character gets another one, so that `restoreText` is exact.
 */
const neutralize = (value) =>
  typeof value === 'string' && /^'*[=+@\t\r-]/.test(value) && Number.isNaN(Number(value))
    ? `'${value}`
    : value;
/** Removes the protection again when an exported file is imported. */
export const restoreText = (value) => (/^'+[=+@\t\r-]/.test(value) ? value.slice(1) : value);
const toText = (value) => String(neutralize(value ?? ''));
const toCsv = (values) =>
  `${values.map((value) => (/[",\n\r;]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)).join(',')}\r\n`;

/** Streams rows as UTF-8 CSV (with BOM so Excel shows Georgian correctly). */
export async function sendCsv(res, filename, columns, rows) {
  res.attachment(`${filename}.csv`).type('text/csv; charset=utf-8');
  res.write(`\uFEFF${toCsv(columns)}`);
  for await (const row of rows)
    if (!res.write(toCsv(columns.map((column) => toText(row[column]))))) await once(res, 'drain');
  res.end();
}

export async function sendXlsx(res, filename, columns, rows) {
  const data = [columns.map((column) => ({ value: column, fontWeight: 'bold', type: String }))];
  for await (const row of rows) {
    if (data.length > MAX_XLSX_ROWS) throw new AppError(413, 'too_many_rows');
    data.push(columns.map((column) => ({ value: toText(row[column]), type: String })));
  }
  const buffer = await writeExcelFile(data, { columns: columns.map(() => ({ width: 22 })) }).toBuffer();
  res
    .attachment(`${filename}.xlsx`)
    .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    .send(buffer);
}

export const sender = (format) => (format === 'xlsx' ? sendXlsx : sendCsv);
