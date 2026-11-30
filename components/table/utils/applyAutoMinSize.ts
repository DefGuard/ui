import { isPresent } from '../../../utils/isPresent';
import type { TableHeaderMetrics, TextWidthMeasurer } from '../types';
import {
  getHeaderCellCapabilities,
  type HeaderCellColumnDef,
} from './getHeaderCellCapabilities';
import { measureHeaderMinSize } from './measureHeaderMinSize';

type AutoMinSizeColumnDef = HeaderCellColumnDef & {
  minSize?: number;
  columns?: readonly AutoMinSizeColumnDef[];
};

export const applyAutoMinSize = <TColumn extends AutoMinSizeColumnDef>(
  columns: readonly TColumn[],
  hasFilterMessages: boolean,
  metrics: TableHeaderMetrics,
  measure?: TextWidthMeasurer,
): TColumn[] =>
  columns.map((column) => {
    if (isPresent(column.columns)) {
      return {
        ...column,
        columns: applyAutoMinSize(column.columns, hasFilterMessages, metrics, measure),
      };
    }
    const { sortable, filterable, empty } = getHeaderCellCapabilities(
      column,
      hasFilterMessages,
    );
    if (empty || typeof column.header !== 'string') return column;
    const measured = measureHeaderMinSize(
      column.header,
      { sortable, filterable },
      metrics,
      measure,
    );
    if (!isPresent(measured)) return column;
    return { ...column, minSize: Math.max(measured, column.minSize ?? 0) };
  });
