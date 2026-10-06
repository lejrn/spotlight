import { sortIndices } from './sortIndices';
import type { TableData } from '../../types';

const data: TableData = {
    name: ['b', 'a', 'c', 'a', 'a'],
    value: Float32Array.from([2, 5, NaN, 1, 2]),
};
const all = [0, 1, 2, 3, 4];

it('keeps the order of the indices without sorting', () => {
    expect(Array.from(sortIndices(data, [3, 0, 4], []))).toEqual([3, 0, 4]);
});

it('sorts ascending and descending', () => {
    expect(Array.from(sortIndices(data, all, [['name', 'ASC']]))).toEqual([
        1, 3, 4, 0, 2,
    ]);
    expect(Array.from(sortIndices(data, all, [['name', 'DESC']]))).toEqual([
        2, 0, 1, 3, 4,
    ]);
});

it('sorts only the given indices', () => {
    expect(Array.from(sortIndices(data, [4, 2, 1], [['name', 'ASC']]))).toEqual([
        4, 1, 2,
    ]);
});

it('puts NaN before numbers when ascending', () => {
    expect(Array.from(sortIndices(data, all, [['value', 'ASC']]))).toEqual([
        2, 3, 0, 4, 1,
    ]);
    expect(Array.from(sortIndices(data, all, [['value', 'DESC']]))).toEqual([
        1, 0, 4, 3, 2,
    ]);
});

it('uses the next column to order equal values', () => {
    expect(
        Array.from(
            sortIndices(data, all, [
                ['name', 'ASC'],
                ['value', 'DESC'],
            ])
        )
    ).toEqual([1, 4, 3, 0, 2]);
    expect(
        Array.from(
            sortIndices(data, all, [
                ['value', 'ASC'],
                ['name', 'ASC'],
            ])
        )
    ).toEqual([2, 3, 4, 0, 1]);
});
