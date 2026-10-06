import * as React from 'react';
import { FunctionComponent, useCallback, useContext, useMemo } from 'react';
import { Dataset, Sorting, useDataset } from '../../../stores/dataset';
import { sortIndices } from '../sortIndices';
import { useTableView } from './tableViewContext';

type SortingContextState = {
    sorting: [string, Sorting][];
    setSorting: React.Dispatch<React.SetStateAction<[string, Sorting][]>>;
    sortedIndices: Int32Array;
    getOriginalIndex: (sortedIndex: number) => number;
    getSortedIndex: (originalIndex: number) => number;
};

export const SortingContext = React.createContext<SortingContextState>({
    sorting: [],
    setSorting: () => null,
    sortedIndices: new Int32Array(),
    getOriginalIndex: () => 0,
    getSortedIndex: () => 0,
});

const dataSelector = (d: Dataset) => d.columnData;
const indicesSelector = (d: Dataset) => d.indices;
const filteredIndicesSelector = (d: Dataset) => d.filteredIndices;
const selectedIndicesSelector = (d: Dataset) => d.selectedIndices;

export const SortingProvider: FunctionComponent<
    Pick<SortingContextState, 'sorting' | 'setSorting'> & { children: React.ReactNode }
> = ({ sorting, setSorting, children }) => {
    const { tableView } = useTableView();
    const data = useDataset(dataSelector);
    const allIndices = useDataset(indicesSelector);
    const filteredIndices = useDataset(filteredIndicesSelector);
    const selectedIndices = useDataset(selectedIndicesSelector);

    const indices =
        tableView === 'filtered'
            ? filteredIndices
            : tableView === 'selected'
              ? selectedIndices
              : allIndices;

    const sortedIndices = useMemo(
        () => sortIndices(data, indices, sorting),
        [data, indices, sorting]
    );

    const reverseSortedIndices = useMemo(() => {
        const reverse = Array(sortedIndices.length).fill(0);
        for (let i = 0; i < sortedIndices.length; i++) {
            reverse[sortedIndices[i]] = i;
        }
        return reverse;
    }, [sortedIndices]);

    const getOriginalIndex = useCallback(
        (sortedIndex: number) => sortedIndices[sortedIndex],
        [sortedIndices]
    );

    const getSortedIndex = useCallback(
        (originaIndex: number) => reverseSortedIndices[originaIndex],
        [reverseSortedIndices]
    );

    return (
        <SortingContext.Provider
            value={{
                sorting,
                setSorting,
                sortedIndices,
                getOriginalIndex,
                getSortedIndex,
            }}
        >
            {children}
        </SortingContext.Provider>
    );
};

export const useSortings = (): [string, Sorting][] => {
    const { sorting } = useContext(SortingContext);
    return sorting;
};

export const useSortByColumn = (
    columnKey: string
): [Sorting | undefined, (sorting?: Sorting | undefined) => void, () => void] => {
    const { sorting, setSorting } = useContext(SortingContext);
    const columnSorting = useMemo(
        () => sorting.find(([key]) => key === columnKey)?.[1] || undefined,
        [sorting, columnKey]
    );

    const sortBy = useCallback(
        (sorting?: Sorting) => {
            setSorting((sortings) => {
                const newSortings =
                    sortings?.filter(([key]) => key !== columnKey) || [];
                if (sorting) newSortings.unshift([columnKey, sorting]);
                return newSortings;
            });
        },
        [setSorting, columnKey]
    );

    const resetSorting = useCallback(() => setSorting([]), [setSorting]);

    return [columnSorting, sortBy, resetSorting];
};
