import { isCategorical } from '../../datatypes';
import type { Sorting } from '../../stores/dataset';
import type { DataColumn, TableData, TableView } from '../../types';
import { sortIndices } from './sortIndices';

/**
 * Kinds of columns whose values are copied and exported as text. The values of the
 * other kinds (images, audio, video, meshes, arrays, embeddings, ...) have no text.
 */
const TEXT_KINDS = ['str', 'int', 'float', 'bool', 'datetime', 'Category'];

export const hasTextValues = (column: DataColumn): boolean =>
    TEXT_KINDS.includes(column.type.kind);

// The backend cuts a string that is longer than 100 characters to its first 97
// characters and "..." in the table, and sends the full string for a single cell.
// It counts characters as Python does, by code point: an emoji is one character
// there and two (a surrogate pair) in the length of a JavaScript string.
const TRUNCATED_LENGTH = 100;
const ELLIPSIS = '...';

export const isTruncated = (column: DataColumn, value: unknown): boolean =>
    column.type.kind === 'str' &&
    typeof value === 'string' &&
    // the 97 characters take one or two UTF-16 code units each, the ellipsis three
    value.length >= TRUNCATED_LENGTH &&
    value.length <= 2 * (TRUNCATED_LENGTH - ELLIPSIS.length) + ELLIPSIS.length &&
    value.endsWith(ELLIPSIS) &&
    Array.from(value).length === TRUNCATED_LENGTH;

/**
 * Format a 32 bit float with the fewest digits that read back as the same float.
 * Float columns are held with 32 bits, so `0.1` is `0.10000000149011612` as a double.
 */
export const formatFloat32 = (value: number): string => {
    if (Number.isNaN(value)) return '';
    if (!Number.isFinite(value)) return String(value);
    for (let digits = 1; digits <= 9; digits++) {
        const candidate = Number(value.toPrecision(digits));
        if (Math.fround(candidate) === value) return String(candidate);
    }
    return String(value);
};

const pad = (value: number, length = 2): string => String(value).padStart(length, '0');

/**
 * The date and time as ISO 8601 text in the time zone of the browser, with its offset
 * from UTC, as in `2026-03-01T00:01:00+01:00`. It is the day and time the table shows
 * (also in the offset, which the table does not show), and it still names one instant.
 */
export const formatLocalDateTime = (date: Date): string => {
    const offset = -Math.round(date.getTimezoneOffset());
    const milliseconds = date.getMilliseconds();
    return (
        `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
        `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}` +
        (milliseconds > 0 ? `.${pad(milliseconds, 3)}` : '') +
        `${offset < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`
    );
};

/**
 * Format a value of the table as text. Missing values are empty.
 */
export const formatValue = (column: DataColumn, value: unknown): string => {
    if (value === null || value === undefined) return '';
    const type = column.type;
    switch (type.kind) {
        case 'str':
        case 'int':
            return String(value);
        case 'float':
            return formatFloat32(value as number);
        case 'bool':
            return value ? 'true' : 'false';
        case 'datetime':
            return value instanceof Date
                ? Number.isNaN(value.getTime())
                    ? ''
                    : formatLocalDateTime(value)
                : String(value);
        case 'Category':
            return isCategorical(type)
                ? (type.invertedCategories[value as number] ?? '')
                : '';
        default:
            return '';
    }
};

/**
 * The rows in the order the table lists them: ordered by the sorted columns, rows that
 * are equal in all of them (or all rows, if the table is not sorted) by their index in
 * the dataset. The Selected view is the exception: it lists the rows that are equal in
 * all sorted columns in the order they were selected, and so does this function for it.
 */
export const getRowsInTableOrder = (
    data: TableData,
    rows: ArrayLike<number>,
    sorting: [string, Sorting][],
    tableView: TableView = 'full'
): Int32Array =>
    sortIndices(
        data,
        tableView === 'selected' ? rows : Int32Array.from(rows).sort(),
        sorting
    );

/**
 * Run the function for every item, but not more than `limit` at a time.
 * Rejects with the first error and starts no more calls after it.
 */
export const mapWithConcurrency = async <T, R>(
    items: readonly T[],
    limit: number,
    fn: (item: T, index: number) => Promise<R>
): Promise<R[]> => {
    const results = new Array<R>(items.length);
    let next = 0;
    let failed = false;
    const run = async () => {
        while (next < items.length && !failed) {
            const index = next++;
            try {
                results[index] = await fn(items[index], index);
            } catch (error) {
                failed = true;
                throw error;
            }
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
    return results;
};

export type FetchText = (columnKey: string, row: number) => Promise<string>;

const FETCH_CONCURRENCY = 8;

/**
 * The texts of a column for the rows, in the order of the rows. The full text of a long
 * string, which the table only holds in part, is fetched with `fetchText`.
 */
export const getColumnTexts = async (
    column: DataColumn,
    data: TableData,
    rows: ArrayLike<number>,
    fetchText: FetchText
): Promise<string[]> => {
    const values = data[column.key];
    const rowList = Array.from(rows);
    const texts = rowList.map((row) => formatValue(column, values?.[row]));
    const truncated = rowList
        .map((row, position) => ({ row, position }))
        .filter(({ row }) => isTruncated(column, values?.[row]));
    await mapWithConcurrency(
        truncated,
        FETCH_CONCURRENCY,
        async ({ row, position }) => {
            texts[position] = await fetchText(column.key, row);
        }
    );
    return texts;
};

/**
 * One text per line. A line break inside a text becomes a space, to keep one line per text.
 */
export const toLines = (texts: string[]): string =>
    texts.map((text) => text.replace(/\r\n|\r|\n/g, ' ')).join('\n');

const toCsvField = (text: string): string =>
    /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;

/**
 * Comma separated values as in RFC 4180: a field with a comma, a quote or a line
 * break is quoted, a quote in it is doubled, and every row ends with CRLF.
 */
export const toCsv = (header: string[], rows: string[][]): string =>
    [header, ...rows].map((row) => row.map(toCsvField).join(',') + '\r\n').join('');

/**
 * The name of the file with the selected rows of a dataset: `table-selected-rows.csv`
 * for the dataset file `data/table.csv`.
 */
export const getCsvFileName = (datasetFileName?: string): string => {
    const name = (datasetFileName ?? '').split(/[\\/]/).pop() ?? '';
    // a file extension is short (the name of a table in memory, "pd.DataFrame", has none)
    const stem = name.replace(/\.[A-Za-z0-9]{1,8}$/, '').replace(/[:*?"<>|]/g, '_');
    return `${stem || 'spotlight'}-selected-rows.csv`;
};
