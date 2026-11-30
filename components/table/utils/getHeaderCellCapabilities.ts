import { isPresent } from '../../../utils/isPresent';

export type HeaderCellColumnDef = {
  header?: unknown;
  enableSorting?: boolean;
  enableColumnFilter?: boolean;
  meta?: {
    filterOptions?: unknown;
  };
};

export type HeaderCellCapabilities = {
  sortable: boolean;
  filterable: boolean;
  empty: boolean;
};

export const getHeaderCellCapabilities = (
  columnDef: HeaderCellColumnDef,
  hasFilterMessages: boolean,
): HeaderCellCapabilities => ({
  sortable: columnDef.enableSorting === true,
  filterable:
    columnDef.enableColumnFilter === true &&
    isPresent(columnDef.meta?.filterOptions) &&
    hasFilterMessages,
  empty: typeof columnDef.header === 'string' && columnDef.header.length === 0,
});
