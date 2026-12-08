import {
  functionalUpdate,
  type RowData,
  type TableOptions,
  // biome-ignore lint/style/noRestrictedImports: this wrapper is the only allowed caller of useTable
  useTable,
} from '@tanstack/react-table';
import { useMemo, useRef } from 'react';
import { isPresent } from '../../../utils/isPresent';
import {
  type DefguardTableFeatures,
  type DgStructuralState,
  type DgTable,
  type DgTableState,
  defguardTableFeatures,
  selectDgStructuralState,
} from '../tableFeatures';
import { applyAutoMinSize } from '../utils/applyAutoMinSize';
import { clampResizingColumnSize } from '../utils/clampResizingColumnSize';
import { useTableHeaderMetrics } from './useTableHeaderMetrics';

export const useDgTable = <TData extends RowData, TSelected = DgStructuralState>(
  options: Omit<TableOptions<DefguardTableFeatures, TData>, 'features'>,
  selector?: (state: DgTableState) => TSelected,
): DgTable<TData, TSelected> => {
  const metrics = useTableHeaderMetrics();
  const hasFilterMessages = isPresent(options.meta?.filterMessages);
  const columns = useMemo(
    () => applyAutoMinSize(options.columns, hasFilterMessages, metrics),
    [options.columns, hasFilterMessages, metrics],
  );
  // TableBody keeps it current on every refit, read while the user drags a resize bar
  const flexFillMinRef = useRef<Record<string, number>>({});
  const tableRef = useRef<DgTable<TData, TSelected> | null>(null);

  const table = useTable(
    {
      ...options,
      features: defguardTableFeatures,
      columns,
      meta: { ...options.meta, flexFillMin: flexFillMinRef.current },
      // replaces the default updater so a dragged flex column can't leave the table short of full width
      onColumnSizingChange: (updater) => {
        const current = tableRef.current;
        if (!current) return;
        const resizingColumnId = current.atoms.columnResizing.get()?.isResizingColumn;
        current.baseAtoms.columnSizing.set((old) =>
          clampResizingColumnSize(
            functionalUpdate(updater, old),
            resizingColumnId,
            flexFillMinRef.current,
          ),
        );
      },
    },
    (selector ?? selectDgStructuralState) as (state: DgTableState) => TSelected,
  );
  tableRef.current = table;
  return table;
};
