import type { DataType } from '../../datatypes';
import type { DataColumn, TableData } from '../../types';
import {
    formatFloat32,
    formatLocalDateTime,
    formatValue,
    getColumnTexts,
    getCsvFileName,
    getRowsInTableOrder,
    hasTextValues,
    isTruncated,
    mapWithConcurrency,
    toCsv,
    toLines,
} from './rowTexts';

const makeColumn = (kind: string, extra: object = {}): DataColumn =>
    ({
        index: 0,
        key: `${kind}-column`,
        name: `${kind} column`,
        type: {
            kind,
            binary: false,
            lazy: false,
            optional: false,
            ...extra,
        } as DataType,
        editable: false,
        optional: false,
        computed: false,
        hidden: false,
        description: '',
        tags: [],
    }) as DataColumn;

const long = (length: number, end = '') => 'x'.repeat(length - end.length) + end;

describe('hasTextValues', () => {
    it.each(['str', 'int', 'float', 'bool', 'datetime', 'Category'])(
        'is true for %s',
        (kind) => expect(hasTextValues(makeColumn(kind))).toBe(true)
    );
    it.each(['Image', 'Audio', 'Video', 'Mesh', 'array', 'Embedding', 'Window'])(
        'is false for %s',
        (kind) => expect(hasTextValues(makeColumn(kind))).toBe(false)
    );
});

describe('isTruncated', () => {
    const str = makeColumn('str');
    it('is true for the first 97 characters and three dots', () => {
        expect(isTruncated(str, long(100, '...'))).toBe(true);
    });
    it('is false for other strings', () => {
        expect(isTruncated(str, long(99, '...'))).toBe(false);
        expect(isTruncated(str, long(101, '...'))).toBe(false);
        expect(isTruncated(str, long(100))).toBe(false);
        expect(isTruncated(str, null)).toBe(false);
    });
    it('is false for columns that are not strings', () => {
        expect(isTruncated(makeColumn('Video'), long(100, '...'))).toBe(false);
    });
    it('counts characters like the backend, an emoji is one', () => {
        // 97 characters, 7 of them emoji of two UTF-16 code units each: 107 in length
        const cut = long(90) + '\u{1F600}'.repeat(7) + '...';
        expect(cut.length).toBe(107);
        expect(isTruncated(str, cut)).toBe(true);
        // all 97 characters are emoji, the longest a cut text can be
        expect(isTruncated(str, '\u{1F680}'.repeat(97) + '...')).toBe(true);
    });
    it('is false for a text of 100 UTF-16 code units with fewer characters', () => {
        const text = '\u{1F600}'.repeat(48) + 'x...';
        expect(text.length).toBe(100);
        expect(isTruncated(str, text)).toBe(false);
        // more characters than the backend keeps, with a different end
        expect(isTruncated(str, '\u{1F600}'.repeat(60) + '...')).toBe(false);
    });
});

describe('formatFloat32', () => {
    it('uses the fewest digits that give the same 32 bit float', () => {
        expect(formatFloat32(Math.fround(0.1))).toBe('0.1');
        expect(formatFloat32(Math.fround(1.8571))).toBe('1.8571');
        expect(formatFloat32(Math.fround(-2.5))).toBe('-2.5');
        expect(formatFloat32(Math.fround(16777216))).toBe('16777216');
        expect(formatFloat32(0)).toBe('0');
        expect(formatFloat32(Math.fround(1e-7))).toBe('1e-7');
    });
    it('reads back as the same float', () => {
        for (const value of [1 / 3, 123456.789, 3.4028234e38, 1.4e-45, -0.007]) {
            const float = Math.fround(value);
            expect(Math.fround(Number(formatFloat32(float)))).toBe(float);
        }
    });
    it('formats NaN as empty and infinity as a word', () => {
        expect(formatFloat32(NaN)).toBe('');
        expect(formatFloat32(Infinity)).toBe('Infinity');
        expect(formatFloat32(-Infinity)).toBe('-Infinity');
    });
});

