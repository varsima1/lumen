/** Worker thread: parses CSV or XLSX so that large files never block HTTP requests. */
import { parentPort, workerData } from 'node:worker_threads';
import { parse } from 'csv-parse/sync';
import { readSheet } from 'read-excel-file/node';

const BATCH = 500;
const { buffer, format, maxRows } = workerData;

const toText = (cell) => {
  if (cell === null || cell === undefined) return '';
  return (cell instanceof Date ? cell.toISOString().slice(0, 10) : String(cell)).trim().slice(0, 20_000);
};

function detectDelimiter(text) {
  const [firstLine] = text.split('\n', 1);
  return [',', ';', '\t'].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
}

async function readRows() {
  if (format === 'xlsx') return readSheet(Buffer.from(buffer));
  const text = Buffer.from(buffer)
    .toString('utf8')
    .replace(/^\uFEFF/, '');
  return parse(text, { delimiter: detectDelimiter(text), relax_column_count: true, skip_empty_lines: true });
}

const [headers = [], ...rows] = await readRows();
if (rows.length > maxRows) {
  parentPort.postMessage({ type: 'error', code: 'too_many_rows' });
} else {
  parentPort.postMessage({ type: 'headers', headers: headers.map(toText) });
  for (let start = 0; start < rows.length; start += BATCH) {
    parentPort.postMessage({
      type: 'rows',
      start,
      rows: rows.slice(start, start + BATCH).map((row) => row.map(toText)),
    });
  }
  parentPort.postMessage({ type: 'done', total: rows.length });
}
