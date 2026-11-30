import { flexRender, type RowData } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import Skeleton from 'react-loading-skeleton';
import './style.scss';
import { useDebounce, useWindowSize } from '@uidotdev/usehooks';
import clsx from 'clsx';
import { range } from 'lodash-es';
import {
  Fragment,
  type HTMLProps,
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
} from 'react';
import { useInView } from 'react-intersection-observer';
import { isPresent } from '../../../utils/isPresent';
import { tableActionColumnSize } from '../consts';
import { TableCell } from '../TableCell/TableCell';
import { TableCellContext } from '../TableCell/TableCellContext';
import { TableExpandCell } from '../TableExpandCell/TableExpandCell';
import { TableExpandedRowHeader } from '../TableExpandedRowHeader/TableExpandedRowHeader';
import { TableHeader } from '../TableHeader/TableHeader';
import { TableHeaderCell } from '../TableHeaderCell/TableHeaderCell';
import { TableRowContainer } from '../TableRowContainer/TableRowContainer';
import { TableSelectionCell } from '../TableSelectionCell/TableSelectionCell';
import type { DgColumn, DgRow, DgTable } from '../tableFeatures';

const tableHeaderHeight = 36;
const tableRowHeight = 48;

const minimalTableHeight = tableHeaderHeight + tableRowHeight * 8;

const getFlexColumnBaseSize = <TData extends RowData>({ columnDef }: DgColumn<TData>) =>
  Math.max(columnDef.size ?? 150, columnDef.minSize ?? 20);

const useTableHeight = (tableRef: RefObject<HTMLDivElement | null>) => {
  const windowSizing = useWindowSize();
  const windowHeight = useDebounce(windowSizing.height, 150);

  const maxHeight = useMemo(() => {
    if (!windowHeight || !tableRef.current) return null;
    const rect = tableRef.current.getBoundingClientRect();
    const height = windowHeight - rect.top;
    return Math.max(minimalTableHeight, height);
  }, [tableRef.current, windowHeight]);

  return maxHeight;
};

type Props<TData extends RowData> = {
  table: DgTable<TData>;
  hasNextPage?: boolean;
  loadingNextPage?: boolean;
  expandedHeaders?: string[];
  renderExpandedRow?: (row: DgRow<TData>, isLast?: boolean) => ReactNode;
  onNextPage?: () => void;
  maxVisibleRows?: number;
} & HTMLProps<HTMLDivElement>;

