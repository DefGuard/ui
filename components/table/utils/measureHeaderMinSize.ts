import { isPresent } from '../../../utils/isPresent';
import { tableHeaderBorderAllowance, tableHeaderIconSize } from '../consts';
import type { TableHeaderMetrics, TextWidthMeasurer } from '../types';
import type { HeaderCellCapabilities } from './getHeaderCellCapabilities';
import { measureTextWidth } from './measureTextWidth';

export const measureHeaderMinSize = (
  title: string,
  { sortable, filterable }: Pick<HeaderCellCapabilities, 'sortable' | 'filterable'>,
  { font, spacing }: TableHeaderMetrics,
  measure: TextWidthMeasurer = measureTextWidth,
): number | undefined => {
  const textWidth = measure(title, font);
  if (!isPresent(textWidth)) return undefined;
  const iconSlot = spacing + tableHeaderIconSize;
  return (
    Math.ceil(textWidth) +
    spacing * 2 +
    (sortable ? iconSlot : 0) +
    (filterable ? iconSlot : 0) +
    tableHeaderBorderAllowance
  );
};
