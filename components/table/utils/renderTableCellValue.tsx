import type { RowData } from '@tanstack/react-table';
import { TableCell } from '../TableCell/TableCell';
import type { DgCellContext } from '../tableFeatures';

export const renderTableCellValue = <TData extends RowData>(
  cell: DgCellContext<TData, string | number | boolean>,
) => (
  <TableCell>
    <span>{cell.getValue()}</span>
  </TableCell>
);