export const TableBody = <T extends RowData>({
  table,
  className,
  expandedHeaders,
  renderExpandedRow,
  hasNextPage = false,
  loadingNextPage = false,
  onNextPage,
  maxVisibleRows,
  ...props
}: Props<T>) => {
  const { ref: loadMoreRowRef } = useInView({
    threshold: 0.5,
    delay: 500,
    trackVisibility: false,
    onChange: (inView) => {
      if (inView && isPresent(onNextPage)) {
        onNextPage();
      }
    },
  });

  const { rows } = table.getRowModel();
  const scrollParentRef = useRef<HTMLDivElement>(null);
  const maxTableHeight = useTableHeight(scrollParentRef);

  const canExpand = table.options.enableExpanding;
  const canSelect = table.options.enableRowSelection;

  const gridColsDef = useMemo(() => {
    let colsLength = table.getAllFlatColumns().length;
    const canRowsExpand = table.options.enableExpanding;
    const canRowsSelect = table.options.enableRowSelection;
    if (canRowsExpand) {
      colsLength++;
    }
    if (canRowsSelect) {
      colsLength++;
    }
    return range(colsLength)
      .map((index) => `var(--grid-column-${index})`)
      .join(' ');
  }, [table]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: needs to recalculate on sizing changes
  const columnSizeVars = useMemo(() => {
    const headers = table.getFlatHeaders();
    const colSizes: { [key: string]: number } = {};
    const canRowsExpand = table.options.enableExpanding;
    const canRowsSelect = table.options.enableRowSelection;
    // assign static sizing to extra columns at the start of the row
    let iterIndex = 0;
    if (canRowsExpand) {
      colSizes['--col-0-size'] = tableActionColumnSize;
      iterIndex += 1;
    }
    if (canRowsSelect) {
      colSizes[`--col-${iterIndex}-size`] = tableActionColumnSize;
      iterIndex += 1;
    }
    for (const header of headers) {
      colSizes[`--col-${iterIndex}-size`] = header.column.getSize();
      colSizes[`--col-${header.column.id}-size`] = header.column.getSize();
      iterIndex += 1;
    }
    return colSizes;
  }, [table.state.columnResizing, table.state.columnSizing, table.getFlatHeaders]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: needs to be like this
  const tableWidth = useMemo(() => {
    let tableSize = table.getTotalSize();
    if (canExpand) {
      tableSize += tableActionColumnSize;
    }
    if (canSelect) {
      tableSize += tableActionColumnSize;
    }
    return Math.max(tableSize);
  }, [canExpand, canSelect, table.getTotalSize()]);

  const virtualizedPaddingBottom = useMemo(() => {
    if (isPresent(maxVisibleRows)) return tableHeaderHeight;
    let result: number = 55 + tableRowHeight;
    if (hasNextPage) {
      result += tableRowHeight;
    }
    return result;
  }, [hasNextPage, maxVisibleRows]);

  const scrollMaxHeight = useMemo(() => {
    if (isPresent(maxVisibleRows)) {
      return tableHeaderHeight + maxVisibleRows * tableRowHeight;
    }
    return maxTableHeight ?? undefined;
  }, [maxVisibleRows, maxTableHeight]);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    estimateSize: () => 48,
    getScrollElement: () => scrollParentRef.current,
    getItemKey: (index) => rows[index]?.id ?? index,
    overscan: 8,
    // paddingStart: tableHeaderHeight,
    paddingEnd: virtualizedPaddingBottom,
  });

  const applyFlexSizing = useEffectEvent((scrollParent: HTMLDivElement) => {
    const width = scrollParent.clientWidth;
    if (!width) return;

    const columns = table.getVisibleLeafColumns();
    const flexColumns = columns.filter((column) => column.columnDef.meta?.flex);

    if (!flexColumns.length) return;

    const actionColumnsWidth =
      (table.options.enableExpanding ? tableActionColumnSize : 0) +
      (table.options.enableRowSelection ? tableActionColumnSize : 0);

    let fixedColumnsWidth = 0;
    let flexBaseWidth = 0;
    for (const column of columns) {
      if (column.columnDef.meta?.flex) {
        flexBaseWidth += getFlexColumnBaseSize(column);
      } else {
        fixedColumnsWidth += column.getSize();
      }
    }

    const availableFlexWidth = Math.max(
      flexBaseWidth,
      width - actionColumnsWidth - fixedColumnsWidth,
    );

    const totalFlexBase = flexBaseWidth || flexColumns.length;
    table.setColumnSizing((prev) => {
      const next = { ...prev };
      let changed = false;

      for (const column of flexColumns) {
        const baseSize = flexBaseWidth ? getFlexColumnBaseSize(column) : 1;
        const nextSize = Math.round((baseSize / totalFlexBase) * availableFlexWidth);
        const minSize = column.columnDef.minSize ?? 20;
        const maxSize = column.columnDef.maxSize;
        const clampedSize = Math.max(
          minSize,
          isPresent(maxSize) ? Math.min(maxSize, nextSize) : nextSize,
        );

        if (next[column.id] !== clampedSize) {
          next[column.id] = clampedSize;
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  });

  useEffect(() => {
    const scrollParent = scrollParentRef.current;
    if (!scrollParent) return;
    const observer = new ResizeObserver(() => applyFlexSizing(scrollParent));
    observer.observe(scrollParent);
    applyFlexSizing(scrollParent);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={clsx('table', className)}
      style={{
        ...columnSizeVars,
      }}
      {...props}
    >
      <div
        className="table-scroll"
        ref={scrollParentRef}
        style={{
          maxHeight: scrollMaxHeight,
          overflowY: 'auto',
          overflowX: 'auto',
        }}
      >
        <div
          className="table-virtual-body"
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            position: 'relative',
            minWidth: tableWidth,
          }}
        >
          <TableHeader>
            {table.options.enableRowSelection && (
              <TableSelectionCell
                selected={table.getIsAllRowsSelected()}
                onClick={() => {
                  table.toggleAllRowsSelected();
                }}
              />
            )}
            {table.options.enableExpanding && <TableCell empty />}
            {table.getHeaderGroups()[0].headers.map((header) => {
              return <TableHeaderCell header={header} key={header.id} />;
            })}
          </TableHeader>
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index];
            const isExpanded = row.getIsExpanded() && row.getCanExpand();
            const canSelect = row.getCanSelect();
            const isLast = virtualRow.index === rows.length - 1 && !hasNextPage;
            return (
              <div
                ref={(node) => rowVirtualizer.measureElement(node)}
                data-index={virtualRow.index}
                className={clsx('virtual-row', {
                  expanded: isExpanded && !isLast,
                })}
                key={row.id}
                style={{
                  position: 'absolute',
                  transform: `translateY(${virtualRow.start}px)`,
                  minWidth: tableWidth,
                  width: '100%',
                }}
              >
                <TableRowContainer
                  className={clsx({
                    last: isLast && !isExpanded,
                  })}
                >
                  {canSelect && (
                    <TableSelectionCell
                      selected={row.getIsSelected()}
                      onClick={() => {
                        row.toggleSelected();
                      }}
                    />
                  )}
                  {table.options.enableExpanding && <TableExpandCell row={row} />}
                  {row.getAllCells().map((cell) => (
                    <Fragment key={cell.id}>
                      <TableCellContext value={cell}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCellContext>
                    </Fragment>
                  ))}
                </TableRowContainer>
                {isExpanded && isPresent(expandedHeaders) && (
                  <TableExpandedRowHeader
                    canExpand={table.options.enableExpanding ?? false}
                    canSelect={
                      (table.options.enableRowSelection as boolean | undefined) ?? false
                    }
                    headersData={expandedHeaders}
                    style={{
                      gridTemplateColumns: gridColsDef,
                    }}
                  />
                )}
                {isExpanded &&
                  isPresent(renderExpandedRow) &&
                  renderExpandedRow(row, isLast)}
              </div>
            );
          })}
          {hasNextPage && isPresent(onNextPage) && (
            <div className="load-more-row" ref={loadMoreRowRef}>
              <Skeleton />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
