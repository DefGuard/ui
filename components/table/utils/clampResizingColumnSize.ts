import type { ColumnSizingState } from '@tanstack/react-table';
import { isPresent } from '../../../utils/isPresent';

export const clampResizingColumnSize = (
  sizing: ColumnSizingState,
  resizingColumnId: string | false | undefined,
  minSizes: Record<string, number>,
): ColumnSizingState => {
  if (!resizingColumnId) return sizing;
  const minSize = minSizes[resizingColumnId];
  const size = sizing[resizingColumnId];
  if (!isPresent(minSize) || !isPresent(size) || size >= minSize) return sizing;
  return { ...sizing, [resizingColumnId]: minSize };
};
