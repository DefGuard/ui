import './style.scss';
import { flexRender, type RowData } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import clsx from 'clsx';
import {
  type CSSProperties,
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
import Skeleton from 'react-loading-skeleton';
import { isPresent } from '../../../utils/isPresent';
import { tableActionColumnSize } from '../consts';
import { TableCell } from '../TableCell/TableCell';
import { TableColumnIdContext } from '../TableCell/TableColumnIdContext';
import {
  TableColumnsContext,
  type TableColumnsContextValue,
} from '../TableColumnsContext/TableColumnsContext';
import { TableExpandCell } from '../TableExpandCell/TableExpandCell';
import { TableExpandedRowHeader } from '../TableExpandedRowHeader/TableExpandedRowHeader';
import { TableHeader } from '../TableHeader/TableHeader';
import { TableHeaderCell } from '../TableHeaderCell/TableHeaderCell';
import { TableRowContainer } from '../TableRowContainer/TableRowContainer';
import { TableSelectionCell } from '../TableSelectionCell/TableSelectionCell';
import {
  type DgColumn,
  type DgRow,
  type DgTable,
  selectDgColumnSizingState,
} from '../tableFeatures';
import type { TableExpandedRowHeaders } from '../types';
import { resolveFlexColumnIds } from '../utils/resolveFlexColumnIds';

const tableHeaderHeight = 36;
const tableRowHeight = 48;

const minimalTableHeight = tableHeaderHeight + tableRowHeight * 8;

// room to scroll the last row clear of floating page elements, e.g. a corner widget
const scrollEndClearance = 67;

const getColumnBaseSize = <TData extends RowData>({ columnDef }: DgColumn<TData>) =>
  Math.max(columnDef.size ?? 150, columnDef.minSize ?? 20);

const getFlexColumnIds = <TData extends RowData>(table: DgTable<TData, unknown>) =>
  new Set(
    resolveFlexColumnIds(
      table.getAllLeafColumns().map((column) => ({
        id: column.id,
        visible: column.getIsVisible(),
        flex: column.columnDef.meta?.flex ?? false,
        locked: column.columnDef.meta?.lockPosition === 'end',
      })),
    ),
  );

const getColumnSizeVars = <TData extends RowData>(
  table: DgTable<TData, unknown>,
  actionColumnsWidth: number,
): CSSProperties => {
  const vars: Record<string, number> = {
    '--table-width': table.getTotalSize() + actionColumnsWidth,
  };
  for (const header of table.getFlatHeaders()) {
    vars[`--col-${header.column.id}-size`] = header.column.getSize();
  }
  return vars;
};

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

// toggled on the DOM so the sticky end column styling never re-renders the rows
const useEndOverflowClass = (scrollRef: RefObject<HTMLDivElement | null>) => {
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    let frame: number | null = null;
    const update = () => {
      frame = null;
      // 1px slack, scrollLeft is fractional under display scaling
      const overflowsEnd =
        element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
      element.classList.toggle('end-overflow', overflowsEnd);
    };
    const scheduleUpdate = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };

    update();

    element.addEventListener('scroll', scheduleUpdate, { passive: true });
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(element);
    // the body min-width follows --table-width, so it resizes with the columns
    if (element.firstElementChild) observer.observe(element.firstElementChild);

    return () => {
      element.removeEventListener('scroll', scheduleUpdate);
      observer.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [scrollRef]);
};

