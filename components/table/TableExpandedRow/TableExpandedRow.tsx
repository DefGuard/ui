import type { ReactNode } from 'react';
import { isPresent } from '../../../utils/isPresent';
import { tableActionColumnSize } from '../consts';
import { TableCell } from '../TableCell/TableCell';
import { TableColumnIdContext } from '../TableCell/TableColumnIdContext';
import { useTableColumnsContext } from '../TableColumnsContext/TableColumnsContext';
import { TableRowContainer } from '../TableRowContainer/TableRowContainer';
import type { TableExpandedRowCells } from '../types';

type Props = {
  cells: TableExpandedRowCells;
  expand?: ReactNode;
  variant?: 'default' | 'sub-header';
  last?: boolean;
};

export const TableExpandedRow = ({ cells, expand, variant, last = false }: Props) => {
  const { visibleColumnIds, hasSelectColumn, hasExpandColumn } = useTableColumnsContext();

  return (
    <TableRowContainer variant={variant} last={last}>
      {hasSelectColumn && <TableCell empty />}
      {hasExpandColumn && (
        <TableCell
          alignContent="center"
          noPadding
          empty={!isPresent(expand)}
          style={{ width: tableActionColumnSize }}
        >
          {expand}
        </TableCell>
      )}
      {visibleColumnIds.map((columnId) => (
        <TableColumnIdContext key={columnId} value={columnId}>
          {cells[columnId] ?? <TableCell empty />}
        </TableColumnIdContext>
      ))}
    </TableRowContainer>
  );
};