describe('formatLocalDateTime', () => {
    afterEach(() => jest.restoreAllMocks());

    it('has the day and the time the table shows', () => {
        expect(formatLocalDateTime(new Date(2026, 2, 1, 0, 1, 7))).toMatch(
            /^2026-03-01T00:01:07[+-]\d\d:\d\d$/
        );
        expect(formatLocalDateTime(new Date(2026, 11, 31, 23, 59, 59))).toMatch(
            /^2026-12-31T23:59:59[+-]\d\d:\d\d$/
        );
    });
    it('names the same instant', () => {
        const dates = [
            new Date(2026, 2, 1, 0, 1, 7),
            new Date(Date.UTC(2026, 9, 5, 12, 30, 15, 250)),
            new Date(Date.UTC(2026, 6, 1, 0, 0, 0)),
            new Date(0),
        ];
        for (const date of dates) {
            expect(new Date(formatLocalDateTime(date)).getTime()).toBe(date.getTime());
        }
    });
    it('writes the milliseconds only if there are any', () => {
        expect(formatLocalDateTime(new Date(2026, 2, 1, 0, 1, 7, 5))).toMatch(
            /^2026-03-01T00:01:07\.005[+-]/
        );
        expect(formatLocalDateTime(new Date(2026, 2, 1, 0, 1, 7, 0))).toMatch(
            /^2026-03-01T00:01:07[+-]\d\d:\d\d$/
        );
    });
    it.each([
        [-60, '+01:00'],
        [0, '+00:00'],
        [480, '-08:00'],
        [-330, '+05:30'],
        [210, '-03:30'],
    ])('writes an offset of %i minutes from UTC as %s', (minutes, offset) => {
        jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(minutes);
        expect(formatLocalDateTime(new Date(2026, 2, 1, 0, 1, 7)).slice(-6)).toBe(
            offset
        );
    });
});

describe('formatValue', () => {
    it('formats scalars', () => {
        expect(formatValue(makeColumn('str'), 'a, b')).toBe('a, b');
        expect(formatValue(makeColumn('int'), 42)).toBe('42');
        expect(formatValue(makeColumn('int'), 0)).toBe('0');
        expect(formatValue(makeColumn('float'), Math.fround(0.1))).toBe('0.1');
        expect(formatValue(makeColumn('bool'), true)).toBe('true');
        expect(formatValue(makeColumn('bool'), false)).toBe('false');
    });
    it('formats a date as ISO 8601 in the time zone of the browser', () => {
        const date = new Date(2026, 9, 5, 12, 30, 15, 250);
        expect(formatValue(makeColumn('datetime'), date)).toMatch(
            /^2026-10-05T12:30:15\.250[+-]\d\d:\d\d$/
        );
        expect(formatValue(makeColumn('datetime'), new Date(NaN))).toBe('');
    });
    it('formats a category as its name', () => {
        const column = makeColumn('Category', {
            categories: { cat: 0, dog: 1 },
            invertedCategories: { 0: 'cat', 1: 'dog' },
        });
        expect(formatValue(column, 1)).toBe('dog');
        expect(formatValue(column, 0)).toBe('cat');
        expect(formatValue(column, -1)).toBe('');
    });
    it('formats missing values as empty', () => {
        expect(formatValue(makeColumn('str'), null)).toBe('');
        expect(formatValue(makeColumn('int'), undefined)).toBe('');
        expect(formatValue(makeColumn('float'), NaN)).toBe('');
    });
    it('has no text for other kinds', () => {
        expect(formatValue(makeColumn('Video'), 'path/to/video.mp4')).toBe('');
    });
});

