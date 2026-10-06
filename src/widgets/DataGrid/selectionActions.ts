import api from '../../api';
import { notify, notifyAPIError, notifyError } from '../../notify';
import { useDataset } from '../../stores/dataset';
import type { Sorting } from '../../stores/dataset';
import type { DataColumn, TableView } from '../../types';
import { FetchText, getColumnTexts, getRowsInTableOrder, toLines } from './rowTexts';

const fetchText: FetchText = (columnKey, row) =>
    api.table.getCell({
        column: columnKey,
        row,
        generationId: useDataset.getState().generationID,
    });

const notifyFailure = (error: unknown, message: string) => {
    console.error(error);
    if ((error as { response?: unknown })?.response) {
        notifyAPIError(error);
    } else {
        notifyError(message);
    }
};

/**
 * Copy the values of a column for all selected rows to the clipboard, one value per
 * line, in the order the table lists the rows: the sorting that is applied, otherwise
 * the order of the dataset (in the Selected view, the order of the selection).
 */
export const copySelectedValues = async (
    column: DataColumn,
    sorting: [string, Sorting][],
    tableView: TableView
): Promise<void> => {
    const { columnData, selectedIndices } = useDataset.getState();
    const rows = getRowsInTableOrder(columnData, selectedIndices, sorting, tableView);
    if (rows.length === 0) return;

    try {
        const texts = await getColumnTexts(column, columnData, rows, fetchText);
        await navigator.clipboard.writeText(toLines(texts));
        notify(
            texts.length === 1
                ? '1 Value Copied to Clipboard'
                : `${texts.length} Values Copied to Clipboard`
        );
    } catch (error) {
        notifyFailure(error, 'Failed to copy the values');
    }
};
