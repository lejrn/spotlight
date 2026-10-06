import { saveAs } from 'file-saver';
import { toast } from 'react-toastify';
import api from '../../api';
import { notify, notifyAPIError, notifyError } from '../../notify';
import { useDataset } from '../../stores/dataset';
import type { Sorting } from '../../stores/dataset';
import type { DataColumn, TableView } from '../../types';
import {
    FetchText,
    getColumnTexts,
    getCsvFileName,
    getRowsInTableOrder,
    hasTextValues,
    toCsv,
    toLines,
} from './rowTexts';
import { whileRunning } from './whileRunning';

const fetchText: FetchText = (columnKey, row) =>
    api.table.getCell({
        column: columnKey,
        row,
        generationId: useDataset.getState().generationID,
    });

/**
 * Show a message while a task runs that takes a while, the fetching of the full texts
 * of many rows: `whileRunning(task, showProgress('...'))`.
 */
const showProgress = (message: string) => () => {
    const id = toast.loading(message);
    return () => toast.dismiss(id);
};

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
        const texts = await whileRunning(
            getColumnTexts(column, columnData, rows, fetchText),
            showProgress(`Copying ${rows.length} Values...`)
        );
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

/**
 * Save the selected rows as a CSV file (UTF-8): the text, number, boolean, date and
 * category columns of `columns`, in their order, and the rows in the order the table
 * lists them (see `copySelectedValues`).
 */
export const exportSelectedRows = async (
    columns: DataColumn[],
    sorting: [string, Sorting][],
    tableView: TableView
): Promise<void> => {
    const { columnData, selectedIndices, filename } = useDataset.getState();
    const rows = getRowsInTableOrder(columnData, selectedIndices, sorting, tableView);
    if (rows.length === 0) return;

    const exported = columns.filter(hasTextValues);
    const skipped = columns.filter((column) => !hasTextValues(column));
    if (exported.length === 0) {
        notifyError('No visible column can be exported');
        return;
    }

    try {
        const getTexts = async () => {
            const columnTexts: string[][] = [];
            for (const column of exported) {
                columnTexts.push(
                    await getColumnTexts(column, columnData, rows, fetchText)
                );
            }
            return columnTexts;
        };
        const columnTexts = await whileRunning(
            getTexts(),
            showProgress(`Exporting ${rows.length} Rows...`)
        );
        const csv = toCsv(
            exported.map((column) => column.name),
            Array.from(rows, (_, position) =>
                columnTexts.map((texts) => texts[position])
            )
        );
        saveAs(
            new Blob([csv], { type: 'text/csv;charset=utf-8' }),
            getCsvFileName(filename)
        );
        const count = rows.length === 1 ? '1 Row' : `${rows.length} Rows`;
        notify(
            skipped.length > 0
                ? `${count} Exported, not exported: ${skipped.map((c) => c.name).join(', ')}`
                : `${count} Exported`
        );
    } catch (error) {
        notifyFailure(error, 'Failed to export the rows');
    }
};