type Props<TData extends RowData> = {
  table: DgTable<TData, unknown>;
  hasNextPage?: boolean;
  loadingNextPage?: boolean;
  expandedHeaders?: TableExpandedRowHeaders;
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
  // with a load-more row below, the header is not the bottom edge of the table
  const noRows = rows.length === 0 && !hasNextPage;
  const scrollParentRef = useRef<HTMLDivElement>(null);
  const maxTableHeight = useTableHeight(scrollParentRef, !isPresent(maxVisibleRows));
  useEndOverflowClass(scrollParentRef);

  // v9 table.options holds only user options, so apply the library defaults here
  const hasExpandColumn = table.options.enableExpanding ?? false;
  const hasSelectColumn = Boolean(table.options.enableRowSelection ?? true);
  const actionColumnsWidth =
    (hasExpandColumn ? tableActionColumnSize : 0) +
    (hasSelectColumn ? tableActionColumnSize : 0);

  const visibleLeafColumns = table.getVisibleLeafColumns();
  const columnsContext = useMemo(
    (): TableColumnsContextValue => ({
      visibleColumnIds: visibleLeafColumns.map((column) => column.id),
      hasSelectColumn,
      hasExpandColumn,
    }),
    [visibleLeafColumns, hasSelectColumn, hasExpandColumn],
  );

  // the sticky header stays in flow above the absolutely positioned rows
  const virtualizedPaddingBottom =
    tableHeaderHeight + (hasNextPage && !isPresent(maxVisibleRows) ? tableRowHeight : 0);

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
    paddingEnd: virtualizedPaddingBottom,
  });

  const flexColumnIdsRef = useRef<Set<string>>(new Set());

  const applyFlexSizing = useEffectEvent((scrollParent: HTMLDivElement) => {
    const width = scrollParent.clientWidth;
    if (!width) return;

    const columns = table.getVisibleLeafColumns();
    const flexColumnIds = getFlexColumnIds(table);
    const flexColumns = columns.filter((column) => flexColumnIds.has(column.id));
    // a column that inherited flex from a hidden one keeps its stretched size in the
    // sizing state, so it goes back to its default once the flex moves elsewhere
    const releasedIds = [...flexColumnIdsRef.current].filter(
      (id) => !flexColumnIds.has(id),
    );
    flexColumnIdsRef.current = flexColumnIds;

    const flexFillMin = table.options.meta?.flexFillMin;
    if (isPresent(flexFillMin)) {
      for (const id of Object.keys(flexFillMin)) delete flexFillMin[id];
    }

    if (!flexColumns.length && !releasedIds.length) return;

    let fixedColumnsWidth = 0;
    let flexBaseWidth = 0;
    for (const column of columns) {
      if (flexColumnIds.has(column.id)) {
        flexBaseWidth += getColumnBaseSize(column);
      } else if (releasedIds.includes(column.id)) {
        fixedColumnsWidth += getColumnBaseSize(column);
      } else {
        fixedColumnsWidth += column.getSize();
      }
    }

    const fillWidth = width - actionColumnsWidth - fixedColumnsWidth;
    const availableFlexWidth = Math.max(flexBaseWidth, fillWidth);

    // a filler column takes the spare width instead, so flex columns there resize freely
    const hasFiller = columns.some((column) => column.columnDef.meta?.filler);
    if (isPresent(flexFillMin) && !hasFiller) {
      for (const column of flexColumns) {
        const otherFlexWidth = flexColumns
          .filter((other) => other.id !== column.id)
          .reduce((sum, other) => sum + getColumnBaseSize(other), 0);
        flexFillMin[column.id] = Math.max(
          column.columnDef.minSize ?? 20,
          Math.round(fillWidth - otherFlexWidth),
        );
      }
    }

    const totalFlexBase = flexBaseWidth || flexColumns.length;
    table.setColumnSizing((prev) => {
      const next = { ...prev };
      let changed = false;

      for (const id of releasedIds) {
        if (id in next) {
          delete next[id];
          changed = true;
        }
      }

      for (const column of flexColumns) {
        const baseSize = flexBaseWidth ? getColumnBaseSize(column) : 1;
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
    return () => {
      observer.disconnect();
    };
  }, []);

  // base sizes change when a resize preference is saved or reset
  const columnLayoutKey = visibleLeafColumns
    .map(
      ({ id, columnDef }) =>
        `${id}:${columnDef.size ?? ''}:${columnDef.meta?.flex ?? ''}`,
    )
    .join(',');

  // biome-ignore lint/correctness/useExhaustiveDependencies: refits when columns are hidden, shown, reordered or resized
  useLayoutEffect(() => {
    const scrollParent = scrollParentRef.current;
    if (scrollParent) applyFlexSizing(scrollParent);
  }, [columnLayoutKey]);

  const contentHeight = rowVirtualizer.getTotalSize();
  const rowsEndOffset = contentHeight - virtualizedPaddingBottom;
  // only a vertically scrolling table can push its last row under floating page elements,
  // a table that fits ends right after its last row
  const endClearance =
    !isPresent(maxVisibleRows) &&
    isPresent(scrollMaxHeight) &&
    contentHeight > scrollMaxHeight
      ? scrollEndClearance
      : 0;

  // built here and reused by reference, so sizing updates below skip every row
  const bodyRows = (
    <>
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
            style={{ transform: `translateY(${virtualRow.start}px)` }}
          >
            <TableRowContainer last={isLast && !isExpanded}>
              {canSelect && (
                <TableSelectionCell
                  selected={row.getIsSelected()}
                  onClick={() => {
                    row.toggleSelected();
                  }}
                />
              )}
              {hasExpandColumn && <TableExpandCell row={row} />}
              {row.getVisibleCells().map((cell) => (
                <TableColumnIdContext key={cell.id} value={cell.column.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableColumnIdContext>
              ))}
            </TableRowContainer>
            {isExpanded && isPresent(expandedHeaders) && (
              <TableExpandedRowHeader headers={expandedHeaders} />
            )}
            {isExpanded && isPresent(renderExpandedRow) && renderExpandedRow(row, isLast)}
          </div>
        );
      })}
      {hasNextPage && isPresent(onNextPage) && (
        <div
          className="load-more-row"
          ref={loadMoreRowRef}
          style={{
            transform: `translateY(${rowsEndOffset}px)`,
          }}
        >
          <Skeleton />
        </div>
      )}
    </>
  );

  return (
    <TableColumnsContext value={columnsContext}>
      <table.Subscribe selector={selectDgColumnSizingState}>
        {() => (
          <div
            className={clsx('table', className)}
            style={getColumnSizeVars(table, actionColumnsWidth)}
            {...props}
          >
            <div
              className="table-scroll"
              ref={scrollParentRef}
              style={{ maxHeight: scrollMaxHeight }}
            >
              <div
                className="table-virtual-body"
                style={{ height: `${contentHeight + endClearance}px` }}
              >
                <TableHeader className={clsx({ 'no-rows': noRows })}>
                  {hasSelectColumn && (
                    <TableSelectionCell
                      selected={table.getIsAllRowsSelected()}
                      onClick={() => {
                        table.toggleAllRowsSelected();
                      }}
                    />
                  )}
                  {hasExpandColumn && <TableCell empty />}
                  {table.getHeaderGroups()[0].headers.map((header) => (
                    <TableHeaderCell header={header} key={header.id} />
                  ))}
                </TableHeader>
                {bodyRows}
              </div>
            </div>
          </div>
        )}
      </table.Subscribe>
    </TableColumnsContext>
  );
};