describe('getRowsInTableOrder', () => {
    const data: TableData = {
        number: Int32Array.from([5, 9, 2, 7, 1, 8]),
    };
    it('orders by the index in the dataset if the table is not sorted', () => {
        expect(Array.from(getRowsInTableOrder(data, [4, 1, 3], []))).toEqual([1, 3, 4]);
    });
    it('orders by the sorted columns', () => {
        expect(
            Array.from(getRowsInTableOrder(data, [4, 1, 3], [['number', 'DESC']]))
        ).toEqual([1, 3, 4]);
        expect(
            Array.from(getRowsInTableOrder(data, [4, 1, 3], [['number', 'ASC']]))
        ).toEqual([4, 3, 1]);
    });
    it('orders rows that are equal by the index in the dataset', () => {
        const equal: TableData = { group: ['b', 'a', 'b', 'a'] };
        expect(
            Array.from(getRowsInTableOrder(equal, [3, 2, 1, 0], [['group', 'ASC']]))
        ).toEqual([1, 3, 0, 2]);
    });
    it('orders like the all and the filtered views, which list rows by their index', () => {
        for (const view of ['full', 'filtered'] as const) {
            expect(Array.from(getRowsInTableOrder(data, [4, 1, 3], [], view))).toEqual([
                1, 3, 4,
            ]);
        }
    });
    it('keeps the order of the selection in the selected view if the table is not sorted', () => {
        expect(
            Array.from(getRowsInTableOrder(data, [4, 1, 3], [], 'selected'))
        ).toEqual([4, 1, 3]);
    });
    it('orders rows that are equal by the order of the selection in the selected view', () => {
        const equal: TableData = { group: ['b', 'a', 'b', 'a'] };
        expect(
            Array.from(
                getRowsInTableOrder(equal, [3, 2, 1, 0], [['group', 'ASC']], 'selected')
            )
        ).toEqual([3, 1, 2, 0]);
    });
    it('orders by the sorted columns in the selected view', () => {
        expect(
            Array.from(
                getRowsInTableOrder(data, [4, 1, 3], [['number', 'ASC']], 'selected')
            )
        ).toEqual([4, 3, 1]);
    });
});

describe('mapWithConcurrency', () => {
    it('returns the results in the order of the items', async () => {
        const results = await mapWithConcurrency([30, 10, 20], 3, async (ms, index) => {
            await new Promise((resolve) => setTimeout(resolve, ms));
            return `${index}:${ms}`;
        });
        expect(results).toEqual(['0:30', '1:10', '2:20']);
    });
    it('runs not more than the limit at a time', async () => {
        let running = 0;
        let maximum = 0;
        await mapWithConcurrency(Array.from({ length: 20 }), 4, async () => {
            maximum = Math.max(maximum, ++running);
            await new Promise((resolve) => setTimeout(resolve, 2));
            running--;
        });
        expect(maximum).toBe(4);
    });
    it('handles no items', async () => {
        expect(await mapWithConcurrency([], 8, async () => 1)).toEqual([]);
    });
    it('rejects with the first error and starts no more calls', async () => {
        let started = 0;
        await expect(
            mapWithConcurrency(Array.from({ length: 50 }), 2, async () => {
                started++;
                await new Promise((resolve) => setTimeout(resolve, 1));
                throw new Error('failed');
            })
        ).rejects.toThrow('failed');
        expect(started).toBeLessThan(5);
    });
});

describe('getColumnTexts', () => {
    const str = makeColumn('str');
    const full = 'full text ' + long(150);
    const cut = full.slice(0, 97) + '...';
    const data: TableData = {
        [str.key]: ['zero', cut, null, 'three', cut],
    };

    it('formats the values of the rows in the order of the rows', async () => {
        const fetchText = jest.fn();
        const texts = await getColumnTexts(str, data, [3, 0, 2], fetchText);
        expect(texts).toEqual(['three', 'zero', '']);
        expect(fetchText).not.toHaveBeenCalled();
    });
    it('fetches the full text of a cut text only', async () => {
        const fetchText = jest.fn(
            async (_key: string, row: number) => `${full}#${row}`
        );
        const texts = await getColumnTexts(str, data, [4, 0, 1], fetchText);
        expect(texts).toEqual([`${full}#4`, 'zero', `${full}#1`]);
        expect(fetchText.mock.calls).toEqual([
            [str.key, 4],
            [str.key, 1],
        ]);
    });
    it('rejects if a text cannot be fetched', async () => {
        const fetchText = async () => {
            throw new Error('no connection');
        };
        await expect(getColumnTexts(str, data, [1], fetchText)).rejects.toThrow(
            'no connection'
        );
    });
    it('formats a column without values as empty texts', async () => {
        const missing = makeColumn('int');
        expect(await getColumnTexts(missing, {}, [0, 1], jest.fn())).toEqual(['', '']);
    });
});

