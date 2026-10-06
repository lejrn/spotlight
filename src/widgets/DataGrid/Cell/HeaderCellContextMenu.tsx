import CopyIcon from '../../../icons/Copy';
import Button from '../../../components/ui/Button';
import { useContextMenu } from '../../../components/ui/ContextMenu';
import Menu from '../../../components/ui/Menu';
import { ComponentProps, FunctionComponent, useCallback } from 'react';
import 'twin.macro';
import { useColumn } from '../context/columnContext';
import { useSortings } from '../context/sortingContext';
import { useTableView } from '../context/tableViewContext';
import { useDataset } from '../../../stores/dataset';
import { notify } from '../../../notify';
import { hasTextValues } from '../rowTexts';
import { copySelectedValues } from '../selectionActions';

export interface Props {
    columnIndex: number;
}

interface ActionProps {
    caption: string;
    icon: JSX.Element;
    disabled?: ComponentProps<typeof Button>['disabled'];
    onClick?: ComponentProps<typeof Button>['onClick'];
}
const Action = ({ caption, icon, disabled, onClick }: ActionProps) => {
    return (
        <Menu.Item>
            <Button onClick={onClick} disabled={disabled}>
                {icon}
                <span tw="ml-1 font-normal">{caption}</span>
            </Button>
        </Menu.Item>
    );
};

const CellContextMenu: FunctionComponent<Props> = ({ columnIndex }) => {
    const column = useColumn(columnIndex);

    const { hide: hideContextMenu } = useContextMenu();
    const sorting = useSortings();
    const { tableView } = useTableView();
    const selectedCount = useDataset((d) => d.selectedIndices.length);

    const onClickCopyColumnName = useCallback(() => {
        navigator.clipboard
            .writeText(column.name)
            .then(() => notify('Column Name Copied to Clipboard'))
            .catch((error) => console.error(error));
        hideContextMenu();
    }, [column.name, hideContextMenu]);

    const onClickCopySelectedValues = useCallback(() => {
        hideContextMenu();
        copySelectedValues(column, sorting, tableView);
    }, [column, sorting, tableView, hideContextMenu]);

    if (!column) return <></>;

    return (
        <>
            <Menu>
                <Action
                    caption="Copy Column Name"
                    icon={<CopyIcon />}
                    onClick={onClickCopyColumnName}
                />
                <Action
                    caption={
                        selectedCount > 0
                            ? `Copy Values of Selected Rows (${selectedCount})`
                            : 'Copy Values of Selected Rows'
                    }
                    icon={<CopyIcon />}
                    disabled={selectedCount === 0 || !hasTextValues(column)}
                    onClick={onClickCopySelectedValues}
                />
            </Menu>
        </>
    );
};

export default CellContextMenu;
