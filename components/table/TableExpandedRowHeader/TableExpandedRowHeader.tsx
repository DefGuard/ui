import { mapValues } from 'lodash-es';
import { useMemo } from 'react';
import { TableCell } from '../TableCell/TableCell';
import { TableExpandedRow } from '../TableExpandedRow/TableExpandedRow';
import type { TableExpandedRowHeaders } from '../types';

type Props = {
  headers: TableExpandedRowHeaders;
};

export const TableExpandedRowHeader = ({ headers }: Props) => {
  const cells = useMemo(
    () =>
      mapValues(headers, (header) => (
        <TableCell>
          <span>{header}</span>
        </TableCell>
      )),
    [headers],
  );

  return <TableExpandedRow variant="sub-header" cells={cells} />;
};
