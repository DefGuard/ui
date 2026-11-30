import {
  type Cell,
  type CellContext,
  type Column,
  columnFilteringFeature,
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
  tableFeatures,
} from '@tanstack/react-table';
import dayjs from 'dayjs';

const sortFn_dateIso = constructSortFn({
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
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
    dateIso: sortFn_dateIso,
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

export type DgTable<TData extends RowData> = ReactTable<DefguardTableFeatures, TData>;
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
