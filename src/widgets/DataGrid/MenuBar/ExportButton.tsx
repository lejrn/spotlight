import { FunctionComponent, useCallback, useContext } from 'react';
import 'twin.macro';
import Button from '../../../components/ui/Button';
import Dropdown, { DropdownContext } from '../../../components/ui/Dropdown';
import Menu from '../../../components/ui/Menu';
import DownloadIcon from '../../../icons/Download';
import { Dataset, useDataset } from '../../../stores/dataset';
import { useVisibleColumns } from '../context/columnContext';
import { useSortings } from '../context/sortingContext';
import { useTableView } from '../context/tableViewContext';
import { exportSelectedRows } from '../selectionActions';

const selectedCountSelector = (d: Dataset) => d.selectedIndices.length;

const Content: FunctionComponent = () => {
    const [columns] = useVisibleColumns();
    const sorting = useSortings();
    const { tableView } = useTableView();
    const selectedCount = useDataset(selectedCountSelector);
    const { hide } = useContext(DropdownContext);

    const onClickExportSelectedRows = useCallback(() => {
        hide();
        exportSelectedRows(columns, sorting, tableView);
    }, [hide, columns, sorting, tableView]);

    return (
        <Menu tw="w-56">
            <Menu.Title>Export</Menu.Title>
            <Menu.Item>
                <Button
                    onClick={onClickExportSelectedRows}
                    disabled={selectedCount === 0}
                >
                    <DownloadIcon />
                    <span tw="ml-1 font-normal">
                        {selectedCount > 0
                            ? `Selected Rows as CSV (${selectedCount})`
                            : 'Selected Rows as CSV'}
                    </span>
                </Button>
            </Menu.Item>
            <Menu.Item>
                The visible columns, in the order of the table. Columns without text
                values, like images, are left out.
            </Menu.Item>
        </Menu>
    );
};

const ExportButton: FunctionComponent = () => {
    return (
        <div data-test-tag="datagrid-export-button">
            <Dropdown content={<Content />} tooltip="Export Rows">
                <DownloadIcon />
            </Dropdown>
        </div>
    );
};

export default ExportButton;
