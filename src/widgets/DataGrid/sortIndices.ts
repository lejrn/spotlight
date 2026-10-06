import type { Sorting } from '../../stores/dataset';
import type { TableData } from '../../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const isNothing = (value: any) => {
    return value === null || Number.isNaN(value);
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const compareRowValues = (a: any, b: any) => {
    if (a instanceof Array && b instanceof Array) {
        for (let i = 0; i < a.length; ++i) {
            if (a[i] > b[i]) return 1;
            if (a[i] < b[i]) return -1;
        }
        return 0;
    }
    // value > undefined (lazy value) > nothing (null/NaN)
    if (isNothing(b) && !isNothing(a)) return 1;
    if (isNothing(a) && !isNothing(b)) return -1;
    if (b === undefined && a !== undefined) return 1;
    if (a === undefined && b !== undefined) return -1;
    if (a > b) return 1;
    if (b > a) return -1;
    return 0;
};

export const sortIndices = (
    data: TableData,
    indices: ArrayLike<number>,
    sortColumns: [string, Sorting][]
): Int32Array => {
    const sortKeys = sortColumns.map(([columnKey, sorting]): [string, number] => [
        columnKey,
        sorting === 'ASC' ? 1 : -1,
    ]);

    return new Int32Array(indices).sort((a, b) => {
        let comp = 0;
        let sortingIndex = 0;

        while (comp === 0 && sortingIndex < sortKeys.length) {
            const [key, dir] = sortKeys[sortingIndex];
            sortingIndex += 1;
            comp = dir * compareRowValues(data[key]?.[a], data[key]?.[b]);
        }
        return comp;
    });
};
