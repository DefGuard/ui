import {
  type RowData,
  type TableOptions,
  // biome-ignore lint/style/noRestrictedImports: this wrapper is the only allowed caller of useTable
  useTable,
} from '@tanstack/react-table';
import { useMemo } from 'react';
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
  return useTable(
    { ...options, features: defguardTableFeatures, columns },
    (selector ?? selectDgStructuralState) as (state: DgTableState) => TSelected,
  );
};
