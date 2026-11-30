import {
  type Cell,
  type CellContext,
  type Column,
  columnFilteringFeature,
  columnOrderingFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  constructSortFn,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  type FilterFn,
  filterFn_arrIncludes,
  filterFn_arrIncludesSome,
  filterFn_equals,
  filterFn_includesString,
  filterFn_inDateRange,
  filterFn_inNumberRange,
  filterFn_weakEquals,
  type Header,
  type ReactTable,
  type Row,
  type RowData,
  rowExpandingFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  type TableState,
  tableFeatures,
} from '@tanstack/react-table';
import dayjs from 'dayjs';
import { omit } from 'lodash-es';

const dateIsoSortFn = constructSortFn({
  sort: (first: string, second: string) =>
    dayjs(first).valueOf() - dayjs(second).valueOf(),
});

// 'auto' resolves sort and filter fns by name, so every built-in it can pick is registered
export const defguardTableFeatures = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  rowSelectionFeature,
  rowExpandingFeature,
  columnSizingFeature,
  columnResizingFeature,
  columnVisibilityFeature,
  columnOrderingFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
    dateIso: dateIsoSortFn,
  },
  filterFns: {
    arrIncludes: filterFn_arrIncludes,
    arrIncludesSome: filterFn_arrIncludesSome,
    equals: filterFn_equals,
    includesString: filterFn_includesString,
    inDateRange: filterFn_inDateRange,
    inNumberRange: filterFn_inNumberRange,
    weakEquals: filterFn_weakEquals,
  },
});

export type DefguardTableFeatures = typeof defguardTableFeatures;

export type DgTableState = TableState<DefguardTableFeatures>;

// sizing slices change on every pointer move while resizing, only TableBody subscribes to them
export const selectDgStructuralState = (state: DgTableState) =>
  omit(state, 'columnSizing', 'columnResizing');

export type DgStructuralState = ReturnType<typeof selectDgStructuralState>;

export const selectDgColumnSizingState = (state: DgTableState) => ({
  columnSizing: state.columnSizing,
  columnResizing: state.columnResizing,
});

export type DgTable<TData extends RowData, TSelected = DgStructuralState> = ReactTable<
  DefguardTableFeatures,
  TData,
  TSelected
>;
export type DgRow<TData extends RowData> = Row<DefguardTableFeatures, TData>;
export type DgColumn<TData extends RowData, TValue = unknown> = Column<
  DefguardTableFeatures,
  TData,
  TValue
>;
export type DgHeader<TData extends RowData, TValue = unknown> = Header<
  DefguardTableFeatures,
  TData,
  TValue
>;
export type DgCell<TData extends RowData, TValue = unknown> = Cell<
  DefguardTableFeatures,
  TData,
  TValue
>;
export type DgCellContext<TData extends RowData, TValue = unknown> = CellContext<
  DefguardTableFeatures,
  TData,
  TValue
>;
export type DgFilterFn<TData extends RowData> = FilterFn<DefguardTableFeatures, TData>;

export const createDgColumnHelper = <TData extends RowData>() =>
  createColumnHelper<DefguardTableFeatures, TData>();
