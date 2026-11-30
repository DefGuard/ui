import { flexRender, type RowData } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import Skeleton from 'react-loading-skeleton';
import './style.scss';
import clsx from 'clsx';
import { range } from 'lodash-es';
import {
  Fragment,
  type HTMLProps,
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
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

const getScrollContainer = (element: HTMLElement): HTMLElement => {
  let current = element.parentElement;
  while (current) {
    const { overflowY } = getComputedStyle(current);
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return current;
    }
    current = current.parentElement;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
};

const toPx = (value: string) => Number.parseFloat(value) || 0;

const getBottomInsets = (element: HTMLElement, container: HTMLElement) => {
  let insets = toPx(getComputedStyle(element).marginBottom);
  let current = element.parentElement;
  while (current && current !== container) {
    const style = getComputedStyle(current);
    insets +=
      toPx(style.paddingBottom) +
      toPx(style.borderBottomWidth) +
      toPx(style.marginBottom);
    current = current.parentElement;
  }
  return insets + toPx(getComputedStyle(container).paddingBottom);
};

const measureAvailableHeight = (element: HTMLElement, container: HTMLElement) => {
  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  // clientHeight is rounded but rect height is not, the smaller one avoids subpixel
  // overflow under display scaling
  const viewportHeight = Math.min(
    container.clientHeight,
    containerRect.height - container.clientTop,
  );
  const offsetTop =
    elementRect.top - containerRect.top - container.clientTop + container.scrollTop;
  const available = viewportHeight - offsetTop - getBottomInsets(element, container);
  return Math.max(minimalTableHeight, Math.floor(available));
};

const useTableHeight = (tableRef: RefObject<HTMLDivElement | null>, enabled: boolean) => {
  const [maxHeight, setMaxHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const element = tableRef.current;
    if (!enabled || !element) return;
    const container = getScrollContainer(element);

    let frame: number | null = null;
    const update = () => {
      frame = null;
      setMaxHeight(measureAvailableHeight(element, container));
    };
    const scheduleUpdate = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };

    update();

    // ancestors resize with content above the table, the container with the window
    const observer = new ResizeObserver(scheduleUpdate);
    let current = element.parentElement;
    while (current && current !== container) {
      observer.observe(current);
      current = current.parentElement;
    }
    observer.observe(container);

    return () => {
      observer.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [tableRef, enabled]);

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
  const maxTableHeight = useTableHeight(scrollParentRef, !isPresent(maxVisibleRows));

  // v9 table.options holds only user options, so apply the library defaults here
  const hasExpandColumn = table.options.enableExpanding ?? false;
  const hasSelectColumn = Boolean(table.options.enableRowSelection ?? true);

  const flatColumnsCount = table.getAllFlatColumns().length;
  const gridColsDef = useMemo(() => {
    let gridColsLength = flatColumnsCount;
    if (hasExpandColumn) gridColsLength++;
    if (hasSelectColumn) gridColsLength++;
    return range(gridColsLength)
      .map((index) => `var(--grid-column-${index})`)
      .join(' ');
  }, [flatColumnsCount, hasExpandColumn, hasSelectColumn]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: needs to recalculate on sizing changes
  const columnSizeVars = useMemo(() => {
    const headers = table.getFlatHeaders();
    const colSizes: { [key: string]: number } = {};
    let iterIndex = 0;
    if (hasExpandColumn) {
      colSizes['--col-0-size'] = tableActionColumnSize;
      iterIndex += 1;
    }
    if (hasSelectColumn) {
      colSizes[`--col-${iterIndex}-size`] = tableActionColumnSize;
      iterIndex += 1;
    }
    for (const header of headers) {
      colSizes[`--col-${iterIndex}-size`] = header.column.getSize();
      colSizes[`--col-${header.column.id}-size`] = header.column.getSize();
      iterIndex += 1;
    }
    return colSizes;
  }, [
    hasExpandColumn,
    hasSelectColumn,
    table.state.columnResizing,
    table.state.columnSizing,
    table.getFlatHeaders,
  ]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: needs to be like this
  const tableWidth = useMemo(() => {
    let tableSize = table.getTotalSize();
    if (hasExpandColumn) {
      tableSize += tableActionColumnSize;
    }
    if (hasSelectColumn) {
      tableSize += tableActionColumnSize;
    }
    return Math.max(tableSize);
  }, [hasExpandColumn, hasSelectColumn, table.getTotalSize()]);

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
      (hasExpandColumn ? tableActionColumnSize : 0) +
      (hasSelectColumn ? tableActionColumnSize : 0);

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
    return () => {
      observer.disconnect();
    };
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
            {hasSelectColumn && (
              <TableSelectionCell
                selected={table.getIsAllRowsSelected()}
                onClick={() => {
                  table.toggleAllRowsSelected();
                }}
              />
            )}
            {hasExpandColumn && <TableCell empty />}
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
                  {hasExpandColumn && <TableExpandCell row={row} />}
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
                    canExpand={hasExpandColumn}
                    canSelect={hasSelectColumn}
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