describe('toLines', () => {
    it('puts one text in a line', () => {
        expect(toLines(['a', 'b', 'c'])).toBe('a\nb\nc');
        expect(toLines(['only'])).toBe('only');
        expect(toLines([])).toBe('');
    });
    it('keeps empty texts as empty lines', () => {
        expect(toLines(['a', '', 'c'])).toBe('a\n\nc');
    });
    it('replaces a line break in a text by a space', () => {
        expect(toLines(['a\nb', 'c\r\nd', 'e\rf'])).toBe('a b\nc d\ne f');
    });
});

describe('toCsv', () => {
    it('writes the header and a row for each row, each ended by CRLF', () => {
        expect(
            toCsv(
                ['id', 'n'],
                [
                    ['a', '1'],
                    ['b', '2'],
                ]
            )
        ).toBe('id,n\r\na,1\r\nb,2\r\n');
    });
    it('writes only the header if there are no rows', () => {
        expect(toCsv(['id', 'n'], [])).toBe('id,n\r\n');
    });
    it('quotes a field with a comma, a quote or a line break', () => {
        expect(
            toCsv(['x'], [['a,b'], ['say "hi"'], ['two\nlines'], ['cr\rhere']])
        ).toBe('x\r\n"a,b"\r\n"say ""hi"""\r\n"two\nlines"\r\n"cr\rhere"\r\n');
    });
    it('quotes the names in the header like the values', () => {
        expect(toCsv(['a,b', 'c'], [['1', '']])).toBe('"a,b",c\r\n1,\r\n');
    });
    it('keeps text in other alphabets as it is', () => {
        expect(toCsv(['λόγος'], [['γειά σου, κόσμε']])).toBe(
            'λόγος\r\n"γειά σου, κόσμε"\r\n'
        );
    });
});

describe('getCsvFileName', () => {
    it('names the file after the dataset file', () => {
        expect(getCsvFileName('table.csv')).toBe('table-selected-rows.csv');
        expect(getCsvFileName('tallymarks_dataset.h5')).toBe(
            'tallymarks_dataset-selected-rows.csv'
        );
        expect(getCsvFileName('my.data.set.parquet')).toBe(
            'my.data.set-selected-rows.csv'
        );
        expect(getCsvFileName('no-extension')).toBe('no-extension-selected-rows.csv');
        expect(getCsvFileName('pd.DataFrame')).toBe('pd.DataFrame-selected-rows.csv');
    });
    it('uses the name of the file without its folders', () => {
        expect(getCsvFileName('data/tables/table.csv')).toBe('table-selected-rows.csv');
        expect(getCsvFileName('C:\\data\\table.csv')).toBe('table-selected-rows.csv');
    });
    it('keeps letters of other alphabets and replaces characters that a file name cannot have', () => {
        expect(getCsvFileName('таблица.csv')).toBe('таблица-selected-rows.csv');
        expect(getCsvFileName('a:b?c.csv')).toBe('a_b_c-selected-rows.csv');
    });
    it('has a name if the dataset has none', () => {
        expect(getCsvFileName()).toBe('spotlight-selected-rows.csv');
        expect(getCsvFileName('')).toBe('spotlight-selected-rows.csv');
        expect(getCsvFileName('.csv')).toBe('spotlight-selected-rows.csv');
    });
});
